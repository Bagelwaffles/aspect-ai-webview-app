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
    const offer = getAgentSalesOffer(agent, true, true)
    assert.ok(offer.primaryHref, `${agent.slug} needs a primary sales route`)
    assert.ok(offer.primaryLabel, `${agent.slug} needs a primary sales label`)
    assert.equal(offer.videoEmbedUrl, AMS_AGENT_SALES_VIDEO_EMBED_URL)
    assert.ok(offer.videoTitle, `${agent.slug} needs accessible video title text`)
    assert.equal(offer.videoEmbedUrl, null, `${agent.slug} must not show the broken shared embed`)
  }
})

test("missing video shows a tasteful fallback instead of an unverified iframe", () => {
  const salesPageSource = readFileSync(join(process.cwd(), "app/agents/[slug]/page.tsx"), "utf8")
  assert.match(salesPageSource, /offer\.videoEmbedUrl\s*\?/)
  assert.match(salesPageSource, /What this tool helps you do/)
  assert.doesNotMatch(salesPageSource, /Video preview currently unavailable/)
  assert.doesNotMatch(salesPageSource, /watch the sales video/)
})

test("the seven verified shared-credit agents sell only through existing subscription plans", () => {
  for (const included of SUBSCRIPTION_INCLUDED_AGENTS) {
    const agent = agents.find((candidate) => candidate.slug === included.slug)
    assert.ok(agent, `${included.slug} must remain in the agent catalog`)

    const offer = getAgentSalesOffer(agent, true, true)
    assert.equal(offer.mode, "subscription")
    assert.equal(offer.price, "From $29/month")
    assert.equal(offer.primaryHref, "/pricing#plans")
    assert.equal(offer.secondaryHref, included.href)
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

test("Marketing Audit preserves the existing $49 one-time purchase route", () => {
  const audit = agents.find((agent) => agent.slug === "marketing-audit-agent")
  assert.ok(audit)

  const offer = getAgentSalesOffer(audit, true, true)
  assert.equal(offer.mode, "one-time")
  assert.equal(offer.price, "$49 one-time")
  assert.equal(offer.primaryHref, "/quick-marketing-audit")
})

test("new paid offers stay closed by default and send visitors to contact until checkout gates open", () => {
  const subscriptionAgent = agents.find((agent) => agent.slug === "content-agent")
  const auditAgent = agents.find((agent) => agent.slug === "marketing-audit-agent")
  assert.ok(subscriptionAgent)
  assert.ok(auditAgent)

  const subscription = getAgentSalesOffer(subscriptionAgent)
  assert.equal(subscription.label, "Included in AMS plans")
  assert.equal(subscription.primaryLabel, "Get in touch")
  assert.equal(subscription.primaryHref, "/contact")

  const audit = getAgentSalesOffer(auditAgent)
  assert.equal(audit.label, "Inquiries welcome")
  assert.equal(audit.primaryLabel, "Ask about the $49 audit")
  assert.equal(audit.primaryHref, "/contact?topic=audit")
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
  assert.match(page, /New subscription checkout is paused/)
  assert.match(page, /One catalog\. Clear availability\./)
  assert.doesNotMatch(page, /Buy the verified layer|ready for reactivation/)
  assert.match(page, /NEXT_PUBLIC_AMS_SUBSCRIPTION_CHECKOUT_ENABLED/)
})

test("all seven agents keep their access links while new subscriptions are paused", () => {
  for (const item of SUBSCRIPTION_INCLUDED_AGENTS) {
    const agent = agents.find(candidate => candidate.slug === item.slug)
    assert.ok(agent)
    const paused = getAgentSalesOffer(agent, false, true)
    assert.equal(paused.primaryHref, "/contact")
    assert.equal(paused.secondaryHref, item.href)
    assert.equal(paused.price, getAgentSalesOffer(agent, true).price)
    assert.match(paused.detail, /no new subscription payment can start/i)
    assert.doesNotMatch(paused.primaryLabel, /buy|choose|checkout/i)
  }
  const audit = agents.find(agent => agent.slug === "marketing-audit-agent")
  assert.ok(audit)
  assert.match(getAgentSalesOffer(audit, true, false).detail, /checkout is paused and no payment is accepted/i)
  assert.equal(getAgentSalesOffer(audit, false, true).primaryHref, "/quick-marketing-audit")
})
