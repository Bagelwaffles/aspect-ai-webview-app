import { isSubscriptionCheckoutEnabled } from "@/lib/content-agent-launch"
import { isQuickAuditRuntimeLaunchEnabled } from "@/lib/server/quick-audit-runtime"
import Link from "next/link"

import { AmsPublicFooter } from "@/components/ams-public-footer"
import { AmsPublicHeader } from "@/components/ams-public-header"
import {
  AMS_AUDIT_MAILTO,
  AMS_CONTACT_MAILTO,
  AMS_FOUNDER_LOCATION,
  AMS_FOUNDER_NAME,
  AMS_PUBLIC_EMAIL,
  AMS_PUBLIC_EMAIL_HREF,
} from "@/lib/ams-public"
import { QUICK_MARKETING_AUDIT } from "@/lib/quick-marketing-audit"

import styles from "./marketing.module.css"

const benefits = [
  {
    title: "See what is blocking customers",
    copy: "We look at your offer, message, and path to inquiry so you know why attention is not turning into conversations.",
  },
  {
    title: "Get a simple plan",
    copy: "You receive specific fixes and a practical 7-day action plan, written for a busy owner rather than a marketing department.",
  },
  {
    title: "Keep the work human",
    copy: "AMS stays founder-led. You review the recommendations, keep your voice, and decide what to publish or change.",
  },
  {
    title: "Start small",
    copy: "Begin with the $49 audit. Monthly plans at $29, $79, and $149 are listed for later, when you want ongoing help.",
  },
]

const steps = [
  {
    number: "01",
    title: "Tell us about the business",
    copy: "Share your website or profile, who you serve, and where marketing feels stuck.",
  },
  {
    number: "02",
    title: "Get a focused review",
    copy: "The $49 audit identifies the problems, the fixes, stronger messaging, and a 7-day plan.",
  },
  {
    number: "03",
    title: "Put the next steps to work",
    copy: "Use the plan yourself, or get in touch if you want help carrying it out.",
  },
]

const faqs = (auditReady: boolean, plansReady: boolean) => [
  {
    q: "What does the $49 marketing audit include?",
    a: `${QUICK_MARKETING_AUDIT.deliverables.join(". ")}.`,
  },
  {
    q: "Who is this for?",
    a: "Small businesses that know their marketing is not bringing in enough customers and want a clear outside view before spending more.",
  },
  {
    q: "Can I pay on the website today?",
    a: auditReady || plansReady ? "Check the pricing page for current availability by offer." : "Online checkout is not open yet. Use the contact form or email to ask about the audit. No payment is taken on this site while checkout stays closed.",
  },
  {
    q: "What are the monthly plans?",
    a: plansReady ? "Compare Starter, Growth and Pro on the pricing page." : "Starter is $29/month, Growth is $79/month, and Pro is $149/month. Those plans are listed so you can compare them. New paid signup is not open yet.",
  },
  {
    q: "Where is AMS based?",
    a: `Aspect Marketing Solutions is founder-led by ${AMS_FOUNDER_NAME} in ${AMS_FOUNDER_LOCATION}.`,
  },
]

export const dynamic = "force-dynamic"

const featured = [
  { href: "/agents/content-agent", name: "Content", copy: "Draft posts and product descriptions from a short brief." },
  { href: "/agents/lead-magnet-agent", name: "Lead Magnet", copy: "Plan a free resource that attracts prospective customers." },
  { href: "/agents/nurture-agent", name: "Nurture", copy: "Turn early interest into a follow-up plan." },
]

