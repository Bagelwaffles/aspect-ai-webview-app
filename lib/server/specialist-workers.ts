import { agents } from "@/app/agents/agentCatalog"
import { isCustomerAuthConfigured } from "@/lib/auth"
import { configuredNextAuthOrigin } from "@/lib/auth-origin"
import { isSubscriptionCheckoutEnabled } from "@/lib/content-agent-launch"
import {
  SPECIALISTS,
  type SpecialistDefinition,
  type SpecialistId,
  getSpecialist,
  isSpecialistId,
} from "@/lib/specialists/catalog"
import { listAndroidBetaTesters } from "@/lib/server/android-beta-testers"
import { getCommandCenterTelemetry } from "@/lib/server/command-center-telemetry"
import { isLiveResearchConfigured } from "@/lib/server/live-research"
import { checkRedisReadiness } from "@/lib/server/redis-readiness"
import {
  isShopifyAdminConfigured,
  verifyShopifyAdminConnection,
} from "@/lib/server/shopify-admin"
import { getSocialPublisherConfiguration } from "@/lib/server/social-publisher"
import {
  getTwitchPilotStatus,
  isTwitchPilotConfigured,
} from "@/lib/server/twitch-pilot"
import {
  getYouTubeOwnerConnectionStatus,
  isYouTubeOwnerOAuthConfigured,
} from "@/lib/server/youtube-owner-connection"

export type ConnectionState = "connected" | "not_connected"
export type PaymentsCardStatus = "PAUSED" | "ACTIVE" | "UNKNOWN"
export type StripeMode = "live" | "test" | "unknown" | "missing"

export type CommanderPaymentsCheck = {
  status: PaymentsCardStatus
  paused: boolean
  checkoutClosed: boolean
  stripeMode: StripeMode
  reason: string
}

export type SpecialistReport = {
  id: SpecialistId
  number: number
  name: string
  job: string
  reusedAgents: readonly string[]
  reusedAutomations: readonly string[]
  dashboardConnection: ConnectionState
  externalConnection: ConnectionState
  status: "ok" | "degraded" | "not_connected" | "paused"
  summary: string
  details: string[]
  paymentsPaused: boolean
  checkedAt: string
}

export type CommanderSnapshot = {
  commander: "Aspect Overmind"
  paymentsPaused: boolean
  paymentsStatus: PaymentsCardStatus
  paymentsReason: string
  stripeMode: StripeMode
  checkedAt: string
  dashboardConnections: {
    connected: number
    total: 8
  }
  specialists: SpecialistReport[]
}

type WorkerContext = {
  env: NodeJS.ProcessEnv
  now: () => Date
}

function flagTrue(env: NodeJS.ProcessEnv, name: string) {
  return env[name]?.trim().toLowerCase() === "true"
}

function checkoutPaused(env: NodeJS.ProcessEnv) {
  return (
    !isSubscriptionCheckoutEnabled(env) &&
    !flagTrue(env, "NEXT_PUBLIC_AMS_QUICK_AUDIT_CHECKOUT_ENABLED") &&
    !flagTrue(env, "NEXT_PUBLIC_AMS_CREDIT_TOPUP_CHECKOUT_ENABLED") &&
    env.AMS_QUICK_AUDIT_PUBLIC_SALES_ENABLED?.trim().toLowerCase() !== "true"
  )
}

function stripeKeysFromEnv(env: NodeJS.ProcessEnv) {
  return [
    env.STRIPE_SECRET_KEY,
    env.AMS_STRIPE_QUICK_AUDIT_LIVE_SECRET_KEY,
    env.AMS_STRIPE_QUICK_AUDIT_SECRET_KEY,
  ]
    .map((value) => value?.trim() ?? "")
    .filter(Boolean)
}

function stripeModeFromKey(key: string): Exclude<StripeMode, "missing"> {
  if (key.startsWith("sk_live_") || key.startsWith("rk_live_")) return "live"
  if (key.startsWith("sk_test_") || key.startsWith("rk_test_")) return "test"
  return "unknown"
}

function stripeModeFromEnv(env: NodeJS.ProcessEnv): StripeMode {
  const modes = new Set(stripeKeysFromEnv(env).map(stripeModeFromKey))
  if (modes.size === 0) return "missing"
  if (modes.has("live") && modes.has("test")) return "unknown"
  if (modes.has("unknown")) return "unknown"
  if (modes.has("live")) return "live"
  return "test"
}

