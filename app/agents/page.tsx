"use client"

import Link from "next/link"
import Image from "next/image"
import { AmsPublicHeader } from "@/components/ams-public-header"
import { AmsPublicFooter } from "@/components/ams-public-footer"
import { useMemo, useState } from "react"

import styles from "./agents.module.css"

import { agents, agentStatusCounts, statusMeta, type AgentStatus } from "./agentCatalog"
import { getAgentSalesOffer } from "./agentSales"
import { selectCatalogAgents } from "./catalog-view"

const categoryOptions = [
  "All",
  "Marketing",
  "Sales",
  "Automation",
  "Content",
  "Commerce",
  "Operations",
  "Research",
  "Creator",
  "Platform",
] as const

const statusOptions = ["All", "live", "beta", "setup-required", "planned", "blocked"] as const

type CategoryFilter = (typeof categoryOptions)[number]
type StatusFilter = (typeof statusOptions)[number]

const subscriptionCheckoutLive =
  process.env.NEXT_PUBLIC_AMS_SUBSCRIPTION_CHECKOUT_ENABLED?.trim().toLowerCase() === "true"

const operatingSteps = [
  ["01", "Choose the business job", "Start with the outcome you need: content, lead generation support, email sequences, SEO, product packaging, analytics, or another scoped workflow."],
  ["02", "Check availability before buying", subscriptionCheckoutLive ? "Live agents are included in the existing AMS subscription offer when subscription checkout is available. The $49 Quick Marketing Audit is a separate one-time offer; review its runtime-gated offer page for current checkout availability. Beta and roadmap agents are clearly labeled and are not sold as finished products." : "Seven agents remain production-verified Live, but new subscription checkout is paused. The $49 Quick Marketing Audit is a separate one-time offer, but review its runtime-gated offer page for current checkout availability. Beta and roadmap agents are clearly labeled and are not sold as finished products."],
  ["03", "Keep humans in control", "Sensitive actions, publishing, credentials, payments, and privileged system changes stay behind explicit authorization and verification boundaries."],
  ["04", "Expand as agents graduate", "AMS can add newly verified agents to the commercial catalog only after their production path, controls, and customer experience are proven."],
]

