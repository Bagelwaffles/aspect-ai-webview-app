import assert from "node:assert/strict"
import test from "node:test"
import { readFileSync } from "node:fs"

import { NextRequest } from "next/server"

import { GET as getCommander, POST as postCommander } from "../app/api/internal/commander/route"
import { GET as getCommanderReadiness } from "../app/api/internal/commander/readiness/route"
import { GET as getCommanderSchedule } from "../app/api/internal/commander/schedule/route"
import { SPECIALIST_IDS } from "../lib/specialists/catalog"
import {
  commanderWorkerRunCount,
  getCommanderActivitySnapshot,
  refreshCommanderActivity,
  resetCommanderWorkerRunCount,
  runDueCommanderChecks,
  sanitizeCommanderTask,
} from "../lib/server/commander-activity"
import { MemoryCommanderActivityStore } from "../lib/server/commander-activity-store"
import { getProviderReadiness } from "../lib/server/provider-readiness"
import { commanderPaymentsCheck } from "../lib/server/specialist-workers"
import type { SpecialistReport } from "../lib/server/specialist-workers"

const pausedEnv = {
  NODE_ENV: "test",
  NEXT_PUBLIC_AMS_SUBSCRIPTION_CHECKOUT_ENABLED: "false",
  NEXT_PUBLIC_AMS_QUICK_AUDIT_CHECKOUT_ENABLED: "false",
  NEXT_PUBLIC_AMS_CREDIT_TOPUP_CHECKOUT_ENABLED: "false",
  AMS_QUICK_AUDIT_PUBLIC_SALES_ENABLED: "false",
} as NodeJS.ProcessEnv

function fakeReport(id: (typeof SPECIALIST_IDS)[number], summary = "Specialist check finished."): SpecialistReport {
  return {
    id,
    number: SPECIALIST_IDS.indexOf(id) + 1,
    name: id,
    job: "check",
    reusedAgents: [],
    reusedAutomations: [],
    dashboardConnection: "connected",
    externalConnection: "not_connected",
    status: "degraded",
    summary,
    details: ["ok"],
    paymentsPaused: true,
    checkedAt: new Date().toISOString(),
  }
}

test("activity snapshot always returns the eight stable specialist ids", async () => {
  const store = new MemoryCommanderActivityStore()
  const snapshot = await getCommanderActivitySnapshot({ store, env: pausedEnv })
  assert.equal(snapshot.schemaVersion, 1)
  assert.deepEqual(
    snapshot.reports.map((report) => report.agent),
    [...SPECIALIST_IDS],
  )
  assert.equal(new Set(snapshot.reports.map((report) => report.agent)).size, 8)
  assert.equal(snapshot.dashboardConnections.total, 8)
  assert.equal(snapshot.externalConnections.total, 8)
})

test("partial worker failure still returns all eight cached records", async () => {
  const store = new MemoryCommanderActivityStore()
  await refreshCommanderActivity({
    store,
    env: pausedEnv,
    readiness: async () => ({
      redis: "missing",
      googleAuth: "missing",
      fiverr: "missing",
      stripe: "missing",
      twitch: "missing",
      youtube: "missing",
      shopify: "missing",
      socialPublishing: "missing",
      researchProvider: "missing",
    }),
    runWorker: async (id) => {
      if (id === "finance") throw new Error("simulated worker failure")
      return fakeReport(id)
    },
  })

  const snapshot = await getCommanderActivitySnapshot({ store, env: pausedEnv })
  assert.equal(snapshot.reports.length, 8)
  assert.equal(snapshot.reports.find((report) => report.agent === "finance")?.state, "failed")
  assert.equal(snapshot.reports.filter((report) => report.dashboardConnection === "connected").length, 7)
})

test("cached snapshot reads do not run specialist workers", async () => {
  const store = new MemoryCommanderActivityStore()
  resetCommanderWorkerRunCount()
  await refreshCommanderActivity({
    store,
    env: pausedEnv,
    readiness: async () => ({
      redis: "configured",
      googleAuth: "configured",
      fiverr: "missing",
      stripe: "missing",
      twitch: "missing",
      youtube: "missing",
      shopify: "missing",
      socialPublishing: "missing",
      researchProvider: "configured",
    }),
    runWorker: async (id) => fakeReport(id),
  })
  const before = commanderWorkerRunCount()
  await getCommanderActivitySnapshot({ store, env: pausedEnv })
  await getCommanderActivitySnapshot({ store, env: pausedEnv })
  assert.equal(commanderWorkerRunCount(), before)
})

