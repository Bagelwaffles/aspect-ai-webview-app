import assert from "node:assert/strict"
import test from "node:test"

import { SPECIALISTS, SPECIALIST_IDS } from "../lib/specialists/catalog"
import {
  commanderPaymentsPaused,
  getCommanderSnapshot,
  runSpecialist,
} from "../lib/server/specialist-workers"

const pausedEnv = {
  NODE_ENV: "test",
  NEXT_PUBLIC_AMS_SUBSCRIPTION_CHECKOUT_ENABLED: "false",
  NEXT_PUBLIC_AMS_QUICK_AUDIT_CHECKOUT_ENABLED: "false",
  NEXT_PUBLIC_AMS_CREDIT_TOPUP_CHECKOUT_ENABLED: "false",
  AMS_QUICK_AUDIT_PUBLIC_SALES_ENABLED: "false",
} as NodeJS.ProcessEnv

test("catalog maps exactly eight specialists onto existing AMS agents", () => {
  assert.equal(SPECIALISTS.length, 8)
  assert.deepEqual(
    SPECIALISTS.map((specialist) => specialist.id),
    [...SPECIALIST_IDS],
  )
  for (const specialist of SPECIALISTS) {
    assert.ok(specialist.reusedAgents.length > 0)
    assert.ok(specialist.reusedAutomations.length > 0)
  }
})

test("payments stay paused unless a checkout flag is explicitly opened", () => {
  assert.equal(commanderPaymentsPaused(pausedEnv), true)
  assert.equal(
    commanderPaymentsPaused({
      ...pausedEnv,
      NEXT_PUBLIC_AMS_SUBSCRIPTION_CHECKOUT_ENABLED: "true",
    }),
    false,
  )
})

test("each specialist returns an honest dashboard report without enabling payments", async () => {
  for (const id of SPECIALIST_IDS) {
    const report = await runSpecialist(id, { env: pausedEnv })
    assert.equal(report.id, id)
    assert.equal(report.paymentsPaused, true)
    assert.ok(["connected", "not_connected"].includes(report.dashboardConnection))
    assert.ok(["connected", "not_connected"].includes(report.externalConnection))
    assert.ok(report.summary.length > 0)
    assert.ok(report.details.length > 0)
  }
})

test("commander snapshot includes all eight dashboard connections", async () => {
  const snapshot = await getCommanderSnapshot({ env: pausedEnv })
  assert.equal(snapshot.specialists.length, 8)
  assert.equal(snapshot.dashboardConnections.total, 8)
  assert.equal(snapshot.paymentsPaused, true)
  assert.equal(snapshot.commander, "Aspect Overmind")
})

test("unknown specialist ids fail closed", async () => {
  await assert.rejects(() => runSpecialist("overlord", { env: pausedEnv }), /UNKNOWN_SPECIALIST/)
})
