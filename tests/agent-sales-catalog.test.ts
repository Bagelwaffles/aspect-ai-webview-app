import assert from "node:assert/strict"
import { existsSync, readFileSync } from "node:fs"
import { join } from "node:path"
import test from "node:test"

import { agents } from "../app/agents/agentCatalog"
import {
  AMS_AGENT_SALES_VIDEO_EMBED_URL,
  getAgentSalesOffer,
} from "../app/agents/agentSales"
import { SUBSCRIPTION_INCLUDED_AGENTS } from "../lib/subscription-agent-catalog"

test("unverified shared video is hidden while every agent keeps its verified sales route", () => {
  assert.equal(AMS_AGENT_SALES_VIDEO_EMBED_URL, null)

  for (const agent of agents) {
    const offer = getAgentSalesOffer(agent)
    assert.ok(offer.primaryHref, `${agent.slug} needs a primary sales route`)
    assert.ok(offer.primaryLabel, `${agent.slug} needs a primary sales label`)
    assert.equal(offer.videoEmbedUrl, AMS_AGENT_SALES_VIDEO_EMBED_URL)
    assert.ok(offer.videoTitle, `${agent.slug} needs accessible video title text`)
    assert.equal(offer.videoEmbedUrl, null, `${agent.slug} must not show the broken shared embed`)
  }
})

test("missing video is omitted instead of displaying an unverified iframe", () => {
  const salesPageSource = readFileSync(join(process.cwd(), "app/agents/[slug]/page.tsx"), "utf8")
  assert.match(salesPageSource, /offer\.videoEmbedUrl\s*\?/)
  assert.doesNotMatch(salesPageSource, /Video preview currently unavailable/)
  assert.match(salesPageSource, /\) : null\}/)
  assert.doesNotMatch(salesPageSource, /watch the sales video/)
})

test("the seven verified shared-credit agents sell only through existing subscription plans", () => {
  for (const included of SUBSCRIPTION_INCLUDED_AGENTS) {
    const agent = agents.find((candidate) => candidate.slug === included.slug)
    assert.ok(agent, `${included.slug} must remain in the agent catalog`)

    const offer = getAgentSalesOffer(agent)
    assert.equal(offer.mode, "subscription")
    assert.equal(offer.price, "From $29/month")
    assert.equal(offer.primaryHref, "/pricing#plans")
    assert.equal(offer.secondaryHref, included.href)
  }
})

test("subscription offers distinguish verified capability from ability to buy today", () => {
  for (const included of SUBSCRIPTION_INCLUDED_AGENTS) {
    const agent = agents.find((candidate) => candidate.slug === included.slug)
    assert.ok(agent)
    const paused = getAgentSalesOffer(agent, false)
    assert.equal(paused.label, "Production-verified; checkout paused")
    assert.equal(paused.primaryLabel, "View plan availability")
    assert.match(paused.detail, /no new subscription payment can start/i)
    assert.doesNotMatch(paused.primaryLabel, /buy|choose|checkout/i)
    const live = getAgentSalesOffer(agent, true)
    assert.equal(live.label, "Available now")
    assert.equal(live.primaryLabel, "Choose an AMS plan")
    assert.equal(live.primaryHref, paused.primaryHref)
    assert.equal(live.price, paused.price)
    assert.equal(live.secondaryHref, paused.secondaryHref)
  }
})

test("the seven verified Live agents use matching accessible WebP artwork", () => {
  for (const included of SUBSCRIPTION_INCLUDED_AGENTS) {
    const agent = agents.find((candidate) => candidate.slug === included.slug)
    assert.ok(agent, `${included.slug} must remain in the agent catalog`)
    assert.equal(agent.status, "live")
    assert.equal(agent.image?.src, `/agent-assets/${included.slug}.webp`)
    assert.match(agent.image?.alt ?? "", new RegExp(agent.name.replace(" Agent", ""), "i"))
  }
})

