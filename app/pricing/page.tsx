import { CREDIT_TOPUP_PACKS } from "@/lib/credit-topups"
import { AmsPublicFooter } from "@/components/ams-public-footer"
import { AmsPublicHeader } from "@/components/ams-public-header"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { BillingActionButton } from "@/components/billing-actions"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { isSubscriptionCheckoutEnabled } from "@/lib/content-agent-launch"
import { isQuickAuditRuntimeLaunchEnabled } from "@/lib/server/quick-audit-runtime"
import { QUICK_MARKETING_AUDIT } from "@/lib/quick-marketing-audit"
import { monthlyCreditsForPlan } from "@/lib/server/entitlements"
import {
  SUBSCRIPTION_INCLUDED_AGENT_COUNT,
  SUBSCRIPTION_INCLUDED_AGENT_NAMES,
} from "@/lib/subscription-agent-catalog"
import { AMS_PUBLIC_EMAIL, AMS_PUBLIC_EMAIL_HREF } from "@/lib/ams-public"

const LIVE_AGENT_PRICING = [
  {
    name: "Content Agent",
    price: "$12",
    href: "/content-agent",
    description: "Create practical marketing copy, product descriptions, email drafts, and social content.",
  },
  {
    name: "Lead Magnet Agent",
    price: "$15",
    href: "/lead-magnet-agent",
    description: "Turn a defined audience problem into a useful lead magnet and conversion asset.",
  },
  {
    name: "Outreach Agent",
    price: "$15",
    href: "/outreach-agent",
    description: "Create one human-reviewed prospect or follow-up message from customer-supplied context.",
  },
  {
    name: "SEO Agent",
    price: "$15",
    href: "/seo-agent",
    description: "Build a practical on-page SEO brief with search intent, metadata, structure, and linking direction.",
  },
  {
    name: "Email Campaign Agent",
    price: "$15",
    href: "/email-campaign-agent",
    description: "Build a human-reviewed 3, 5, or 7-email campaign sequence from your supplied inputs.",
  },
  {
    name: "Nurture Agent",
    price: "$15",
    href: "/nurture-agent",
    description: "Build structured human-reviewed nurture sequences for leads and customers.",
  },
  {
    name: "Product Creator Agent",
    price: "$15",
    href: "/product-creator-agent",
    description: "Turn a product concept into a structured, human-reviewed offer package and launch draft.",
  },
] as const

const REQUEST_OFFERS = [
  {
    id: "social-content-pack",
    name: "Social Content Pack",
    summary: "Content planning and draft support for a defined campaign.",
  },
  {
    id: "website-profile-review",
    name: "Website / Google Profile Review",
    summary: "A focused review of your website and public business profile.",
  },
  {
    id: "business-cleanup-plan",
    name: "Business Cleanup Plan",
    summary: "A practical cleanup plan for offers, homepage messaging, and priorities.",
  },
]

const SAAS_PLANS = [
  {
    slug: "starter" as const,
    name: "Starter",
    price: "$29",
    credits: monthlyCreditsForPlan("starter"),
    fit: "Best for trying AMS or running a light monthly workload.",
  },
  {
    slug: "growth" as const,
    name: "Growth",
    price: "$79",
    credits: monthlyCreditsForPlan("growth"),
    fit: "Best for an active small business using several tools each week.",
  },
  {
    slug: "pro" as const,
    name: "Pro",
    price: "$149",
    credits: monthlyCreditsForPlan("pro"),
    fit: "Best for larger workloads and frequent use across the month.",
  },
]

export const dynamic = "force-dynamic"

