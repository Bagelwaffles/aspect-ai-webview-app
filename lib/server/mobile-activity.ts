import { z } from "zod"
import { specialists, snapshot, type Specialist } from "./mobile-report"

const connection = z.enum(["connected", "not_connected", "unknown"])
const health = z.enum(["ok", "degraded", "not_connected", "paused", "unknown"])
const state = z.enum(["working", "completed", "idle", "approval", "blocked", "failed", "stale", "unknown"])
const provider = z.enum(["missing", "configured", "verified", "failed", "disabled", "unknown"])
const providerName = z.enum(["redis", "googleAuth", "fiverr", "stripe", "twitch", "youtube", "shopify", "socialPublishing", "researchProvider"])
const row = z.object({
  agent: z.enum(specialists), state, health,
  dashboardConnection: connection, externalConnection: connection,
  task: z.string().trim().max(140).regex(/^[^\p{Cc}\p{Cf}]*$/u),
  at: z.number().int().positive().nullable(),
  requiresApproval: z.boolean(),
  providers: z.partialRecord(providerName, provider).optional(),
})
const envelope = z.object({
  schemaVersion: z.literal(1),
  paymentsStatus: z.enum(["UNKNOWN", "ACTIVE", "PAUSED"]),
  checkedAt: z.iso.datetime({ offset: true }),
  reports: z.array(z.unknown()).length(8),
})

// Scheduled observations get one cadence plus the #341 grace period. Active work needs heartbeats.
const freshnessMinutes: Record<Specialist, number> = {
  engineering: 20, compliance: 390, revenue: 20, growth: 390,
  support: 40, finance: 390, creator: 40, merch: 390,
}
function unavailable(agent: Specialist) {
  return { agent, state: "unknown", health: "unknown", task: "", at: null, age: null,
    staleAfterMs: 0, requiresApproval: false, dashboardConnection: "unknown",
    externalConnection: "unknown", providers: [] }
}

// Allow-list fields, order by ID and compute freshness from the original event, never the poll.
export function mobileActivity(input: unknown, now = Date.now()) {
  const data = envelope.parse(input)
  const checked = Date.parse(data.checkedAt)
  if (!Number.isFinite(checked) || checked > now + 5000) throw new Error("Invalid snapshot time")
  const rows = new Map<Specialist, unknown>()
  for (const raw of data.reports) {
    const { agent } = z.object({ agent: z.enum(specialists) }).parse(raw)
    if (rows.has(agent)) throw new Error("Duplicate specialist")
    rows.set(agent, raw)
  }
  const reports = specialists.map(agent => {
    const parsed = row.safeParse(rows.get(agent))
    if (!parsed.success) return unavailable(agent)
    const r = parsed.data
    if (r.at === null || r.at > now + 5000 || r.state === "unknown" || !r.task ||
        (r.state === "approval" && !r.requiresApproval)) return unavailable(agent)
    const age = Math.max(0, now - r.at)
    const staleAfterMs = r.state === "working" ? 90000 : freshnessMinutes[agent] * 60000
    if (age >= staleAfterMs || r.state === "stale") {
      return { ...unavailable(agent), at: r.at, age, task: r.task, staleAfterMs, state: "stale" }
    }
    const providers = Object.entries(r.providers ?? {}).map(([name, status]) => ({ name, status }))
    const verified = providers.some(p => p.status === "verified")
    const externalConnection = r.externalConnection === "connected" && !verified ? "unknown" : r.externalConnection
    return { ...r, age, staleAfterMs, externalConnection, providers }
  })
  const count = (field: "dashboardConnection" | "externalConnection") =>
    ({ connected: reports.filter(r => r[field] === "connected").length, total: reports.length })
  return { schemaVersion: 1, checkedAt: data.checkedAt,
    paymentsStatus: now - checked >= 90000 ? "UNKNOWN" : data.paymentsStatus,
    dashboardConnections: count("dashboardConnection"), externalConnections: count("externalConnection"), reports }
}

// Compatibility path for individual reports while #340 and #341 are separate.
// A legacy heartbeat has no evidence of payments, provider access or worker health.
export function cachedActivity(rows: unknown[], now = Date.now()) {
  const reports = snapshot(rows, now).map(r => ({
    ...unavailable(r.agent), ...r, providers: {}, requiresApproval: r.state === "approval",
  }))
  const view = mobileActivity({ schemaVersion: 1, checkedAt: new Date(now).toISOString(),
    paymentsStatus: "UNKNOWN", reports }, now)
  for (const r of view.reports) if (r.age !== null) r.staleAfterMs = 90000
  return view
}

// Read only the isolated preview namespace. Never inspect production or execute a worker.
// After branch integration the same mobileActivity boundary accepts getCommanderActivitySnapshot().
export function previewActivity(rows: unknown[], now = Date.now()) {
  if (rows.length !== specialists.length * 2) throw new Error("Incomplete cache read")
  const reports = specialists.map((agent, i) => {
    const r = row.safeParse(rows[i])
    if (!r.success || r.data.agent !== agent || /@|\bBearer\s|\b(?:sk|pk|rk)_(?:test|live)_/i.test(r.data.task)) return { agent, state: "unknown" }
    const locked = Boolean(rows[i + specialists.length])
    // A lock cannot manufacture a new task timestamp or turn an old result into active work.
    if (locked && r.data.state !== "working") return { agent, state: "unknown" }
    return r.data
  })
  // Worker records do not contain a current checkout check.
  return mobileActivity({ schemaVersion: 1, checkedAt: new Date(now).toISOString(),
    paymentsStatus: "UNKNOWN", reports }, now)
}
