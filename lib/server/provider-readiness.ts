import { configuredNextAuthOrigin } from "@/lib/auth-origin"
import { isLiveResearchConfigured } from "@/lib/server/live-research"
import { checkRedisReadiness, isRedisPersistenceConfigured } from "@/lib/server/redis-readiness"
import { isShopifyAdminConfigured, verifyShopifyAdminConnection } from "@/lib/server/shopify-admin"
import { getSocialPublisherConfiguration } from "@/lib/server/social-publisher"
import { getTwitchPilotStatus, isTwitchPilotConfigured } from "@/lib/server/twitch-pilot"
import {
  getYouTubeOwnerConnectionStatus,
  isYouTubeOwnerOAuthConfigured,
} from "@/lib/server/youtube-owner-connection"

export const PROVIDER_IDS = [
  "redis",
  "googleAuth",
  "fiverr",
  "stripe",
  "twitch",
  "youtube",
  "shopify",
  "socialPublishing",
  "researchProvider",
] as const

export type ProviderId = (typeof PROVIDER_IDS)[number]
export type ProviderReadinessStatus = "missing" | "configured" | "verified" | "failed" | "disabled"

export type ProviderReadiness = Record<ProviderId, ProviderReadinessStatus>

export type ProviderReadinessOptions = {
  env?: NodeJS.ProcessEnv
  verify?: boolean
  stripeProbe?: () => Promise<"verified" | "failed">
  shopifyProbe?: () => Promise<"verified" | "failed">
  twitchProbe?: () => Promise<"verified" | "failed" | "configured">
  youtubeProbe?: () => Promise<"verified" | "failed" | "configured">
  fiverrProbe?: () => Promise<"verified" | "failed" | "configured">
}

function present(env: NodeJS.ProcessEnv, name: string) {
  return Boolean(env[name]?.trim())
}

function googleAuthConfigured(env: NodeJS.ProcessEnv) {
  return Boolean(
    present(env, "GOOGLE_CLIENT_ID") &&
      present(env, "GOOGLE_CLIENT_SECRET") &&
      present(env, "NEXTAUTH_SECRET") &&
      configuredNextAuthOrigin(env),
  )
}

function stripeKeys(env: NodeJS.ProcessEnv) {
  return [
    env.STRIPE_SECRET_KEY,
    env.AMS_STRIPE_QUICK_AUDIT_LIVE_SECRET_KEY,
    env.AMS_STRIPE_QUICK_AUDIT_SECRET_KEY,
  ]
    .map((value) => value?.trim() ?? "")
    .filter(Boolean)
}

function stripeConfigured(env: NodeJS.ProcessEnv) {
  return stripeKeys(env).length > 0
}

function socialPublishingConfigured(env: NodeJS.ProcessEnv) {
  return Object.values(getSocialPublisherConfiguration(env)).some(Boolean)
}

function socialPublishingDisabled(env: NodeJS.ProcessEnv) {
  return env.AMS_SOCIAL_PUBLISHING_DISABLED?.trim().toLowerCase() === "true"
}

async function defaultStripeProbe(env: NodeJS.ProcessEnv): Promise<"verified" | "failed"> {
  const key = env.STRIPE_SECRET_KEY?.trim()
  if (!key) return "failed"
  try {
    const Stripe = (await import("stripe")).default
    const stripe = new Stripe(key)
    await stripe.charges.list({ limit: 1 })
    return "verified"
  } catch {
    return "failed"
  }
}

async function defaultFiverrProbe(env: NodeJS.ProcessEnv): Promise<"verified" | "failed" | "configured"> {
  const intake = present(env, "AMS_N8N_INTERNAL_KEY")
  const url = env.AMS_N8N_URL?.trim()
  if (!intake && !url) return "configured"
  if (!url) return "configured"
  try {
    const response = await fetch(`${url.replace(/\/$/, "")}/healthz`, {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(4_000),
    })
    return response.ok ? "verified" : "failed"
  } catch {
    return "failed"
  }
}

