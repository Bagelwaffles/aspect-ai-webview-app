import { createHash, timingSafeEqual } from "node:crypto"

export const specialists = [
  "engineering", "compliance", "revenue", "growth",
  "support", "finance", "creator", "merch",
] as const
export type Specialist = typeof specialists[number]
const states = ["working", "blocked", "approval", "idle", "completed", "failed"] as const
export type Report = { agent: Specialist; state: typeof states[number]; task: string; at: number }

export function parseReport(value: unknown): Report | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  const r = value as Report
  if (Object.keys(r).sort().join() !== "agent,at,state,task" || !specialists.includes(r.agent) ||
      !states.includes(r.state) || !Number.isSafeInteger(r.at) || r.at <= 0 ||
      typeof r.task !== "string" || r.task.length > 140 || !r.task.trim() ||
      /[\p{Cc}\p{Cf}]/u.test(r.task)) return null
  return { agent: r.agent, state: r.state, task: r.task.trim(), at: r.at }
}

export function authorizedAgent(header: string | null, keys: Record<string, string | undefined>) {
  if (!header || !/^Bearer [A-Za-z0-9_-]{43,128}$/.test(header)) return null
  const hash = createHash("sha256").update(header.slice(7)).digest("hex")
  const matches = specialists.filter(id => {
    const expected = keys["AMS_REPORT_" + id.toUpperCase() + "_SHA256"]
    return expected && /^[a-f0-9]{64}$/.test(expected) &&
      timingSafeEqual(new TextEncoder().encode(expected), new TextEncoder().encode(hash))
  })
  return matches.length === 1 ? matches[0] : null
}

export function snapshot(rows: unknown[], now: number) {
  return specialists.map((agent, i) => {
    const r = parseReport(rows[i])
    if (!r || r.agent !== agent || r.at > now + 5000) return { agent, state: "unknown" }
    const age = Math.max(0, now - r.at)
    return { ...r, age, state: age >= 90000 ? "stale" : r.state }
  })
}
