import { SUBSCRIPTION_INCLUDED_AGENTS } from "@/lib/subscription-agent-catalog"

import type { Agent } from "./agentCatalog"

export type AgentSalesMode = "subscription" | "one-time" | "beta" | "roadmap"

export type AgentSalesOffer = {
  mode: AgentSalesMode
  label: string
  price: string
  detail: string
  primaryLabel: string
  primaryHref: string
  secondaryLabel?: string
  secondaryHref?: string
  videoEmbedUrl: string | null
  videoTitle: string
}

/** The previous shared HeyGen ID returned video_not_found on October 26, 2026.\n * Only enable a replacement after its public embed is independently verified. */
export const AMS_AGENT_SALES_VIDEO_EMBED_URL: string | null = null

const subscriptionSlugs = new Set(SUBSCRIPTION_INCLUDED_AGENTS.map((agent) => agent.slug))

export function isSubscriptionAgent(agent: Agent) {
  return subscriptionSlugs.has(agent.slug as (typeof SUBSCRIPTION_INCLUDED_AGENTS)[number]["slug"])
}

export function getAgentSalesOffer(
  agent: Agent,
  subscriptionCheckoutLive = false,
  auditCheckoutLive = false,
): AgentSalesOffer {
  const video = {
    videoEmbedUrl: AMS_AGENT_SALES_VIDEO_EMBED_URL,
    videoTitle: `AMS sales overview on the ${agent.name} sales page`,
  }

  if (isSubscriptionAgent(agent)) {
    return {
      mode: "subscription",
      label: subscriptionCheckoutLive ? "Available now" : "Production-verified; checkout paused",
      price: "From $29/month",
      detail: subscriptionCheckoutLive
        ? "Included in every AMS shared-credit subscription plan. One completed generation uses one shared plan credit."
        : "This agent is production-verified, but AMS is not accepting new subscription payments right now. No new subscription payment can start while the gate is closed. Existing customers can still manage billing.",
      primaryLabel: subscriptionCheckoutLive ? "Choose an AMS plan" : "View plan availability",
      primaryHref: "/pricing#plans",
      secondaryLabel: "Open this agent",
      secondaryHref: agent.launchHref,
      ...video,
    }
  }

  if (agent.slug === "marketing-audit-agent") {
    return {
      mode: "one-time",
      label: auditCheckoutLive ? "Public paid service" : "Checkout paused",
      price: "$49 one-time",
      detail: auditCheckoutLive
        ? "The existing Quick Marketing Audit offer is available through the AMS checkout and fulfillment path."
        : "The $49 Quick Marketing Audit is an existing offer, but checkout is paused and no payment is accepted.",
      primaryLabel: auditCheckoutLive ? "Buy the $49 audit" : "Review the $49 audit offer",
      primaryHref: "/quick-marketing-audit",
      secondaryLabel: "See all pricing",
      secondaryHref: "/pricing",
      ...video,
    }
  }

  if (agent.status === "beta" && agent.launchHref && !agent.internal) {
    return {
      mode: "beta",
      label: "Controlled beta",
      price: "Not sold as a standalone product",
      detail: "This agent has a controlled product surface, but AMS has not promoted it to a generally available paid agent yet.",
      primaryLabel: "Explore the beta",
      primaryHref: agent.launchHref,
      secondaryLabel: "See available plans",
      secondaryHref: "/pricing",
      ...video,
    }
  }

  return {
    mode: "roadmap",
    label: agent.status === "blocked" ? "Blocked / roadmap" : "Roadmap agent",
    price: "Not for sale yet",
    detail: "This capability remains visible so buyers can understand the AMS roadmap without mistaking unfinished work for a working product.",
    primaryLabel: "Browse the agent catalog",
    primaryHref: "/agents#catalog",
    secondaryLabel: "Review launch status",
    secondaryHref: "/contact",
    ...video,
  }
}

export function getCategoryOutcome(category: Agent["category"]) {
  switch (category) {
    case "Marketing":
      return "Turn marketing work into a repeatable, human-reviewed workflow instead of rebuilding the same campaign assets from scratch."
    case "Sales":
      return "Move from raw prospect context to a clearer next sales action while keeping customer-facing outreach under human control."
    case "Automation":
      return "Reduce repetitive handoffs with scoped workflows that keep triggers, integrations, approvals, and failures visible."
    case "Content":
      return "Create usable business content faster while keeping the final message, brand voice, and publishing decision in your hands."
    case "Commerce":
      return "Package products and commerce work into structured drafts and workflows without pretending AMS can publish or sell before authorization."
    case "Operations":
      return "Give operators a clearer view of business activity, evidence, support work, and next actions without hiding the controls."
    case "Research":
      return "Turn permitted source material into structured research inputs and briefs that can support better business decisions."
    case "Creator":
      return "Move creator work from idea to a more organized production handoff while retaining channel and publishing control."
    case "Platform":
      return "Coordinate the systems behind AMS with explicit authorization, auditability, and bounded execution instead of a black-box automation layer."
  }
}
