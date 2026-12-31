import Image from "next/image"
import Link from "next/link"

import { AmsPublicFooter } from "@/components/ams-public-footer"
import { AmsPublicHeader } from "@/components/ams-public-header"
import { SUBSCRIPTION_INCLUDED_AGENTS } from "@/lib/subscription-agent-catalog"

import { getAgent } from "./agentCatalog"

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
  const liveAgents = SUBSCRIPTION_INCLUDED_AGENTS.map((item) => getAgent(item.slug)).filter(Boolean)

  return (
    <>
      <AmsPublicHeader />
      <main id="main-content" className="ams-public-page min-h-screen px-5 py-12 sm:px-8 lg:py-20">
        <div className="mx-auto max-w-6xl space-y-12">
          <header className="max-w-3xl space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Included tools</p>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Meet the Live AMS team.</h1>
            <p className="text-lg leading-8 text-muted-foreground">
              Monthly plans include seven live marketing tools for content, leads, email, follow-up, outreach, search, and offers. Start with the $49 audit if you first need a clear picture of what to fix.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground" href="/quick-marketing-audit">
                Book your $49 marketing audit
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

          <section className="grid gap-5 md:grid-cols-2" id="catalog">
            {liveAgents.map((agent) =>
              agent ? (
                <article className="rounded-3xl border border-border/70 bg-card p-6" key={agent.slug}>
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Live</p>
                  <h2 className="mt-2 text-2xl font-bold">{agent.name}</h2>
                  <p className="mt-3 leading-7 text-muted-foreground">{liveCopy[agent.slug] ?? agent.capabilities.join(", ")}</p>
                  <Link className="mt-5 inline-flex font-semibold underline underline-offset-4" href={`/agents/${agent.slug}`}>
                    View details
                  </Link>
                </article>
              ) : null,
            )}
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
