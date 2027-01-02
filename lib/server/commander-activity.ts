import { randomUUID } from "node:crypto"

import {
  SPECIALIST_IDS,
  type SpecialistId,
} from "@/lib/specialists/catalog"
import {
  COMMANDER_WORKING_FRESHNESS_MS,
  createCommanderActivityStore,
  type CommanderActivityStore,
  type StoredCommanderActivity,
} from "@/lib/server/commander-activity-store"
import {
  getProviderReadiness,
  specialistProviders,
  type ProviderReadiness,
  type ProviderReadinessStatus,
} from "@/lib/server/provider-readiness"
import {
  commanderPaymentsCheck,
  runSpecialist,
  type CommanderSnapshot,
  type ConnectionState,
  type PaymentsCardStatus,
  type SpecialistReport,
} from "@/lib/server/specialist-workers"

export const COMMANDER_ACTIVITY_SCHEMA_VERSION = 1 as const

export type CommanderActivityState =
  | "working"
  | "completed"
  | "idle"
  | "approval"
  | "blocked"
  | "failed"
  | "stale"
  | "unknown"

export type CommanderActivityHealth = "ok" | "degraded" | "not_connected" | "paused"

export type CommanderActivityReport = {
  agent: SpecialistId
  state: CommanderActivityState
  task: string
  health: CommanderActivityHealth
  dashboardConnection: ConnectionState
  externalConnection: ConnectionState
  providers: Record<string, ProviderReadinessStatus>
  at: number
  age: number
  requiresApproval: boolean
}

export type CommanderActivitySnapshot = {
  schemaVersion: typeof COMMANDER_ACTIVITY_SCHEMA_VERSION
  checkedAt: string
  paymentsStatus: PaymentsCardStatus
  dashboardConnections: { connected: number; total: number }
  externalConnections: { connected: number; total: number }
  reports: CommanderActivityReport[]
}

export type CommanderActivityRuntime = {
  env?: NodeJS.ProcessEnv
  now?: () => Date
  store?: CommanderActivityStore
  runWorker?: (id: SpecialistId) => Promise<SpecialistReport>
  readiness?: () => Promise<ProviderReadiness>
}

export const SPECIALIST_CADENCE_MS: Record<SpecialistId, number> = {
  engineering: 15 * 60_000,
  compliance: 6 * 60 * 60_000,
  revenue: 15 * 60_000,
  growth: 6 * 60 * 60_000,
  support: 30 * 60_000,
  finance: 6 * 60 * 60_000,
  creator: 30 * 60_000,
  merch: 6 * 60 * 60_000,
}

export const SPECIALIST_STALE_GRACE_MS: Record<SpecialistId, number> = {
  engineering: 5 * 60_000,
  compliance: 30 * 60_000,
  revenue: 5 * 60_000,
  growth: 30 * 60_000,
  support: 10 * 60_000,
  finance: 30 * 60_000,
  creator: 10 * 60_000,
  merch: 30 * 60_000,
}

let workerRunCount = 0

export function commanderWorkerRunCount() {
  return workerRunCount
}

export function resetCommanderWorkerRunCount() {
  workerRunCount = 0
}

export function isCommanderSchedulingEnabled(env: NodeJS.ProcessEnv = process.env) {
  return env.AMS_WORKER_SCHEDULING_ENABLED?.trim().toLowerCase() === "true"
}

export function sanitizeCommanderTask(value: string) {
  return value
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/giu, "[redacted]")
    .replace(/\b(?:sk|rk|pk)_(?:live|test)_[A-Za-z0-9]+/giu, "[redacted]")
    .replace(/\bBearer\s+\S+/giu, "[redacted]")
    .replace(
      /\b(?:UPSTASH_REDIS_REST_(?:URL|TOKEN)|KV_REST_API_(?:URL|TOKEN)|STRIPE_SECRET_KEY|GOOGLE_CLIENT_SECRET|NEXTAUTH_SECRET|AMS_INTERNAL_API_KEY)\b/giu,
      "[redacted]",
    )
    .replace(/\s+/gu, " ")
    .trim()
    .slice(0, 140)
}

function runtimeStore(runtime: CommanderActivityRuntime) {
  return runtime.store ?? createCommanderActivityStore(runtime.env ?? process.env)
}

function nowMs(runtime: CommanderActivityRuntime) {
  return (runtime.now ?? (() => new Date()))().getTime()
}

