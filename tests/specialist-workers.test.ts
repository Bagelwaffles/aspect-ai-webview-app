import assert from "node:assert/strict"
import test from "node:test"

import { readFileSync } from "node:fs"

import { SPECIALISTS, SPECIALIST_IDS } from "../lib/specialists/catalog"
import {
  commanderPaymentsCheck,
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

test("commander payments card is PAUSED only when checkout is verifiably closed", async () => {
  const paused = commanderPaymentsCheck(pausedEnv)
  assert.equal(paused.status, "PAUSED")
  assert.equal(paused.paused, true)
  assert.equal(paused.checkoutClosed, true)

  const active = commanderPaymentsCheck({
    ...pausedEnv,
    NEXT_PUBLIC_AMS_SUBSCRIPTION_CHECKOUT_ENABLED: "true",
  })
  assert.equal(active.status, "ACTIVE")
  assert.equal(active.paused, false)
  assert.equal(active.checkoutClosed, false)

  const liveStripe = commanderPaymentsCheck({
    ...pausedEnv,
    STRIPE_SECRET_KEY: "sk_live_example",
  })
  assert.equal(liveStripe.status, "UNKNOWN")
  assert.equal(liveStripe.paused, false)
  assert.equal(liveStripe.stripeMode, "live")

  const conflict = commanderPaymentsCheck({
    ...pausedEnv,
    STRIPE_SECRET_KEY: "sk_test_example",
    AMS_STRIPE_QUICK_AUDIT_LIVE_SECRET_KEY: "sk_live_example",
  })
  assert.equal(conflict.status, "UNKNOWN")
  assert.equal(conflict.paused, false)

  const pausedSnapshot = await getCommanderSnapshot({ env: pausedEnv })
  assert.equal(pausedSnapshot.paymentsStatus, "PAUSED")
  assert.equal(pausedSnapshot.paymentsPaused, true)

  const activeSnapshot = await getCommanderSnapshot({
    env: {
      ...pausedEnv,
      NEXT_PUBLIC_AMS_QUICK_AUDIT_CHECKOUT_ENABLED: "true",
    },
  })
  assert.equal(activeSnapshot.paymentsStatus, "ACTIVE")
  assert.equal(activeSnapshot.paymentsPaused, false)
})

test("commander dashboard payments card uses the live payments check", () => {
  const page = readFileSync(new URL("../app/dashboard/commander/page.tsx", import.meta.url), "utf8")
  assert.match(page, /snapshot\.paymentsStatus/)
  assert.match(page, /snapshot\.paymentsReason/)
  assert.doesNotMatch(page, /<strong className=\{styles\.good\}>PAUSED<\/strong>/)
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
