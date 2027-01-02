import assert from "node:assert/strict"
import test from "node:test"
import { specialists } from "../lib/server/mobile-report"
import { mobileActivity, cachedActivity, previewActivity } from "../lib/server/mobile-activity"

const now = Date.UTC(2027,0,2)
const reports = specialists.map(agent => ({
  agent, state: "completed", task: "Checked status", at: now, age: 0, health: "ok",
  dashboardConnection: "connected", externalConnection: "not_connected", requiresApproval: false,
  details: ["private"], providers: { redis: "configured" },
}))
const input = { schemaVersion: 1, checkedAt: new Date(now).toISOString(), paymentsStatus: "PAUSED", reports }

test("mobile snapshot sorts by ID, removes private fields and counts actual connections independently", () => {
  const out = mobileActivity({ ...input, reports: [...reports].reverse(), externalConnections: { connected: 8 } }, now)
  assert.deepEqual(out.reports.map(r => r.agent), specialists)
  assert.equal(out.dashboardConnections.connected, 8)
  assert.equal(out.externalConnections.connected, 0)
  assert.equal(out.paymentsStatus, "PAUSED")
  assert.ok(!JSON.stringify(out).includes("private"))
  assert.throws(() => mobileActivity({ ...input, reports: reports.slice(1) }, now))
  assert.throws(() => mobileActivity({ ...input, reports: reports.map(() => reports[0]) }, now))
  assert.throws(() => mobileActivity({ ...input, schemaVersion: 2 }, now))
})

test("an invalid row cannot impersonate an active worker or suppress other workers", () => {
  const out = mobileActivity({ ...input, reports: [{ ...reports[0], at: now+5001 }, ...reports.slice(1)] }, now)
  assert.equal(out.reports[0].state, "unknown")
  assert.equal(out.dashboardConnections.connected, 7)
  assert.equal(mobileActivity({ ...input, paymentsStatus: "ACTIVE" }, now).paymentsStatus, "ACTIVE")
})

test("polls never refresh an old event or stale payment check", () => {
  const data = { ...input, reports: [{ ...reports[0], state: "working" }, ...reports.slice(1)] }
  const out = mobileActivity(data, now + 90000)
  assert.equal(out.reports[0].state, "stale")
  assert.equal(out.reports[0].age, 90000)
  assert.equal(out.reports[1].state, "completed")
  assert.equal(out.paymentsStatus, "UNKNOWN")
  assert.equal(mobileActivity(input, now+1200000).reports[0].state, "stale")
  assert.equal(mobileActivity(input, now+23400000).dashboardConnections.connected, 0)
})

test("legacy Redis evidence cannot assert external connectivity or payment status", () => {
  const old = cachedActivity([{ agent: "engineering", state: "working", task: "Checking", at: now }], now)
  assert.equal(old.reports[0].state, "working")
  assert.equal(old.reports[7].state, "unknown")
  assert.equal(old.externalConnections.connected, 0)
  assert.equal(old.dashboardConnections.connected, 0)
  assert.equal(old.paymentsStatus, "UNKNOWN")
})

test("preview cache accepts only matching IDs, verified providers and actual task evidence", () => {
  const rows = reports.map(r => ({ ...r, externalConnection: "connected" }))
  rows[0].providers.redis = "verified"
  const locks = Array(8).fill(null)
  locks[2] = "pending"
  const view = previewActivity([...rows, ...locks], now)
  assert.equal(view.externalConnections.connected, 1)
  assert.equal(view.reports[0].providers[0].name, "redis")
  assert.equal(view.reports[2].state, "unknown")
  assert.equal(view.paymentsStatus, "UNKNOWN")
  assert.equal(previewActivity([...rows.reverse(), ...locks], now).dashboardConnections.connected, 0)
  assert.throws(() => previewActivity(rows, now))
})