function unknownReport(agent: SpecialistId, now: number): CommanderActivityReport {
  return {
    agent,
    state: "unknown",
    task: "No cached specialist report is available yet.",
    health: "not_connected",
    dashboardConnection: "not_connected",
    externalConnection: "not_connected",
    providers: {},
    at: 0,
    age: now,
    requiresApproval: false,
  }
}

function staleAfterMs(agent: SpecialistId, state: CommanderActivityState) {
  if (state === "working") return COMMANDER_WORKING_FRESHNESS_MS
  return SPECIALIST_CADENCE_MS[agent] + SPECIALIST_STALE_GRACE_MS[agent]
}

function applyFreshness(
  record: StoredCommanderActivity,
  now: number,
  locked: boolean,
): CommanderActivityReport {
  const age = Math.max(0, now - record.at)
  let state = record.state as CommanderActivityState
  if (locked) state = "working"
  if (state === "working" && age > COMMANDER_WORKING_FRESHNESS_MS) state = "stale"
  else if (state !== "working" && state !== "unknown" && age > staleAfterMs(record.agent, state)) {
    state = "stale"
  }

  return {
    agent: record.agent,
    state,
    task: sanitizeCommanderTask(record.task),
    health: record.health as CommanderActivityHealth,
    dashboardConnection: record.dashboardConnection as ConnectionState,
    externalConnection: record.externalConnection as ConnectionState,
    providers: record.providers as Record<string, ProviderReadinessStatus>,
    at: record.at,
    age,
    requiresApproval: record.requiresApproval === true,
  }
}

function mapWorkerState(report: SpecialistReport): CommanderActivityState {
  if (report.dashboardConnection !== "connected") return "failed"
  if (report.status === "not_connected") return "blocked"
  if (report.status === "paused") return "idle"
  return "completed"
}

function toStoredRecord(
  report: SpecialistReport,
  providers: Record<string, ProviderReadinessStatus>,
  at: number,
  previous: StoredCommanderActivity | null,
): StoredCommanderActivity {
  const state = mapWorkerState(report)
  return {
    agent: report.id,
    state,
    task: sanitizeCommanderTask(report.summary),
    health: report.status,
    dashboardConnection: report.dashboardConnection,
    externalConnection: report.externalConnection,
    providers,
    at,
    requiresApproval: false,
    startedAt: previous?.startedAt ?? at,
    completedAt: state === "failed" ? previous?.completedAt ?? null : at,
    failedAt: state === "failed" ? at : previous?.failedAt ?? null,
    lastSuccessfulCheckAt:
      report.dashboardConnection === "connected" ? at : previous?.lastSuccessfulCheckAt ?? null,
    observedAt: at,
  }
}

export async function getCommanderActivitySnapshot(
  runtime: CommanderActivityRuntime = {},
): Promise<CommanderActivitySnapshot> {
  const env = runtime.env ?? process.env
  const store = runtimeStore(runtime)
  const now = nowMs(runtime)
  const payments = commanderPaymentsCheck(env)

  const reports = await Promise.all(
    SPECIALIST_IDS.map(async (agent) => {
      try {
        const [record, locked] = await Promise.all([store.read(agent), store.isLocked(agent)])
        if (!record) {
          const unknown = unknownReport(agent, now)
          return locked ? { ...unknown, state: "working" as const, task: "Specialist check is running." } : unknown
        }
        return applyFreshness(record, now, locked)
      } catch {
        return unknownReport(agent, now)
      }
    }),
  )

  return {
    schemaVersion: COMMANDER_ACTIVITY_SCHEMA_VERSION,
    checkedAt: new Date(now).toISOString(),
    paymentsStatus: payments.status,
    dashboardConnections: {
      connected: reports.filter((report) => report.dashboardConnection === "connected").length,
      total: SPECIALIST_IDS.length,
    },
    externalConnections: {
      connected: reports.filter((report) => report.externalConnection === "connected").length,
      total: SPECIALIST_IDS.length,
    },
    reports,
  }
}