export default async function PricingPage() {
  const subscriptionCheckoutLive = isSubscriptionCheckoutEnabled()
  const auditCheckoutReady = await isQuickAuditRuntimeLaunchEnabled()

  const topupCheckoutLive = process.env.NEXT_PUBLIC_AMS_CREDIT_TOPUP_CHECKOUT_ENABLED?.trim().toLowerCase() === "true"

  return (
    <>
      <AmsPublicHeader />
      <main id="main-content" tabIndex={-1} className="ams-public-page min-h-screen bg-background px-4 py-8 sm:px-6 lg:py-12">
        <div className="mx-auto max-w-6xl space-y-12">
          <header className="space-y-5">
            <div className="max-w-3xl space-y-4">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Pricing</p>
              <h1 className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                Start with a $49 audit, or compare monthly plans.
              </h1>
              <p className="text-lg leading-8 text-muted-foreground">
                The published offers are a one-time $49 marketing audit and monthly plans at $29, $79, and $149.{" "}
                {!subscriptionCheckoutLive && "Online checkout is not open yet for new subscriptions. "}Existing customers can still manage billing.
              </p>
              <p>
                <Link className="underline" href="/quick-marketing-audit">{auditCheckoutReady ? "Get the $49 Audit" : "Check audit availability"}</Link>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="text-muted-foreground">Already a customer?</span>
              <Button asChild variant="ghost" size="sm">
                <Link href="/billing">Open account billing</Link>
              </Button>
            </div>
          </header>

          <section className="space-y-6" id="plans">
            <div className="space-y-3">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Monthly plans</p>
              <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Same included tools. Choose your monthly credit pool.</h2>
              <p className="max-w-3xl leading-7 text-muted-foreground">
                Every plan includes {SUBSCRIPTION_INCLUDED_AGENT_NAMES}. One completed generation uses one shared credit.
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-3">
              {SAAS_PLANS.map((plan) => (
                <Card key={plan.slug} className={plan.slug === "growth" ? "border-primary shadow-lg" : undefined}>
                  <CardHeader>
                    <CardTitle className="text-2xl">{plan.name}</CardTitle>
                    <CardDescription>{plan.fit}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-5">
                    <div>
                      <div className="text-4xl font-black">
                        {plan.price}
                        <span className="text-base font-normal text-muted-foreground">/month</span>
                      </div>
                      <p className="mt-2 text-sm font-medium">{plan.credits.toLocaleString()} shared credits / month</p>
                    </div>
                    <ul className="space-y-2 text-sm text-muted-foreground">
                      <li>All {SUBSCRIPTION_INCLUDED_AGENT_COUNT} live marketing tools</li>
                      <li>One shared credit per completed generation</li>
                      <li>You review the work before it is used</li>
                    </ul>
                    {subscriptionCheckoutLive ? (
                      <BillingActionButton label={`Choose ${plan.name}`} endpoint="/api/billing/checkout" plan={plan.slug} />
                    ) : (
                      <Button asChild className="w-full">
                        <Link href="/contact">Get in touch</Link>
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>

          <section className="space-y-5">
            <div className="space-y-2">
              <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">One-time option</p>
              <h2 className="text-3xl font-black tracking-tight sm:text-4xl">Not ready for a monthly plan? Start with the $49 audit.</h2>
            </div>
            <Card className="border-primary/40 bg-primary/5">
              <CardContent className="grid gap-6 p-6 lg:grid-cols-[1fr_auto] lg:items-center">
                <div className="space-y-3">
                  <div className="text-3xl font-black">{QUICK_MARKETING_AUDIT.priceLabel}</div>
                  <p className="max-w-3xl leading-7 text-muted-foreground">
                    {auditCheckoutReady
                      ? <>Delivery target of {QUICK_MARKETING_AUDIT.deliveryWindow}. You receive </>
                      : "The planned audit includes "}
                    {QUICK_MARKETING_AUDIT.deliverables.join(", ")}.
                    {auditCheckoutReady ? " Checkout is available." : " Checkout is currently paused while fulfillment is re-verified. No payment is accepted until verification is complete."}
                  </p>
                  {!auditCheckoutReady && (
                    <Link className="inline-flex min-h-11 items-center underline" href="/contact?topic=audit">
                      Ask about the $49 audit
                    </Link>
                  )}
                </div>
                <Button asChild size="lg">
                  <Link href={QUICK_MARKETING_AUDIT.landingPath}>
                    {auditCheckoutReady ? "Buy the $49 Audit" : "Check audit availability"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </section>

        <section className="space-y-5">
          <div className="space-y-2">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Need something different?</p>
            <h2 className="text-3xl font-black tracking-tight">Request a scoped service.</h2>
            <p className="max-w-2xl text-muted-foreground">
              These requests do not charge you or start work automatically. They let AMS review the scope first.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            {REQUEST_OFFERS.map((offer) => (
              <Card key={offer.id}>
                <CardHeader>
                  <CardTitle className="text-lg">{offer.name}</CardTitle>
                  <CardDescription>{offer.summary}</CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild variant="outline" className="w-full">
                    <Link href={`/ethical-agent-farm/request?offer=${offer.id}`}>Request this service</Link>
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
          <Button asChild variant="ghost">
            <Link href="/ethical-agent-farm/request?offer=monthly-marketing-support">Request ongoing monthly support</Link>
          </Button>
        </section>

        <section className="space-y-4 border-t border-border/70 pt-8">
          <details className="rounded-xl border bg-card p-5">
            <summary className="cursor-pointer font-semibold">Reference: standalone agent rates and credit top-ups</summary>
            <div className="mt-5 space-y-6 text-sm text-muted-foreground">
              <div className="space-y-3">
                <p>
                  Selected Live agents have approved standalone reference rates, but standalone checkout is not currently available. Subscription access uses shared credits.
                </p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
                  {LIVE_AGENT_PRICING.map((agent) => (
                    <div key={agent.name} className="rounded-lg border p-4">
                      <div className="font-semibold text-foreground">{agent.name}</div>
                      <div className="mt-1 text-xl font-bold text-foreground">{agent.price}</div>
                      <div>/ completed run</div>
                      <Link className="mt-3 inline-block text-primary hover:underline" href={agent.href}>View agent</Link>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <p className="font-semibold text-foreground">Subscriber credit top-ups</p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {CREDIT_TOPUP_PACKS.map((pack) => (
                    <div key={pack.slug} className="rounded-lg border p-4">
                      <div>{pack.name}</div>
                      <div className="mt-1 text-xl font-bold text-foreground">{pack.priceLabel}</div>
                      <div>One-time purchase · subscribers only</div>
                    </div>
                  ))}
                </div>
                <p>
                  Monthly plan credits are used first. {topupCheckoutLive ? "Eligible subscribers can purchase credit top-ups through web billing." : "New credit top-up purchases are paused. No top-up payment is accepted."} Credit purchases are not offered inside the Android app.
                </p>
              </div>
            </div>
          </details>
        </section>
          <p className="text-sm leading-6 text-muted-foreground">
            Questions about pricing:{" "}
            <a className="underline underline-offset-4" href={AMS_PUBLIC_EMAIL_HREF}>
              {AMS_PUBLIC_EMAIL}
            </a>
          </p>
        </div>
      </main>
      <AmsPublicFooter />
    </>
  )
}