export function stripeConfigConflict(env: NodeJS.ProcessEnv = process.env) {
  const modes = new Set(stripeKeysFromEnv(env).map(stripeModeFromKey))
  return modes.has("live") && modes.has("test")
}

export function commanderPaymentsCheck(
  env: NodeJS.ProcessEnv = process.env,
): CommanderPaymentsCheck {
  const checkoutClosed = checkoutPaused(env)
  const stripeMode = stripeModeFromEnv(env)

  if (!checkoutClosed) {
    return {
      status: "ACTIVE",
      paused: false,
      checkoutClosed: false,
      stripeMode,
      reason: "A paid checkout flag is open. Payments are not paused.",
    }
  }

  if (stripeConfigConflict(env)) {
    return {
      status: "UNKNOWN",
      paused: false,
      checkoutClosed: true,
      stripeMode: "unknown",
      reason: "Checkout flags are closed, but test and live Stripe keys are both present.",
    }
  }

  if (stripeMode === "live") {
    return {
      status: "UNKNOWN",
      paused: false,
      checkoutClosed: true,
      stripeMode,
      reason: "Checkout flags are closed, but Stripe is in live mode.",
    }
  }

  if (stripeMode === "unknown") {
    return {
      status: "UNKNOWN",
      paused: false,
      checkoutClosed: true,
      stripeMode,
      reason: "Checkout flags are closed, but Stripe mode could not be verified.",
    }
  }

  return {
    status: "PAUSED",
    paused: true,
    checkoutClosed: true,
    stripeMode,
    reason:
      stripeMode === "test"
        ? "Checkout flags are closed and Stripe is in test mode."
        : "Checkout flags are closed and Stripe is not configured.",
  }
}

function report(
  definition: SpecialistDefinition,
  now: Date,
  fields: Omit<
    SpecialistReport,
    | "id"
    | "number"
    | "name"
    | "job"
    | "reusedAgents"
    | "reusedAutomations"
    | "paymentsPaused"
    | "checkedAt"
  > & { paymentsPaused?: boolean },
): SpecialistReport {
  return {
    id: definition.id,
    number: definition.number,
    name: definition.name,
    job: definition.job,
    reusedAgents: definition.reusedAgents,
    reusedAutomations: definition.reusedAutomations,
    ...fields,
    paymentsPaused: fields.paymentsPaused ?? commanderPaymentsCheck().paused,
    checkedAt: now.toISOString(),
  }
}

async function runEngineering(definition: SpecialistDefinition, context: WorkerContext) {
  const redis = await checkRedisReadiness()
  const androidVerified =
    context.env.AMS_ANDROID_VERIFICATION_CONFIRMED?.trim().toLowerCase() === "true"
  const details = [
    `Redis persistence: ${redis.state}`,
    redis.checked ? `Redis ping latency: ${redis.latencyMs ?? "unknown"} ms` : "Redis ping was not completed",
    `Android Play verification confirmed: ${androidVerified ? "yes" : "no"}`,
    "Backend monitoring cron remains /api/internal/monitoring/run",
  ]

  if (redis.state === "ready") {
    return report(definition, context.now(), {
      dashboardConnection: "connected",
      externalConnection: "connected",
      status: androidVerified ? "ok" : "degraded",
      summary: androidVerified
        ? "Platform persistence is ready and Android verification is marked complete."
        : "Platform persistence is ready. Android Play verification is still marked unconfirmed.",
      details,
    })
  }

  return report(definition, context.now(), {
    dashboardConnection: "connected",
    externalConnection: "not_connected",
    status: "not_connected",
    summary:
      redis.state === "missing"
        ? "Redis is not configured, so engineering health cannot confirm persistence."
        : "Redis is configured but did not answer the readiness ping.",
    details,
  })
}