async function persistWorkerResult(
  agent: SpecialistId,
  runtime: CommanderActivityRuntime,
  readiness: ProviderReadiness,
) {
  const store = runtimeStore(runtime)
  const at = nowMs(runtime)
  const previous = await store.read(agent)
  const runner =
    runtime.runWorker ??
    ((id: SpecialistId) => {
      workerRunCount += 1
      return runSpecialist(id, { env: runtime.env, now: runtime.now })
    })

  let report: SpecialistReport
  try {
    report = await runner(agent)
  } catch {
    report = {
      id: agent,
      number: SPECIALIST_IDS.indexOf(agent) + 1,
      name: agent,
      job: "",
      reusedAgents: [],
      reusedAutomations: [],
      dashboardConnection: "not_connected",
      externalConnection: "not_connected",
      status: "not_connected",
      summary: "This specialist worker failed before it could finish its check.",
      details: ["Worker check failed before a report could be completed."],
      paymentsPaused: commanderPaymentsCheck(runtime.env ?? process.env).paused,
      checkedAt: new Date(at).toISOString(),
    }
  }

  const stored = toStoredRecord(report, specialistProviders(agent, readiness), at, previous)
  await store.writeIfNewer(stored)
  return stored
}

export async function persistCommanderSnapshot(
  snapshot: CommanderSnapshot,
  runtime: CommanderActivityRuntime = {},
) {
  const store = runtimeStore(runtime)
  const readiness = await (runtime.readiness ??
    (() => getProviderReadiness({ env: runtime.env, verify: true })))()
  const at = nowMs(runtime)

  await Promise.all(
    snapshot.specialists.map(async (report) => {
      const previous = await store.read(report.id)
      await store.writeIfNewer(
        toStoredRecord(report, specialistProviders(report.id, readiness), at, previous),
      )
    }),
  )
}

export async function refreshCommanderActivity(
  runtime: CommanderActivityRuntime = {},
  agents: readonly SpecialistId[] = SPECIALIST_IDS,
) {
  const store = runtimeStore(runtime)
  const readiness = await (runtime.readiness ?? (() => getProviderReadiness({ env: runtime.env, verify: true })))()
  const results: Array<{ agent: SpecialistId; outcome: "ran" | "locked" | "failed" }> = []

  await Promise.all(
    agents.map(async (agent) => {
      const token = randomUUID()
      const locked = await store.acquireLock(agent, token)
      if (!locked) {
        results.push({ agent, outcome: "locked" })
        return
      }

      const startedAt = nowMs(runtime)
      const previous = await store.read(agent)
      await store.writeIfNewer({
        agent,
        state: "working",
        task: "Specialist check is running.",
        health: previous?.health ?? "degraded",
        dashboardConnection: previous?.dashboardConnection ?? "not_connected",
        externalConnection: previous?.externalConnection ?? "not_connected",
        providers: previous?.providers ?? {},
        at: startedAt,
        requiresApproval: false,
        startedAt,
        completedAt: previous?.completedAt ?? null,
        failedAt: previous?.failedAt ?? null,
        lastSuccessfulCheckAt: previous?.lastSuccessfulCheckAt ?? null,
        observedAt: startedAt,
      })

      try {
        await persistWorkerResult(agent, runtime, readiness)
        results.push({ agent, outcome: "ran" })
      } catch {
        results.push({ agent, outcome: "failed" })
      } finally {
        await store.releaseLock(agent, token)
      }
    }),
  )

  return {
    results,
    snapshot: await getCommanderActivitySnapshot(runtime),
  }
}

export async function runDueCommanderChecks(runtime: CommanderActivityRuntime = {}) {
  const env = runtime.env ?? process.env
  if (!isCommanderSchedulingEnabled(env)) {
    return {
      enabled: false as const,
      ran: [] as SpecialistId[],
      snapshot: await getCommanderActivitySnapshot(runtime),
    }
  }

  const store = runtimeStore(runtime)
  const now = nowMs(runtime)
  const due: SpecialistId[] = []
  for (const agent of SPECIALIST_IDS) {
    const record = await store.read(agent)
    if (!record || now - record.at >= SPECIALIST_CADENCE_MS[agent]) due.push(agent)
  }

  const refreshed = due.length > 0 ? await refreshCommanderActivity(runtime, due) : null
  return {
    enabled: true as const,
    ran: due,
    snapshot: refreshed?.snapshot ?? (await getCommanderActivitySnapshot(runtime)),
  }
}

export async function getProtectedProviderReadiness(runtime: CommanderActivityRuntime = {}) {
  return getProviderReadiness({ env: runtime.env, verify: true })
}
