"use client"

import Image from "next/image"
import Link from "next/link"

import { AmsPublicFooter } from "@/components/ams-public-footer"
import { AmsPublicHeader } from "@/components/ams-public-header"
import { useState } from "react"

import { getAgentSalesOffer } from "./agentSales"
import { agents, agentStatusCounts, statusMeta, type AgentStatus } from "./agentCatalog"
import { selectCatalogAgents } from "./catalog-view"

const liveCopy: Record<string, string> = {
  "content-agent": "Turn a short brief into marketing copy, product descriptions, emails, and social posts you can review.",
  "lead-magnet-agent": "Shape a useful free resource that gives the right people a reason to raise their hand.",
  "email-campaign-agent": "Draft a short email sequence for a campaign, ready for you to review before anything is sent.",
  "nurture-agent": "Plan follow-up messages that keep interested people moving without sounding automated.",
  "outreach-agent": "Write one clear prospect or follow-up message from the context you provide.",
  "seo-agent": "Get a practical page plan: search intent, titles, structure, and internal links.",
  "product-creator-agent": "Turn a product idea into a structured offer draft you can review before launch.",
}

export default function AgentsPage() {
  const [category, setCategory] = useState("All")
  const [status, setStatus] = useState<AgentStatus | "All">("All")
  const [showRoadmap, setShowRoadmap] = useState(false)
  const results = selectCatalogAgents(category, status, showRoadmap)
  const plansOpen = process.env.NEXT_PUBLIC_AMS_SUBSCRIPTION_CHECKOUT_ENABLED?.trim().toLowerCase() === "true"
  const categories = Array.from(new Set(agents.map((agent) => agent.category)))
  const reset = () => {
    setCategory("All")
    setStatus("All")
    setShowRoadmap(false)
  }

  return (
    <>
      <AmsPublicHeader />
      <main id="main-content" tabIndex={-1} className="ams-public-page min-h-screen px-5 py-12 sm:px-8 lg:py-20">
        <div className="mx-auto max-w-6xl space-y-12">
          <header className="max-w-3xl space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Included tools</p>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Meet the Live AMS team.</h1>
            <p className="text-lg leading-8 text-muted-foreground">
              Monthly plans include seven live marketing tools for content, leads, email, follow-up, outreach, search, and offers. Start with the $49 audit if you first need a clear picture of what to fix.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground" href="/quick-marketing-audit">
                Review the $49 marketing audit
              </Link>
              <Link className="inline-flex min-h-11 items-center rounded-full border px-5 font-semibold" href="/pricing">
                Compare plans
              </Link>
            </div>
          </header>

          <div className="relative aspect-[16/7] overflow-hidden rounded-3xl border border-border/70">
            <Image
              src="/agent-assets/live-agent-showcase.webp"
              alt="The seven Live AMS agents: Content, Lead Magnet, Email Campaign, Nurture, Outreach, SEO, and Product Creator"
              fill
              sizes="(max-width: 720px) calc(100vw - 40px), (max-width: 1220px) calc(100vw - 80px), 1180px"
              className="object-cover"
            />
          </div>

          <section className="space-y-5" id="catalog" aria-labelledby="catalog-title">
            <h2 className="text-3xl font-bold" id="catalog-title">One catalog. Clear availability.</h2>
            <p>{plansOpen ? "Explore monthly plans for Live tools." : "New subscription checkout is paused. Existing subscribers retain access."} Check the separate audit page for current availability.</p>
            <div className="flex flex-wrap items-end gap-4">
              <label className="grid gap-2">Filter by category
                <select className="min-h-11 rounded-lg border bg-background px-3" value={category} onChange={event => setCategory(event.target.value)}>
                  {["All", ...categories].map(item => <option key={item}>{item}</option>)}
                </select>
              </label>
              <label className="grid gap-2">Filter by availability
                <select className="min-h-11 rounded-lg border bg-background px-3" value={status} onChange={event => setStatus(event.target.value as AgentStatus | "All")}>
                  <option value="All">{showRoadmap ? "All statuses" : "Live by default"}</option>
                  {Object.entries(statusMeta).map(([key, meta]) => <option key={key} value={key}>{meta.label} ({agentStatusCounts[key as AgentStatus]})</option>)}
                </select>
              </label>
              <button type="button" className="min-h-11 rounded-full border px-4" aria-pressed={showRoadmap} onClick={() => {
                setShowRoadmap(!showRoadmap)
                setStatus("All")
                setCategory("All")
              }}>
                {showRoadmap ? "Show Live only" : `Show full ${agents.length}-agent roadmap`}
              </button>
              <button type="button" className="min-h-11 px-2 underline" onClick={reset}>Reset filters</button>
            </div>
            <p role="status">{results.length ? `${results.length} of ${agents.length} tools` : "No matching tools. Reset filters to see Live agents."}</p>
            <div className="grid gap-5 md:grid-cols-2">
              {results.map(agent => {
                const offer = getAgentSalesOffer(agent, plansOpen)
                return (
                  <article className="rounded-3xl border border-border/70 bg-card p-6" key={agent.slug}>
                    {agent.internal && <p>Internal only</p>}
                    {agent.image && <Image src={agent.image.src} alt={agent.image.alt} width={96} height={96} className="mb-4 rounded-xl" />}
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary">{statusMeta[agent.status].label} · {agent.category}</p>
                    <h3 className="mt-2 text-2xl font-bold">{agent.name}</h3>
                    <p className="mt-3 leading-7 text-muted-foreground">{liveCopy[agent.slug] ?? agent.description}</p>
                    <p className="mt-3 font-semibold">{offer.price}</p>
                    <details className="mt-2">
                      <summary className="min-h-11 cursor-pointer py-3">Capabilities and availability</summary>
                      <ul className="list-disc space-y-1 pl-5">
                        {agent.capabilities.map(item => <li key={item}>{item}</li>)}
                      </ul>
                      <p className="mt-3">{agent.statusReason}</p>
                      <p className="mt-3">{offer.mode === "one-time" ? "Check the audit page for current availability." : offer.detail}</p>
                    </details>
                    {offer.mode !== "roadmap" && (
                      <Link className="mr-5 inline-flex min-h-11 items-center underline" href={offer.mode === "one-time" ? "/quick-marketing-audit" : offer.primaryHref}>
                        {offer.mode === "one-time" ? "Check audit availability" : offer.primaryLabel}
                      </Link>
                    )}
                    <Link className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4" href={`/agents/${agent.slug}`}>
                      View details<span className="sr-only"> for {agent.name}</span>
                    </Link>
                  </article>
                )
              })}
            </div>
          </section>

          <p className="text-sm leading-6 text-muted-foreground">
            Future tools and creator experiments live on the{" "}
            <Link className="underline underline-offset-4" href="/roadmap">
              roadmap
            </Link>
            . They are not part of the current public offer.
          </p>
        </div>
      </main>
      <AmsPublicFooter />
    </>
  )
}
