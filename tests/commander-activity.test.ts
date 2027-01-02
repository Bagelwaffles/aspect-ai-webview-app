import test from "node:test"
import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { authorizedAgent, parseReport, snapshot, specialists } from "../lib/server/commander-activity"

const now = 1000000
const report = { agent: "engineering", state: "working", task: "Checking preview", at: now }

test("eight unique specialists, no implied activity", () => {
  assert.equal(new Set(specialists).size, 8)
  assert.deepEqual(snapshot([], now), specialists.map(agent => ({ agent, state: "unknown" })))
  const rows = specialists.map(agent => ({ ...report, agent }))
  assert.equal(snapshot(rows, now).filter(row => row.state === "working").length, 8)
  assert.equal(snapshot(rows.reverse(), now)[0].state, "unknown")
})

test("stale, invalid and future reports never count as working", () => {
  assert.equal(snapshot([report], now + 89999)[0].state, "working")
  assert.equal(snapshot([report], now + 90000)[0].state, "stale")
  assert.equal(snapshot([report], now - 5001)[0].state, "unknown")
  for (const change of [{ task: "" }, { task: "a\nb" }, { state: "live" }, { at: 1.5 },
    { agent: "other" }, { details: "private" }, { task: "a".repeat(141) }]) {
    assert.equal(parseReport({ ...report, ...change }), null)
  }
})

test("reporter must have a single configured identity", () => {
  const token = "a".repeat(43)
  const hash = createHash("sha256").update(token).digest("hex")
  const keys = { AMS_REPORT_MERCH_SHA256: hash }
  assert.equal(authorizedAgent(null, keys), null)
  assert.equal(authorizedAgent("Bearer " + token, {}), null)
  assert.equal(authorizedAgent("Bearer " + token, keys), "merch")
  assert.equal(authorizedAgent("Bearer " + token, { ...keys, AMS_REPORT_SUPPORT_SHA256: hash }), null)
})
