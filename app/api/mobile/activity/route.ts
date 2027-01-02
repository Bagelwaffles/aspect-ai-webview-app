import { cachedActivity, previewActivity } from "@/lib/server/mobile-activity"
import { createHash } from "node:crypto"
import { Redis } from "@upstash/redis"
import { mobilePrincipal } from "@/lib/server/mobile-owner"
import { authorizedAgent, parseReport, specialists } from "@/lib/server/mobile-report"

export const dynamic = "force-dynamic"
export const runtime = "nodejs"
const reply = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } })

function store() {
  const e = process.env
  const url = e.AMS_MOBILE_REDIS_REST_URL?.trim()
  const token = e.AMS_MOBILE_REDIS_REST_TOKEN?.trim()
  if (e.AMS_MOBILE_ENABLED !== "true" || e.AMS_ACTIVITY_ENABLED !== "true" ||
      !e.AMS_MOBILE_OWNER_SUBJECT || !url?.startsWith("https://") || !token) return null
  const scope = [e.VERCEL_ENV, e.VERCEL_URL, e.NEXTAUTH_URL, e.AMS_MOBILE_OWNER_SUBJECT].join("|")
  const prefix = "ams:activity:v1:" + createHash("sha256").update(scope).digest("hex") + ":"
  return { redis: new Redis({ url, token, retry: false }), prefix }
}

export async function GET(request: Request) {
  if (!await mobilePrincipal(request)) return reply({}, 401)
  try {
    const e = process.env
    if (e.AMS_MOBILE_ACTIVITY_SOURCE === "commander-preview") {
      const url = e.AMS_COMMANDER_PREVIEW_READ_URL?.trim()
      const token = e.AMS_COMMANDER_PREVIEW_READ_TOKEN?.trim()
      if (e.VERCEL_ENV !== "preview" || e.AMS_ACTIVITY_ENABLED !== "true" ||
          !url?.startsWith("https://") || !token) return reply({}, 503)
      const redis = new Redis({ url, token, retry: false })
      const keys = ["report", "lock"].flatMap(kind =>
        specialists.map(id => "ams:commander:activity:v1:preview:" + kind + ":" + id))
      return reply(previewActivity(await redis.mget<unknown[]>(...keys)))
    }
    if (e.AMS_MOBILE_ACTIVITY_SOURCE) return reply({}, 503)
    const db = store()
    if (!db) return reply({}, 503)
    const rows = await db.redis.mget<unknown[]>(...specialists.map(id => db.prefix + id))
    return reply(cachedActivity(rows))
  } catch { return reply({}, 503) }
}

// Accept only newer reports. Retain the last summary for at most one day.
const write = `
local prev = redis.call("GET",KEYS[1])
if prev and cjson.decode(prev).at >= tonumber(ARGV[1]) then return 0 end
redis.call("SET",KEYS[1],ARGV[2],"EX",86400)
return 1`

export async function PUT(request: Request) {
  const agent = authorizedAgent(request.headers.get("authorization"), process.env)
  if (!agent || request.headers.has("cookie") || request.headers.has("origin")) return reply({}, 401)
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json" ||
      !/^[1-9]\d{0,3}$/.test(request.headers.get("content-length") ?? "") ||
      Number(request.headers.get("content-length")) > 2048) return reply({}, 400)
  const r = parseReport(await request.json().catch(() => null))
  const now = Date.now()
  if (!r || r.agent !== agent || r.at < now - 60000 || r.at > now + 5000) return reply({}, 400)
  try {
    const db = store()
    if (!db) return reply({}, 503)
    const saved = await db.redis.eval(write, [db.prefix + agent], [String(r.at), JSON.stringify(r)])
    return reply({}, saved === 1 ? 200 : 409)
  } catch { return reply({}, 503) }
}
