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
  const auditCheckoutLive = await isQuickAuditRuntimeLaunchEnabled()

  return (
    <>
      <AmsPublicHeader />
      <main id="main-content" className="ams-public-page min-h-screen bg-background px-4 py-8 sm:px-6 lg:py-12">
        <div className="mx-auto max-w-6xl space-y-12">
          <header className="space-y-5">
            <div className="max-w-3xl space-y-4">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Pricing</p>
              <h1 className="text-4xl font-black tracking-tight sm:text-5xl lg:text-6xl">
                Start with a $49 audit, or compare monthly plans.
              </h1>
              <p className="text-lg leading-8 text-muted-foreground">
                The published offers are a one-time $49 marketing audit and monthly plans at $29, $79, and $149.
                Online checkout is not open yet, so new customers start by getting in touch. Existing customers can still manage billing.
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
                    Delivery target: {QUICK_MARKETING_AUDIT.deliveryWindow}. You receive {QUICK_MARKETING_AUDIT.deliverables.join(", ")}.
                    {auditCheckoutLive ? " Checkout is available." : " Online checkout is not open yet; book by contacting AMS."}
                  </p>
                </div>
                <Button asChild size="lg">
                  <Link href={auditCheckoutLive ? QUICK_MARKETING_AUDIT.landingPath : "/contact"}>
                    {auditCheckoutLive ? "Buy the $49 Audit" : "Book your $49 marketing audit"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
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