test("the Agent Store prominently presents the seven-agent Live showcase", () => {
  const showcasePath = join(process.cwd(), "public/agent-assets/live-agent-showcase.webp")
  const agentStoreSource = readFileSync(join(process.cwd(), "app/agents/page.tsx"), "utf8")

  assert.equal(existsSync(showcasePath), true)
  assert.match(agentStoreSource, /live-agent-showcase\.webp/)
  assert.match(agentStoreSource, /Meet the Live AMS team\./)
})

test("Marketing Audit preserves the $49 offer route without implying checkout is open", () => {
  const audit = agents.find((agent) => agent.slug === "marketing-audit-agent")
  assert.ok(audit)

  const offer = getAgentSalesOffer(audit)
  assert.equal(offer.mode, "one-time")
  assert.equal(offer.label, "Checkout paused")
  assert.equal(offer.price, "$49 one-time")
  assert.equal(offer.primaryLabel, "Review the $49 audit offer")
  assert.equal(offer.primaryHref, "/quick-marketing-audit")
  assert.match(offer.detail, /checkout is paused and no payment is accepted/i)
  const available = getAgentSalesOffer(audit, false, true)
  assert.equal(available.label, "Public paid service")
  assert.equal(available.primaryLabel, "Buy the $49 audit")
  assert.equal(available.primaryHref, offer.primaryHref)
  assert.doesNotMatch(offer.primaryLabel, /buy|purchase|checkout/i)
})

test("unfinished agents never receive a fabricated standalone checkout", () => {
  for (const agent of agents) {
    if (SUBSCRIPTION_INCLUDED_AGENTS.some((included) => included.slug === agent.slug)) continue
    if (agent.slug === "marketing-audit-agent") continue

    const offer = getAgentSalesOffer(agent)
    assert.notEqual(offer.mode, "subscription")
    assert.notEqual(offer.mode, "one-time")
    assert.notEqual(offer.primaryHref, "/api/billing/checkout")
    assert.equal(offer.price.includes("$"), false, `${agent.slug} must not invent a sale price`)
  }
})


test("paused Quick Marketing Audit availability is stated consistently across public sales surfaces", () => {
  const agentStore = readFileSync(join(process.cwd(), "app/agents/page.tsx"), "utf8")
  const salesPage = readFileSync(join(process.cwd(), "app/agents/[slug]/page.tsx"), "utf8")
  const salesLayout = readFileSync(join(process.cwd(), "app/agents/[slug]/layout.tsx"), "utf8")
  const auditPage = readFileSync(join(process.cwd(), "app/quick-marketing-audit/page.tsx"), "utf8")

  assert.match(agentStore, /Quick Marketing Audit[^.]*checkout is currently paused unless the separate audit launch gates pass/i)
  assert.match(salesPage, /Review current availability/)
  assert.match(salesPage, /Purchase when available/)
  assert.match(salesPage, /mode === "one-time" && auditCheckoutLive/)
  assert.match(salesPage, /await isQuickAuditRuntimeLaunchEnabled\(\)/)
  assert.doesNotMatch(salesLayout, /verified AMS purchase path/)
  assert.match(auditPage, /Checkout is temporarily paused\./)
})


test("refund page does not claim a complete published billing policy exists", () => {
  const refundPage = readFileSync(join(process.cwd(), "app/refund/page.tsx"), "utf8")
  const termsPage = readFileSync(join(process.cwd(), "app/terms/page.tsx"), "utf8")

  assert.match(refundPage, /complete customer-facing refund policy is still being finalized/i)
  assert.match(refundPage, /\/terms#refunds/)
  assert.match(refundPage, /\/contact/)
  assert.doesNotMatch(refundPage, /governed by the published AMS billing policy/i)
  assert.match(termsPage, /id="refunds"/)
})


test("Agent Store lifecycle headings do not imply checkout is open", () => {
  const page = readFileSync(join(process.cwd(), "app/agents/page.tsx"), "utf8")
  assert.match(page, /Explore verified capabilities\. See the roadmap behind them\./)
  assert.match(page, /One catalog\. Clear availability\./)
  assert.doesNotMatch(page, /Buy the verified layer|ready for reactivation/)
  assert.match(page, /NEXT_PUBLIC_AMS_SUBSCRIPTION_CHECKOUT_ENABLED/)
})