export async function getProviderReadiness(
  options: ProviderReadinessOptions = {},
): Promise<ProviderReadiness> {
  const env = options.env ?? process.env
  const verify = options.verify !== false

  const redis = !isRedisConfigured(env)
    ? "missing"
    : verify
      ? await redisStatus()
      : "configured"

  const googleAuth = googleAuthConfigured(env) ? "configured" : "missing"

  const fiverrConfigured = present(env, "AMS_N8N_INTERNAL_KEY") || present(env, "AMS_N8N_URL")
  const fiverr = !fiverrConfigured
    ? "missing"
    : verify
      ? await (options.fiverrProbe ?? (() => defaultFiverrProbe(env)))()
      : "configured"

  const stripe = !stripeConfigured(env)
    ? "missing"
    : verify
      ? await (options.stripeProbe ?? (() => defaultStripeProbe(env)))()
      : "configured"

  const twitch = !isTwitchPilotConfigured(env)
    ? "missing"
    : verify
      ? await (options.twitchProbe ?? (async () => {
          try {
            const status = await getTwitchPilotStatus({ env })
            return status.connected ? "verified" : "configured"
          } catch {
            return "failed"
          }
        }))()
      : "configured"

  const youtube = !isYouTubeOwnerOAuthConfigured(env)
    ? "missing"
    : verify
      ? await (options.youtubeProbe ?? (async () => {
          try {
            const status = await getYouTubeOwnerConnectionStatus({ env })
            return status.connected ? "verified" : "configured"
          } catch {
            return "failed"
          }
        }))()
      : "configured"

  const shopify = !isShopifyAdminConfigured(env)
    ? "missing"
    : verify
      ? await (options.shopifyProbe ?? (async () => {
          try {
            await verifyShopifyAdminConnection({ env })
            return "verified"
          } catch {
            return "failed"
          }
        }))()
      : "configured"

  const socialPublishing = socialPublishingDisabled(env)
    ? "disabled"
    : socialPublishingConfigured(env)
      ? "configured"
      : "missing"

  const researchProvider = isLiveResearchConfigured(env) ? "configured" : "missing"

  return {
    redis,
    googleAuth,
    fiverr: fiverr === "configured" && !fiverrConfigured ? "missing" : fiverr,
    stripe,
    twitch,
    youtube,
    shopify,
    socialPublishing,
    researchProvider,
  }
}

function isRedisConfigured(env: NodeJS.ProcessEnv) {
  if (env === process.env) return isRedisPersistenceConfigured()
  const url = (env.UPSTASH_REDIS_REST_URL ?? env.KV_REST_API_URL)?.trim()
  const token = (env.UPSTASH_REDIS_REST_TOKEN ?? env.KV_REST_API_TOKEN)?.trim()
  return Boolean(url && token)
}

async function redisStatus(): Promise<ProviderReadinessStatus> {
  const result = await checkRedisReadiness()
  if (result.state === "ready") return "verified"
  if (result.state === "missing") return "missing"
  return "failed"
}

export function specialistProviders(
  agent: string,
  readiness: ProviderReadiness,
): Record<string, ProviderReadinessStatus> {
  switch (agent) {
    case "engineering":
      return { redis: readiness.redis }
    case "compliance":
      return { googleAuth: readiness.googleAuth }
    case "revenue":
      return { fiverr: readiness.fiverr, stripe: readiness.stripe }
    case "growth":
      return { redis: readiness.redis, researchProvider: readiness.researchProvider }
    case "support":
      return { redis: readiness.redis }
    case "finance":
      return { stripe: readiness.stripe }
    case "creator":
      return {
        twitch: readiness.twitch,
        youtube: readiness.youtube,
        socialPublishing: readiness.socialPublishing,
      }
    case "merch":
      return { shopify: readiness.shopify }
    default:
      return {}
  }
}

export function anyProviderVerified(providers: Record<string, ProviderReadinessStatus>) {
  return Object.values(providers).includes("verified")
}