test("stale detection marks old working and scheduled reports", async () => {
  const store = new MemoryCommanderActivityStore()
  const started = Date.parse("2027-01-02T12:00:00.000Z")
  await store.writeIfNewer({
    agent: "engineering",
    state: "working",
    task: "Specialist check is running.",
    health: "degraded",
    dashboardConnection: "connected",
    externalConnection: "not_connected",
    providers: { redis: "configured" },
    at: started,
    requiresApproval: false,
    startedAt: started,
    completedAt: null,
    failedAt: null,
    lastSuccessfulCheckAt: null,
    observedAt: started,
  })
  await store.writeIfNewer({
    agent: "compliance",
    state: "completed",
    task: "Compliance check finished.",
    health: "degraded",
    dashboardConnection: "connected",
    externalConnection: "not_connected",
    providers: { googleAuth: "configured" },
    at: started,
    requiresApproval: false,
    startedAt: started,
    completedAt: started,
    failedAt: null,
    lastSuccessfulCheckAt: started,
    observedAt: started,
  })

  const workingStale = await getCommanderActivitySnapshot({
    store,
    env: pausedEnv,
    now: () => new Date(started + 91_000),
  })
  assert.equal(workingStale.reports.find((report) => report.agent === "engineering")?.state, "stale")

  const scheduledFresh = await getCommanderActivitySnapshot({
    store,
    env: pausedEnv,
    now: () => new Date(started + 60 * 60_000),
  })
  assert.equal(scheduledFresh.reports.find((report) => report.agent === "compliance")?.state, "completed")

  const scheduledStale = await getCommanderActivitySnapshot({
    store,
    env: pausedEnv,
    now: () => new Date(started + 7 * 60 * 60_000),
  })
  assert.equal(scheduledStale.reports.find((report) => report.agent === "compliance")?.state, "stale")
})

test("duplicate specialist execution is blocked by the activity lock", async () => {
  const store = new MemoryCommanderActivityStore()
  assert.equal(await store.acquireLock("engineering", "holder"), true)
  let runs = 0
  const refreshed = await refreshCommanderActivity(
    {
      store,
      env: pausedEnv,
      readiness: async () => ({
        redis: "missing",
        googleAuth: "missing",
        fiverr: "missing",
        stripe: "missing",
        twitch: "missing",
        youtube: "missing",
        shopify: "missing",
        socialPublishing: "missing",
        researchProvider: "missing",
      }),
      runWorker: async (id) => {
        runs += 1
        return fakeReport(id)
      },
    },
    ["engineering"],
  )
  assert.equal(runs, 0)
  assert.equal(refreshed.results[0]?.outcome, "locked")
})

test("out-of-order activity writes are rejected", async () => {
  const store = new MemoryCommanderActivityStore()
  const newer = {
    agent: "merch" as const,
    state: "completed",
    task: "Newer merch report",
    health: "ok",
    dashboardConnection: "connected",
    externalConnection: "connected",
    providers: { shopify: "verified" },
    at: 2_000,
    requiresApproval: false,
    startedAt: 2_000,
    completedAt: 2_000,
    failedAt: null,
    lastSuccessfulCheckAt: 2_000,
    observedAt: 2_000,
  }
  assert.equal(await store.writeIfNewer(newer), "written")
  assert.equal(
    await store.writeIfNewer({ ...newer, at: 1_000, task: "Older merch report" }),
    "rejected_out_of_order",
  )
  assert.equal((await store.read("merch"))?.task, "Newer merch report")
})