export default async function HomePage() {
  const auditReady = await isQuickAuditRuntimeLaunchEnabled()
  const plansReady = isSubscriptionCheckoutEnabled()
  return (
    <div className={styles.site}>
      <AmsPublicHeader />
      <main id="main-content" tabIndex={-1}>
        <section className={`${styles.wrap} ${styles.hero}`} id="top">
          <div>
            <p className={styles.kicker}>Small-business marketing, made clear</p>
            <h1>
              Find out why marketing is not bringing in customers.
              <span>Then get a simple plan to fix it.</span>
            </h1>
            <p className={styles.lead}>
              Aspect Marketing Solutions helps small businesses figure out why their marketing is not bringing in customers, and gives them a simple plan to fix it.
            </p>
            <div className={styles.actions}>
              <Link className={styles.primary} href="/quick-marketing-audit">
                {auditReady ? "Book your $49 marketing audit" : "Review the $49 audit"}
              </Link>
              <Link className={styles.secondary} href="/contact">
                Get in touch
              </Link>
            </div>
          </div>
          <aside className={styles.heroCard} aria-label="Quick Marketing Audit summary">
            <p className={styles.kicker}>Start here</p>
            <h2>Quick Marketing Audit</h2>
            <p>A focused review of your current marketing, with practical next steps you can use this week.</p>
            <p className={styles.price}>$49</p>
            {!auditReady && <p>Checkout is paused. Questions are welcome.</p>}
            <ul>
              {QUICK_MARKETING_AUDIT.deliverables.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </aside>
        </section>

        <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="benefits-title">
          <p className={styles.kicker}>What you get</p>
          <h2 id="benefits-title">Clear answers, then a plan you can actually use.</h2>
          <p className={styles.sectionIntro}>
            AMS is built for owners who need fewer guesses and more useful next steps.
          </p>
          <div className={styles.grid4}>
            {benefits.map((item) => (
              <article className={styles.card} key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={`${styles.wrap} ${styles.section}`} id="how-it-works" aria-labelledby="how-title">
          <p className={styles.kicker}>How it works</p>
          <h2 id="how-title">Three steps from stuck marketing to a clear next move.</h2>
          <div className={styles.grid3}>
            {steps.map((step) => (
              <article className={styles.card} key={step.number}>
                <p className={styles.stepNum}>{step.number}</p>
                <h3>{step.title}</h3>
                <p>{step.copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={`${styles.wrap} ${styles.section}`} id="pricing" aria-labelledby="pricing-title">
          <p className={styles.kicker}>Pricing</p>
          <h2 id="pricing-title">Start with the audit. Compare monthly plans when you are ready.</h2>
          <p className={styles.sectionIntro}>
            {plansReady ? "Choose a plan based on your monthly workload." : "New monthly subscriptions are closed. Contact us about plan availability."}
            {!auditReady && " The $49 Quick Marketing Audit is inquiry-only. No payment is accepted."}
          </p>
          <div className={styles.plans}>
            <article className={styles.card}>
              <p className={styles.kicker}>Starter</p>
              <h3>$29<span>/month</span></h3>
              <p>A light monthly plan for trying AMS with 100 shared credits.</p>
              <Link className={styles.secondary} href="/contact">Get in touch</Link>
            </article>
            <article className={`${styles.card} ${styles.featured}`}>
              <p className={styles.kicker}>Growth</p>
              <h3>$79<span>/month</span></h3>
              <p>For an active small business that wants 500 shared credits each month.</p>
              <Link className={styles.secondary} href="/contact">Get in touch</Link>
            </article>
            <article className={styles.card}>
              <p className={styles.kicker}>Pro</p>
              <h3>$149<span>/month</span></h3>
              <p>For larger monthly workloads, with 1,500 shared credits.</p>
              <Link className={styles.secondary} href="/contact">Get in touch</Link>
            </article>
          </div>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/pricing">See full pricing</Link>
            <Link className={styles.secondary} href="/quick-marketing-audit">Review the $49 audit</Link>
          </div>
        </section>

        <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="tools-title">
          <p className={styles.kicker}>Agent Store</p>
          <h2 id="tools-title">Explore the tools behind the plans.</h2>
          <p>Monthly plans include seven production-verified AI agents from $29/month.</p>
          <div className={styles.grid3}>
            {featured.map((tool) => (
              <article key={tool.href} className={styles.card}>
                <h3>{tool.name}</h3>
                <p>{tool.copy}</p>
                <Link href={tool.href}>Explore {tool.name}</Link>
              </article>
            ))}
          </div>
          <div className={styles.actions}><Link className={styles.secondary} href="/agents">See all agents</Link></div>
        </section>

        <section className={`${styles.wrap} ${styles.section} ${styles.about}`} id="about" aria-labelledby="about-title">
          <div>
            <p className={styles.kicker}>About</p>
            <h2 id="about-title">Founder-led, from Kentucky.</h2>
          </div>
          <div className={styles.card}>
            <h3>{AMS_FOUNDER_NAME}, founder and CEO</h3>
            <p>
              AMS is a small, bootstrapped business based in {AMS_FOUNDER_LOCATION}. Kimberley works directly with owners who want practical marketing help without a big-agency process.
            </p>
            <p>
              Questions go to <a href={AMS_PUBLIC_EMAIL_HREF}>{AMS_PUBLIC_EMAIL}</a>.
            </p>
            <div className={styles.actions}>
              <Link className={styles.secondary} href="/about">Read more about AMS</Link>
            </div>
          </div>
        </section>

        <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="stories-title">
          <p className={styles.kicker}>Client stories</p>
          <h2 id="stories-title">Testimonials will appear here when they are real.</h2>
          <div className={styles.placeholder} hidden>
            Placeholder slots reserved for future client testimonials. No reviews are published yet.
          </div>
          <p className={styles.sectionIntro}>
            AMS does not publish invented reviews, logos, or results. This space stays empty until real client stories are ready.
          </p>
        </section>

        <section className={`${styles.wrap} ${styles.section} ${styles.faq}`} aria-labelledby="faq-title">
          <p className={styles.kicker}>FAQ</p>
          <h2 id="faq-title">Questions owners usually ask first.</h2>
          {faqs(auditReady, plansReady).map((item) => (
            <details key={item.q}>
              <summary>{item.q}</summary>
              <p>{item.a}</p>
            </details>
          ))}
        </section>

        <section className={`${styles.wrap} ${styles.final}`}>
          <p className={styles.kicker}>Next step</p>
          <h2>Have a question about the $49 audit?</h2>
          <p>
            Tell us what you want to improve. You can also email {AMS_PUBLIC_EMAIL} directly.
          </p>
          <div className={styles.actions}>
            <Link className={styles.primary} href="/contact?topic=audit">Ask about the audit</Link>
            <a className={styles.secondary} href={AMS_AUDIT_MAILTO}>Email us about the $49 audit</a>
            <a className={styles.secondary} href={AMS_CONTACT_MAILTO}>Email AMS</a>
          </div>
        </section>
      </main>
      <AmsPublicFooter />
    </div>
  )
}