async function runCompliance(definition: SpecialistDefinition, context: WorkerContext) {
  const authConfigured = Boolean(
    context.env.GOOGLE_CLIENT_ID?.trim() &&
      context.env.GOOGLE_CLIENT_SECRET?.trim() &&
      context.env.NEXTAUTH_SECRET?.trim() &&
      context.env.NEXTAUTH_URL?.trim(),
  )
  const origin = configuredNextAuthOrigin(context.env)
  const owner = Boolean(context.env.AMS_OWNER_EMAIL?.trim())
  const details = [
    `Customer Google authentication: ${authConfigured ? "configured" : "not configured"}`,
    `NextAuth origin: ${origin ?? "missing"}`,
    `Owner allowlist: ${owner ? "configured" : "missing"}`,
    "Privacy Policy route: /privacy",
    "Terms route: /terms",
    "Google data-use disclosures remain on the existing privacy and OAuth pages",
  ]

  if (authConfigured && origin && owner) {
    return report(definition, context.now(), {
      dashboardConnection: "connected",
      externalConnection: "not_connected",
      status: "degraded",
      summary:
        "Google sign-in, NextAuth origin, and the owner allowlist are configured. A configured key is not a verified Google connection.",
      details,
    })
  }

  return report(definition, context.now(), {
    dashboardConnection: "connected",
    externalConnection: "not_connected",
    status: "not_connected",
    summary:
      "Google or owner authentication is not fully configured in this environment. Legal pages remain published.",
    details,
  })
}

async function runRevenue(definition: SpecialistDefinition, context: WorkerContext) {
  const paused = checkoutPaused(context.env)
  const telemetry = await getCommandCenterTelemetry()
  const audit = agents.find((agent) => agent.slug === "marketing-audit-agent")
  const details = [
    `Subscription checkout enabled: ${isSubscriptionCheckoutEnabled(context.env) ? "yes" : "no"}`,
    `Quick Audit checkout enabled: ${flagTrue(context.env, "NEXT_PUBLIC_AMS_QUICK_AUDIT_CHECKOUT_ENABLED") ? "yes" : "no"}`,
    `Credit top-up checkout enabled: ${flagTrue(context.env, "NEXT_PUBLIC_AMS_CREDIT_TOPUP_CHECKOUT_ENABLED") ? "yes" : "no"}`,
    `Fiverr intake configured: ${telemetry.fiverr.intakeConfigured ? "yes" : "no"}`,
    `Recent Fiverr operations: ${telemetry.fiverr.recentOperations.length}`,
    `Marketing Audit Agent catalog status: ${audit?.status ?? "missing"}`,
    "This worker never opens checkout or creates a payment.",
  ]

  if (!paused) {
    return report(definition, context.now(), {
      dashboardConnection: "connected",
      externalConnection: "connected",
      status: "degraded",
      summary:
        "A paid checkout flag is open. Payments must stay paused until the business license is in place.",
      details,
    })
  }

  return report(definition, context.now(), {
    dashboardConnection: "connected",
    externalConnection: "not_connected",
    status: "paused",
    summary: telemetry.fiverr.intakeConfigured
      ? "Paid checkout is paused. Fiverr intake is configured, but a configured key is not a verified Fiverr connection."
      : "Paid checkout is paused. Fiverr intake is not connected.",
    details,
  })
}

async function runGrowth(definition: SpecialistDefinition, context: WorkerContext) {
  const redis = await checkRedisReadiness()
  const liveGrowth = agents.filter(
    (agent) =>
      agent.status === "live" &&
      ["seo-agent", "lead-magnet-agent", "content-agent", "email-campaign-agent"].includes(agent.slug),
  )
  const researchConfigured = isLiveResearchConfigured(context.env)
  const details = [
    `Live growth agents: ${liveGrowth.map((agent) => agent.name).join(", ") || "none"}`,
    `Analytics persistence: ${redis.state}`,
    `Live research provider: ${researchConfigured ? "configured, not verified" : "not connected"}`,
    "This worker does not scrape competitors or invent rankings.",
  ]

  return report(definition, context.now(), {
    dashboardConnection: "connected",
    externalConnection: "not_connected",
    status: redis.state === "ready" ? "degraded" : "not_connected",
    summary: researchConfigured
      ? "Growth catalog is available. Live research is configured, but a configured key is not a verified research connection."
      : "Growth catalog is available. Live competitive research stays not connected until TAVILY_API_KEY is set.",
    details,
  })
}