test("configured provider keys are not treated as verified connections", async () => {
  const env = {
    ...pausedEnv,
    GOOGLE_CLIENT_ID: "google-client-id",
    GOOGLE_CLIENT_SECRET: "google-client-secret",
    NEXTAUTH_SECRET: "nextauth-secret",
    NEXTAUTH_URL: "https://www.aspectmarketingsolutions.app",
    TAVILY_API_KEY: "tvly-configured-not-verified",
    STRIPE_SECRET_KEY: "sk_test_configured_not_verified",
    AMS_N8N_INTERNAL_KEY: "fiverr-intake-configured",
  } as NodeJS.ProcessEnv

  const configuredOnly = await getProviderReadiness({ env, verify: false })
  assert.equal(configuredOnly.googleAuth, "configured")
  assert.equal(configuredOnly.researchProvider, "configured")
  assert.equal(configuredOnly.stripe, "configured")
  assert.equal(configuredOnly.fiverr, "configured")
  assert.notEqual(configuredOnly.googleAuth, "verified")
  assert.notEqual(configuredOnly.researchProvider, "verified")

  const missing = await getProviderReadiness({ env: pausedEnv, verify: false })
  assert.equal(missing.googleAuth, "missing")
  assert.equal(missing.researchProvider, "missing")
  assert.equal(missing.stripe, "missing")
  assert.equal(missing.shopify, "missing")
})

test("payments status covers paused, active, unknown, and conflicting Stripe keys", () => {
  assert.equal(commanderPaymentsCheck(pausedEnv).status, "PAUSED")
  assert.equal(
    commanderPaymentsCheck({
      ...pausedEnv,
      NEXT_PUBLIC_AMS_CREDIT_TOPUP_CHECKOUT_ENABLED: "true",
    }).status,
    "ACTIVE",
  )
  assert.equal(
    commanderPaymentsCheck({
      ...pausedEnv,
      STRIPE_SECRET_KEY: "sk_live_example",
    }).status,
    "UNKNOWN",
  )
  assert.equal(
    commanderPaymentsCheck({
      ...pausedEnv,
      STRIPE_SECRET_KEY: "sk_test_example",
      AMS_STRIPE_QUICK_AUDIT_LIVE_SECRET_KEY: "sk_live_example",
    }).status,
    "UNKNOWN",
  )
})

test("scheduling stays disabled by default and does not run workers", async () => {
  const store = new MemoryCommanderActivityStore()
  let runs = 0
  const result = await runDueCommanderChecks({
    store,
    env: pausedEnv,
    runWorker: async (id) => {
      runs += 1
      return fakeReport(id)
    },
  })
  assert.equal(result.enabled, false)
  assert.deepEqual(result.ran, [])
  assert.equal(runs, 0)
})

test("commander routes reject unauthorized reads and refreshes", async () => {
  const unauthorized = await getCommander(new NextRequest("https://www.aspectmarketingsolutions.app/api/internal/commander"))
  assert.equal(unauthorized.status, 401)
  const refresh = await postCommander(
    new NextRequest("https://www.aspectmarketingsolutions.app/api/internal/commander", { method: "POST" }),
  )
  assert.equal(refresh.status, 401)
  const readiness = await getCommanderReadiness(
    new NextRequest("https://www.aspectmarketingsolutions.app/api/internal/commander/readiness"),
  )
  assert.equal(readiness.status, 401)
  const schedule = await getCommanderSchedule(
    new NextRequest("https://www.aspectmarketingsolutions.app/api/internal/commander/schedule"),
  )
  assert.equal(schedule.status, 401)
})

test("activity tasks are sanitized and workers never publish or charge", () => {
  assert.equal(
    sanitizeCommanderTask("Owner owner@example.com used sk_live_secretvalue and Bearer abc.def"),
    "Owner [redacted] used [redacted] and [redacted]",
  )
  assert.ok(sanitizeCommanderTask("x".repeat(200)).length <= 140)

  const workers = readFileSync(new URL("../lib/server/specialist-workers.ts", import.meta.url), "utf8")
  const activity = readFileSync(new URL("../lib/server/commander-activity.ts", import.meta.url), "utf8")
  for (const source of [workers, activity]) {
    assert.doesNotMatch(source, /publishSocial|createCheckout|charges\.create|refunds\.create/)
    assert.doesNotMatch(source, /NEXT_PUBLIC_AMS_SUBSCRIPTION_CHECKOUT_ENABLED\s*=\s*["']true["']/)
  }
})
