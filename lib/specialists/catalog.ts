export const SPECIALIST_IDS = [
  "engineering",
  "compliance",
  "revenue",
  "growth",
  "support",
  "finance",
  "creator",
  "merch",
] as const

export type SpecialistId = (typeof SPECIALIST_IDS)[number]

export type SpecialistDefinition = {
  id: SpecialistId
  number: number
  name: string
  job: string
  reusedAgents: readonly string[]
  reusedAutomations: readonly string[]
}

export const SPECIALISTS: readonly SpecialistDefinition[] = [
  {
    id: "engineering",
    number: 1,
    name: "Engineering and Release",
    job: "Check platform health, Redis persistence, Android release flags, and backend monitoring readiness.",
    reusedAgents: ["android-build-agent", "aspect-overmind", "technical-support-agent"],
    reusedAutomations: [
      "GET /api/health",
      "lib/server/redis-readiness.ts",
      "lib/server/backend-monitoring.ts",
      "Vercel cron /api/internal/monitoring/run",
    ],
  },
  {
    id: "compliance",
    number: 2,
    name: "Google and Platform Compliance",
    job: "Check Google customer authentication, NextAuth origin, owner allowlist, and public legal routes.",
    reusedAgents: ["aspect-overmind"],
    reusedAutomations: [
      "lib/auth.ts",
      "lib/auth-origin.ts",
      "app/privacy/page.tsx",
      "app/terms/page.tsx",
      "docs/AMS_GOOGLE_OAUTH_VERIFICATION_PACKET.md",
    ],
  },
  {
    id: "revenue",
    number: 3,
    name: "Revenue and Funnel",
    job: "Confirm paid checkout stays paused and report Fiverr intake plus Quick Audit gate status.",
    reusedAgents: ["marketing-audit-agent", "ams-fiverr-bridge", "sales-agent", "outreach-agent"],
    reusedAutomations: [
      "lib/content-agent-launch.ts",
      "lib/server/quick-audit-runtime.ts",
      "lib/server/fiverr-operations.ts",
      "lib/server/command-center-telemetry.ts",
    ],
  },
  {
    id: "growth",
    number: 4,
    name: "Growth and Competitive Intelligence",
    job: "Inventory live growth agents and report whether analytics storage and live research are connected.",
    reusedAgents: [
      "seo-agent",
      "lead-magnet-agent",
      "analytics-agent",
      "research-agent",
      "content-agent",
    ],
    reusedAutomations: [
      "app/agents/agentCatalog.ts",
      "lib/server/analytics-runs.ts",
      "lib/server/live-research.ts",
    ],
  },
  {
    id: "support",
    number: 5,
    name: "Customer Experience and Support",
    job: "Check support contact surfaces and the Android beta tester roster store.",
    reusedAgents: ["customer-support-agent", "nurture-agent", "notifier-agent"],
    reusedAutomations: [
      "app/contact/page.tsx",
      "lib/server/android-beta-testers.ts",
      "app/android-beta/page.tsx",
    ],
  },
  {
    id: "finance",
    number: 6,
    name: "Finance and Unit Economics",
    job: "Read Stripe reporting if configured and confirm every paid checkout flag remains closed.",
    reusedAgents: ["analytics-agent"],
    reusedAutomations: [
      "lib/server/command-center-telemetry.ts",
      "lib/server/credit-ledger.ts",
      "docs/AMS_PAID_CHECKOUT_LAUNCH_GATES.md",
    ],
  },
  {
    id: "creator",
    number: 7,
    name: "Creator Automation",
    job: "Report Twitch, YouTube owner connection, social publisher, and Content Agent runtime status.",
    reusedAgents: [
      "content-agent",
      "email-campaign-agent",
      "twitch-watcher-agent",
      "youtube-uploader-agent",
      "social-publisher-agent",
    ],
    reusedAutomations: [
      "lib/server/twitch-pilot.ts",
      "lib/server/youtube-owner-connection.ts",
      "lib/server/social-publisher.ts",
      "lib/server/social-campaign-agent.ts",
      "GET /api/internal/agents/orchestrator",
    ],
  },
  {
    id: "merch",
    number: 8,
    name: "Merch and Commerce",
    job: "Check Shopify Admin connectivity when configured and keep catalog writes draft-only.",
    reusedAgents: ["shopify-agent", "product-creator-agent"],
    reusedAutomations: [
      "lib/server/shopify-admin.ts",
      "GET /api/internal/agents/shopify",
    ],
  },
] as const

export function getSpecialist(id: string): SpecialistDefinition | undefined {
  return SPECIALISTS.find((specialist) => specialist.id === id)
}

export function isSpecialistId(value: string): value is SpecialistId {
  return (SPECIALIST_IDS as readonly string[]).includes(value)
}