async function runSupport(definition: SpecialistDefinition, context: WorkerContext) {
  const redis = await checkRedisReadiness()
  let testerCount: number | null = null
  if (redis.state === "ready") {
    try {
      testerCount = (await listAndroidBetaTesters(100)).length
    } catch {
      testerCount = null
    }
  }

  const details = [
    "Public contact route: /contact",
    "Android beta route: /android-beta",
    `Support roster store: ${redis.state}`,
    testerCount === null
      ? "Android beta tester count: unavailable"
      : `Android beta testers stored: ${testerCount}`,
    "Customer Support Agent remains planned; this worker reports real roster and contact surfaces only.",
  ]

  return report(definition, context.now(), {
    dashboardConnection: "connected",
    externalConnection: redis.state === "ready" ? "connected" : "not_connected",
    status: redis.state === "ready" ? "ok" : "not_connected",
    summary:
      redis.state === "ready"
        ? "Support contact routes are published and the beta roster store answered."
        : "Support routes exist, but the beta roster store is not connected.",
    details,
  })
}

async function runFinance(definition: SpecialistDefinition, context: WorkerContext) {
  const paused = checkoutPaused(context.env)
  const telemetry = await getCommandCenterTelemetry()
  const details = [
    `Checkout paused: ${paused ? "yes" : "no"}`,
    `Stripe reporting configured: ${telemetry.stripe.configured ? "yes" : "no"}`,
    `Stripe reporting connected: ${telemetry.stripe.connected ? "yes" : "no"}`,
    `Stripe mode: ${telemetry.stripe.mode}`,
    telemetry.stripe.error ? `Stripe reporting note: ${telemetry.stripe.error}` : "Stripe reporting returned a live read",
    "This worker never creates charges, refunds, or checkout sessions.",
  ]

  if (!paused) {
    return report(definition, context.now(), {
      dashboardConnection: "connected",
      externalConnection: telemetry.stripe.connected ? "connected" : "not_connected",
      status: "degraded",
      summary: "A paid checkout flag is open. Finance will not enable or run payments.",
      details,
    })
  }

  if (!telemetry.stripe.configured) {
    return report(definition, context.now(), {
      dashboardConnection: "connected",
      externalConnection: "not_connected",
      status: "paused",
      summary: "Payments stay paused. Stripe reporting is not connected in this environment.",
      details,
    })
  }

  return report(definition, context.now(), {
    dashboardConnection: "connected",
    externalConnection: telemetry.stripe.connected ? "connected" : "not_connected",
    status: telemetry.stripe.connected ? "paused" : "not_connected",
    summary: telemetry.stripe.connected
      ? `Payments stay paused. Stripe ${telemetry.stripe.mode} reporting answered a read-only check.`
      : "Payments stay paused. Stripe is configured but reporting did not connect.",
    details,
  })
}

async function runCreator(definition: SpecialistDefinition, context: WorkerContext) {
  const twitchConfigured = isTwitchPilotConfigured(context.env)
  const youtubeConfigured = isYouTubeOwnerOAuthConfigured(context.env)
  const publishers = getSocialPublisherConfiguration(context.env)
  const publisherReady = Object.values(publishers).some(Boolean)
  let twitchConnected = false
  let youtubeConnected = false

  if (twitchConfigured) {
    try {
      const status = await getTwitchPilotStatus()
      twitchConnected = status.connected
    } catch {
      twitchConnected = false
    }
  }

  if (youtubeConfigured) {
    try {
      youtubeConnected = (await getYouTubeOwnerConnectionStatus()).connected
    } catch {
      youtubeConnected = false
    }
  }

  const details = [
    `Twitch pilot configured: ${twitchConfigured ? "yes" : "no"}`,
    `Twitch owner connection: ${twitchConnected ? "connected" : "not connected"}`,
    `YouTube owner OAuth configured: ${youtubeConfigured ? "yes" : "no"}`,
    `YouTube owner connection: ${youtubeConnected ? "connected" : "not connected"}`,
    `Social publisher channels configured: ${publisherReady ? "yes" : "no"}`,
    `Content Agent launch enabled: ${context.env.NODE_ENV === "production" || flagTrue(context.env, "NEXT_PUBLIC_AMS_CONTENT_AGENT_LIVE") ? "yes" : "no"}`,
    "Creator jobs stay approval-first. This worker does not publish.",
  ]

  const anyExternal = twitchConnected || youtubeConnected
  return report(definition, context.now(), {
    dashboardConnection: "connected",
    externalConnection: anyExternal ? "connected" : "not_connected",
    status: anyExternal ? "ok" : publisherReady ? "degraded" : "not_connected",
    summary: anyExternal
      ? "At least one creator automation connection answered."
      : publisherReady
        ? "Social publishing keys are configured, but a configured key is not a verified publishing connection."
        : "Creator automations are present in code, but Twitch, YouTube, and social publishing are not connected here.",
    details,
  })
}

