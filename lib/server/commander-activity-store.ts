import { Redis } from "@upstash/redis"

import type { SpecialistId } from "@/lib/specialists/catalog"

export const COMMANDER_ACTIVITY_TTL_SECONDS = 60 * 60 * 24
export const COMMANDER_ACTIVITY_LOCK_TTL_SECONDS = 90
export const COMMANDER_WORKING_FRESHNESS_MS = 90_000

export type CommanderActivityNamespace = "production" | "preview" | "development"

export type StoredCommanderActivity = {
  agent: SpecialistId
  state: string
  task: string
  health: string
  dashboardConnection: string
  externalConnection: string
  providers: Record<string, string>
  at: number
  requiresApproval: boolean
  startedAt: number | null
  completedAt: number | null
  failedAt: number | null
  lastSuccessfulCheckAt: number | null
  observedAt: number
}

export type CommanderActivityStore = {
  namespace: CommanderActivityNamespace
  read(agent: SpecialistId): Promise<StoredCommanderActivity | null>
  writeIfNewer(record: StoredCommanderActivity): Promise<"written" | "rejected_out_of_order">
  acquireLock(agent: SpecialistId, token: string): Promise<boolean>
  releaseLock(agent: SpecialistId, token: string): Promise<void>
  isLocked(agent: SpecialistId): Promise<boolean>
}

type RedisLike = {
  get<T = unknown>(key: string): Promise<T | null>
  set(key: string, value: unknown, options?: { ex?: number; nx?: boolean }): Promise<unknown>
  del(...keys: string[]): Promise<unknown>
  eval?(script: string, keys: string[], args: string[]): Promise<unknown>
}

const WRITE_IF_NEWER_LUA = `
local current = redis.call('GET', KEYS[1])
if current then
  local decoded = cjson.decode(current)
  if decoded['at'] ~= nil and tonumber(decoded['at']) > tonumber(ARGV[2]) then
    return 0
  end
end
redis.call('SET', KEYS[1], ARGV[1], 'EX', ARGV[3])
return 1
`

const RELEASE_LOCK_LUA = `
if redis.call('GET', KEYS[1]) == ARGV[1] then
  return redis.call('DEL', KEYS[1])
end
return 0
`

export function commanderActivityNamespace(
  env: NodeJS.ProcessEnv = process.env,
): CommanderActivityNamespace {
  const vercel = env.VERCEL_ENV?.trim().toLowerCase()
  if (vercel === "production") return "production"
  if (vercel === "preview") return "preview"
  if (env.NODE_ENV === "production") return "production"
  return "development"
}

export function commanderActivityKey(
  namespace: CommanderActivityNamespace,
  kind: "report" | "lock",
  agent: SpecialistId,
) {
  return `ams:commander:activity:v1:${namespace}:${kind}:${agent}`
}

function redisConfiguration(env: NodeJS.ProcessEnv) {
  const url = (env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL)?.trim()
  const token = (env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN)?.trim()
  return url && token ? { url, token } : null
}

function parseRecord(value: unknown): StoredCommanderActivity | null {
  if (!value) return null
  const parsed = typeof value === "string" ? safeJson(value) : value
  if (!parsed || typeof parsed !== "object") return null
  const record = parsed as StoredCommanderActivity
  if (typeof record.agent !== "string" || typeof record.at !== "number") return null
  return record
}

function safeJson(value: string) {
  try {
    return JSON.parse(value) as unknown
  } catch {
    return null
  }
}

export class MemoryCommanderActivityStore implements CommanderActivityStore {
  readonly namespace: CommanderActivityNamespace
  private readonly records = new Map<string, StoredCommanderActivity>()
  private readonly locks = new Map<string, string>()

  constructor(namespace: CommanderActivityNamespace = "development") {
    this.namespace = namespace
  }

  async read(agent: SpecialistId) {
    return this.records.get(agent) ?? null
  }

  async writeIfNewer(record: StoredCommanderActivity) {
    const current = this.records.get(record.agent)
    if (current && current.at > record.at) return "rejected_out_of_order" as const
    this.records.set(record.agent, record)
    return "written" as const
  }

  async acquireLock(agent: SpecialistId, token: string) {
    if (this.locks.has(agent)) return false
    this.locks.set(agent, token)
    return true
  }

  async releaseLock(agent: SpecialistId, token: string) {
    if (this.locks.get(agent) === token) this.locks.delete(agent)
  }

  async isLocked(agent: SpecialistId) {
    return this.locks.has(agent)
  }
}

export class RedisCommanderActivityStore implements CommanderActivityStore {
  readonly namespace: CommanderActivityNamespace
  private readonly redis: RedisLike

  constructor(redis: RedisLike, namespace: CommanderActivityNamespace) {
    this.redis = redis
    this.namespace = namespace
  }

  async read(agent: SpecialistId) {
    return parseRecord(await this.redis.get(commanderActivityKey(this.namespace, "report", agent)))
  }

  async writeIfNewer(record: StoredCommanderActivity) {
    const key = commanderActivityKey(this.namespace, "report", record.agent)
    const payload = JSON.stringify(record)
    if (this.redis.eval) {
      const result = await this.redis.eval(
        WRITE_IF_NEWER_LUA,
        [key],
        [payload, String(record.at), String(COMMANDER_ACTIVITY_TTL_SECONDS)],
      )
      return Number(result) === 1 ? "written" : "rejected_out_of_order"
    }

    const current = await this.read(record.agent)
    if (current && current.at > record.at) return "rejected_out_of_order"
    await this.redis.set(key, payload, { ex: COMMANDER_ACTIVITY_TTL_SECONDS })
    return "written"
  }

  async acquireLock(agent: SpecialistId, token: string) {
    const result = await this.redis.set(
      commanderActivityKey(this.namespace, "lock", agent),
      token,
      { nx: true, ex: COMMANDER_ACTIVITY_LOCK_TTL_SECONDS },
    )
    return result === "OK" || result === true
  }

  async releaseLock(agent: SpecialistId, token: string) {
    const key = commanderActivityKey(this.namespace, "lock", agent)
    if (this.redis.eval) {
      await this.redis.eval(RELEASE_LOCK_LUA, [key], [token])
      return
    }
    const current = await this.redis.get<string>(key)
    if (current === token) await this.redis.del(key)
  }

  async isLocked(agent: SpecialistId) {
    return Boolean(await this.redis.get(commanderActivityKey(this.namespace, "lock", agent)))
  }
}

const memoryFallbacks = new Map<CommanderActivityNamespace, MemoryCommanderActivityStore>()

function memoryStore(namespace: CommanderActivityNamespace) {
  const existing = memoryFallbacks.get(namespace)
  if (existing) return existing
  const created = new MemoryCommanderActivityStore(namespace)
  memoryFallbacks.set(namespace, created)
  return created
}

export function createCommanderActivityStore(
  env: NodeJS.ProcessEnv = process.env,
  redis?: RedisLike | null,
): CommanderActivityStore {
  const namespace = commanderActivityNamespace(env)
  if (redis) return new RedisCommanderActivityStore(redis, namespace)
  const configuration = redisConfiguration(env)
  if (configuration) {
    return new RedisCommanderActivityStore(new Redis(configuration), namespace)
  }
  return memoryStore(namespace)
}