export default function AgentsPage() {
  const [category, setCategory] = useState<CategoryFilter>("All")
  const [status, setStatus] = useState<StatusFilter>("All")
  const [showRoadmap, setShowRoadmap] = useState(false)

  const filteredAgents = useMemo(
    () => selectCatalogAgents(category, status, showRoadmap),
    [category, status, showRoadmap],
  )

  const counts = agentStatusCounts

  return (
    <div className={`${styles.network} ams-public-page`}>
      <AmsPublicHeader />
      <main id="main-content" tabIndex={-1}>
      

      <section className={styles.hero}>
        <p className={styles.kicker}><span className={styles.kickerDot} />Aspect Agent Store // verified capability, honest availability</p>
        <div className={styles.heroGrid}>
          <h1>Shop the agent network.<span>Put AI to work.</span></h1>
          <div className={styles.heroCopy}>
            <p>
              {subscriptionCheckoutLive ? (
                <>Browse the complete AMS catalog, open a dedicated sales page for every agent, and buy the capabilities that are actually available today. Seven verified Live agents are included in AMS subscriptions starting at $29/month. The Quick Marketing Audit is a separate $49 one-time offer; review its runtime-gated offer page for current checkout availability. Everything else stays visible as Beta, Setup Required, Planned, or Blocked so you can see what is coming without being sold vaporware.</>
              ) : (
                <>Browse the complete AMS catalog and review the capabilities already proven in production. Seven agents remain verified Live, but new subscription checkout is paused. The Quick Marketing Audit is a separate $49 one-time offer, but checkout is currently paused unless the separate audit launch gates pass. Everything else stays visible as Beta, Setup Required, Planned, or Blocked.</>
              )}
            </p>
            <div className={styles.heroActions}>
              <a className={styles.primary} href="#catalog">Browse all agents <span>↓</span></a>
              <Link className={styles.secondary} href="/pricing#plans">{subscriptionCheckoutLive ? "Get 7 Live agents from $29/mo" : "View verified agent pricing"} <span>↗</span></Link>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.signal} aria-label="Current lifecycle counts">
        <div className={styles.signalItem} data-status="live"><span className={styles.signalLabel}>{subscriptionCheckoutLive ? "Live // buy now" : "Live // checkout paused"}</span><strong className={styles.signalValue}>{counts.live}</strong></div>
        <div className={styles.signalItem} data-status="beta"><span className={styles.signalLabel}>Beta // controlled</span><strong className={styles.signalValue}>{counts.beta}</strong></div>
        <div className={styles.signalItem} data-status="development"><span className={styles.signalLabel}>Setup required</span><strong className={styles.signalValue}>{counts["setup-required"]}</strong></div>
        <div className={styles.signalItem} data-status="soon"><span className={styles.signalLabel}>Planned</span><strong className={styles.signalValue}>{counts.planned}</strong></div>
        <div className={styles.signalItem} data-status="blocked"><span className={styles.signalLabel}>Blocked</span><strong className={styles.signalValue}>{counts.blocked}</strong></div>
      </section>

      <section className={`${styles.section} ${styles.showcaseSection}`} aria-labelledby="live-agent-showcase-title">
        <div className={styles.showcaseCopy}>
          <div>
            <p className={styles.kicker}>{subscriptionCheckoutLive ? "Seven agents // available now" : "Seven agents // production verified"}</p>
            <h2 id="live-agent-showcase-title">Meet the Live AMS team.</h2>
          </div>
          <div>
            <p>
              {subscriptionCheckoutLive ? "Content, lead magnets, email campaigns, nurture, outreach, SEO, and product creation are already included in AMS subscriptions. Explore every Live agent below or compare plans to put the full team to work." : "Content, lead magnets, email campaigns, nurture, outreach, SEO, and product creation have production-verified paths. Subscription checkout is temporarily paused; explore the agents now and keep pricing visible for reactivation."}
            </p>
            <div className={styles.heroActions}>
              <a className={styles.primary} href="#catalog">Explore the catalog <span>↓</span></a>
              <Link className={styles.secondary} href="/pricing#plans">{subscriptionCheckoutLive ? "Get 7 Live agents" : "View pricing + pause status"} <span>↗</span></Link>
            </div>
          </div>
        </div>
        <div className={styles.showcaseArtwork}>
          <Image
            src="/agent-assets/live-agent-showcase.webp"
            alt="The seven Live AMS agents: Content, Lead Magnet, Email Campaign, Nurture, Outreach, SEO, and Product Creator"
            fill
            sizes="(max-width: 720px) calc(100vw - 40px), (max-width: 1220px) calc(100vw - 80px), 1180px"
          />
        </div>
      </section>

      <section className={`${styles.section} ${styles.catalogSection}`} id="catalog">
        <div className={styles.filters}>
          <div className={styles.filterGroup}>
            <p>Shop by business function</p>
            <div className={styles.filterRow}>
              {categoryOptions.map((option) => (
                <button
                  className={`${styles.filter} ${category === option ? styles.filterActive : ""}`}
                  key={option}
                  type="button"
                  aria-pressed={category === option}
                  onClick={() => setCategory(option)}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.filterGroup}>
            <p>Filter by availability</p>
            <div className={styles.filterRow}>
              {statusOptions.map((option) => (
                <button
                  className={`${styles.filter} ${status === option ? styles.filterActive : ""}`}
                  key={option}
                  type="button"
                  aria-pressed={status === option}
                  onClick={() => setStatus(option)}
                >
                  {option === "All" ? "All statuses" : statusMeta[option].label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.catalogScope}>
          <p>
            {status !== "All" ? `Filtered to ${statusMeta[status].label} capabilities.` : showRoadmap
              ? "Full roadmap view: Live, Beta, Setup Required, Planned, and Blocked capabilities."
              : "Showing production-verified Live agents first. The full roadmap remains available whenever you want it."}
          </p>
          <button
            className={`${styles.filter} ${showRoadmap ? styles.filterActive : ""}`}
            type="button"
            aria-expanded={showRoadmap}
            onClick={() => { setShowRoadmap((current) => !current); setStatus("All"); setCategory("All") }}
          >
            {showRoadmap ? "Show Live agents only" : `Show full ${agents.length}-agent roadmap`}
          </button>
        </div>

        <div className={styles.catalogHeading} aria-live="polite" aria-atomic="true">
          <div>
            <p className={styles.kicker}>{status !== "All" ? statusMeta[status].label : showRoadmap ? "Full catalog" : "Available now"}</p>
            <h2>{filteredAgents.length} {status !== "All" ? `${statusMeta[status].label} agents in view.` : showRoadmap ? "agents in view." : "Live agents in view."}</h2>
          </div>
          <p>
            Subscription cards reflect the public sales gate; the audit card links to the runtime-verified offer page. “Available now” routes to an existing purchase path. Beta and roadmap agents stay visible for comparison,
            but AMS does not attach a fake price or checkout button to unfinished functionality.
          </p>
        </div>

        {filteredAgents.length ? (
          <div className={styles.catalog}>
            {filteredAgents.map((agent, index) => {
              const meta = statusMeta[agent.status]
              const offer = getAgentSalesOffer(agent, subscriptionCheckoutLive)
              return (
                <article className={styles.card} data-status={meta.visual} key={agent.name}>
                  <div className={styles.cardTop}>
                    <span className={styles.cardIndex}>{String(index + 1).padStart(2, "0")}</span>
                    <div className={styles.badges}>
                      {agent.internal ? <span className={styles.internal}>Internal surface</span> : null}
                      <span className={styles.badge} data-status={meta.visual}>{meta.label}</span>
                    </div>
                  </div>

                  {agent.image ? (
                    <div className={styles.cardArtwork}>
                      <Image
                        src={agent.image.src}
                        alt={agent.image.alt}
                        fill
                        sizes="(max-width: 720px) calc(100vw - 86px), (max-width: 1050px) 42vw, 340px"
                      />
                    </div>
                  ) : (
                    <div className={styles.glyph} aria-hidden="true"><i /><i /><i /></div>
                  )}
                  <p className={styles.category}>{agent.category}</p>
                  <h3>{agent.name}</h3>
                  <p className={styles.description}>{agent.description}</p>

                  <div className="rounded-lg border border-white/10 bg-black/20 p-4">
                    <div className="text-xs font-semibold uppercase tracking-[0.16em] text-white/50">{offer.label}</div>
                    <div className="mt-1 text-xl font-bold text-white">{offer.price}</div>
                    <p className="mt-2 text-sm leading-6 text-white/60">{offer.detail}</p>
                  </div>

                  <div className={styles.capabilities} aria-label={`${agent.name} capabilities`}>
                    {agent.capabilities.map((capability) => <span className={styles.capability} key={capability}>{capability}</span>)}
                  </div>

                  <div className="grid gap-2">
                    <Link className={styles.cardLink} href={`/agents/${agent.slug}`}>
                      <span>View agent details</span>
                      <span>↗</span>
                    </Link>
                    <Link className={styles.cardLink} href={offer.primaryHref}>
                      <span>{offer.primaryLabel}</span>
                      <span>↗</span>
                    </Link>
                  </div>

                  <div className={styles.cardFooter}>
                    <div className={styles.statusNote}><span className={styles.statusDot} /><span>{agent.statusReason}</span></div>
                  </div>
                </article>
              )
            })}
          </div>
        ) : (
          <div className={styles.empty}>No agents match those filters yet. Change the category or availability filter to reopen the catalog.</div>
        )}
      </section>

      <section className={styles.section} id="lifecycle">
        <div className={styles.sectionHead}>
          <div>
            <p className={styles.kicker}>Availability means something here</p>
            <h2>Explore verified capabilities. See the roadmap behind them.</h2>
          </div>
          <p>
            The full catalog is intentionally larger than the paid catalog. AMS only promotes an agent toward Live after its real execution path,
            authentication, persistence, failure handling, operator controls, and customer experience are verified. That keeps the sales catalog aggressive without becoming misleading.
          </p>
        </div>

        <div className={styles.lifecycle}>
          {(Object.keys(statusMeta) as AgentStatus[]).map((key, index) => {
            const meta = statusMeta[key]
            return (
              <article className={styles.lifeCard} data-status={meta.visual} key={key}>
                <div className={styles.lifeTop}>
                  <span className={styles.lifeIndex}>0{index + 1}</span>
                  <span className={styles.lifePill}>{meta.label}</span>
                </div>
                <h3>{meta.label}</h3>
                <p>{meta.description}</p>
              </article>
            )
          })}
        </div>
      </section>

      <section className={`${styles.section} ${styles.explain}`}>
        <div className={styles.explainLeft}>
          <p className={styles.kicker}>How buying AMS works</p>
          <h2>One catalog. Clear availability.</h2>
          <p>
            Customers should be able to discover an agent, understand what it does, review its verified status, and know immediately whether it can be purchased today.
            AMS keeps commercial access separate from roadmap visibility so the store can grow without making claims the product cannot support.
          </p>
        </div>
        <div className={styles.steps}>
          {operatingSteps.map(([number, title, copy]) => (
            <article className={styles.step} key={number}>
              <span>{number}</span><h3>{title}</h3><p>{copy}</p>
            </article>
          ))}
        </div>
      </section>

      <section className={styles.cta}>
        <div className={styles.ctaInner}>
          <div>
            <h2>{subscriptionCheckoutLive ? "Ready to put the Live agents to work?" : "Seven Live agents are production-verified. Review current availability."}</h2>
            <p>
              {subscriptionCheckoutLive ? "Start with the shared-credit AMS subscription and get access to the seven production-verified Live agents. The catalog will expand as additional agents earn their production status." : "New subscription checkout is closed for now. Review the verified catalog and current pricing without starting a charge."}
            </p>
          </div>
          <Link className={styles.ctaButton} href="/pricing#plans">{subscriptionCheckoutLive ? "Choose a plan" : "View pricing"} <span>↗</span></Link>
        </div>
      </section>

      
          </main>
      <AmsPublicFooter />
</div>
  )
}