async function runMerch(definition: SpecialistDefinition, context: WorkerContext) {
  const configured = isShopifyAdminConfigured(context.env)
  const productCreator = agents.find((agent) => agent.slug === "product-creator-agent")
  const details = [
    `Shopify Admin configured: ${configured ? "yes" : "no"}`,
    `Product Creator Agent catalog status: ${productCreator?.status ?? "missing"}`,
    "Shopify writes remain draft-only and approval-gated.",
    "This worker never publishes a product or takes a payment.",
  ]

  if (!configured) {
    return report(definition, context.now(), {
      dashboardConnection: "connected",
      externalConnection: "not_connected",
      status: "not_connected",
      summary: "Shopify is not connected. Product Creator remains a draft-only catalog agent.",
      details,
    })
  }

  try {
    await verifyShopifyAdminConnection()
    details.push("Shopify shop identity read succeeded")
    return report(definition, context.now(), {
      dashboardConnection: "connected",
      externalConnection: "connected",
      status: "ok",
      summary: "Shopify Admin answered a shop identity read. Catalog writes stay draft-only.",
      details,
    })
  } catch {
    return report(definition, context.now(), {
      dashboardConnection: "connected",
      externalConnection: "not_connected",
      status: "not_connected",
      summary: "Shopify credentials are present, but the shop identity read failed.",
      details,
    })
  }
}

const runners: Record<
  SpecialistId,
  (definition: SpecialistDefinition, context: WorkerContext) => Promise<SpecialistReport>
> = {
  engineering: runEngineering,
  compliance: runCompliance,
  revenue: runRevenue,
  growth: runGrowth,
  support: runSupport,
  finance: runFinance,
  creator: runCreator,
  merch: runMerch,
}

export async function runSpecialist(
  id: string,
  options: { env?: NodeJS.ProcessEnv; now?: () => Date } = {},
): Promise<SpecialistReport> {
  if (!isSpecialistId(id)) {
    throw new Error("UNKNOWN_SPECIALIST")
  }
  const definition = getSpecialist(id)!
  const context = {
    env: options.env ?? process.env,
    now: options.now ?? (() => new Date()),
  }
  const payments = commanderPaymentsCheck(context.env)

  try {
    const result = await runners[id](definition, context)
    return { ...result, paymentsPaused: payments.paused }
  } catch {
    return report(definition, context.now(), {
      dashboardConnection: "not_connected",
      externalConnection: "not_connected",
      status: "not_connected",
      summary: "This specialist worker failed before it could finish its check.",
      details: ["Worker check failed before a report could be completed."],
      paymentsPaused: payments.paused,
    })
  }
}

export async function getCommanderSnapshot(
  options: { env?: NodeJS.ProcessEnv; now?: () => Date } = {},
): Promise<CommanderSnapshot> {
  const specialists = await Promise.all(
    SPECIALISTS.map((specialist) => runSpecialist(specialist.id, options)),
  )
  const connected = specialists.filter(
    (specialist) => specialist.dashboardConnection === "connected",
  ).length

  const payments = commanderPaymentsCheck(options.env ?? process.env)

  return {
    commander: "Aspect Overmind",
    paymentsPaused: payments.paused,
    paymentsStatus: payments.status,
    paymentsReason: payments.reason,
    stripeMode: payments.stripeMode,
    checkedAt: (options.now ?? (() => new Date()))().toISOString(),
    dashboardConnections: { connected, total: 8 },
    specialists,
  }
}

export function commanderPaymentsPaused(env: NodeJS.ProcessEnv = process.env) {
  return commanderPaymentsCheck(env).paused
}

export function customerAuthReady() {
  return isCustomerAuthConfigured()
}
