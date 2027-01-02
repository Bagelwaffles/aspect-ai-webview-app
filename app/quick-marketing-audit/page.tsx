import { AmsPublicFooter } from "@/components/ams-public-footer"
import { AmsPublicHeader } from "@/components/ams-public-header"
import Link from "next/link"
import { ArrowRight, CheckCircle2, Clock3, ShieldCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { QuickAuditCheckoutForm } from "@/components/quick-audit-checkout-form"
import { AMS_AUDIT_MAILTO, AMS_PUBLIC_EMAIL, AMS_PUBLIC_EMAIL_HREF } from "@/lib/ams-public"
import { QUICK_MARKETING_AUDIT } from "@/lib/quick-marketing-audit"
import { isQuickAuditRuntimeLaunchEnabled } from "@/lib/server/quick-audit-runtime"

export const dynamic = "force-dynamic"

export const metadata = {
  title: "AMS Quick Marketing Audit | Aspect Marketing Solutions",
  description:
    "Review the $49 Quick Marketing Audit and its 7-day plan. Checkout is currently paused while fulfillment is re-verified.",
}

const idealFor = [
  "Local businesses that know their marketing is not converting well enough",
  "Owners who need a clear outside view before spending more on ads",
  "Small teams that need practical next actions instead of another generic report",
]

export default async function QuickMarketingAuditPage() {
  const checkoutReady = await isQuickAuditRuntimeLaunchEnabled()

  return (
    <>
      <AmsPublicHeader />
      <main id="main-content" tabIndex={-1} className="ams-public-page min-h-screen bg-background px-4 py-10 sm:px-6 lg:py-16">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
          <section className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
            <div className="space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm text-muted-foreground">
                $49 one-time marketing audit
              </div>

              <div className="space-y-4">
                <h1 className="max-w-4xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                  Find what is costing your marketing attention, leads, and sales.
                </h1>
                <p className="max-w-2xl text-lg text-muted-foreground sm:text-xl">
                  The AMS Quick Marketing Audit is a focused outside review of your current marketing and a practical plan for what to fix next.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {checkoutReady ? (
                  <Button asChild size="lg">
                    <a href="#quick-audit-checkout">
                      Get my audit — $49
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </a>
                  </Button>
                ) : (
                  <Button asChild size="lg">
                    <Link href="/contact?topic=audit">
                      Ask about the $49 audit
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  </Button>
                )}
                <Button asChild size="lg" variant="outline">
                  <a href={AMS_AUDIT_MAILTO}>Email us about the $49 audit</a>
                </Button>
              </div>

              <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-2">
                  <Clock3 className="h-4 w-4 text-primary" />
                  {checkoutReady ? <>Delivery target of {QUICK_MARKETING_AUDIT.deliveryWindow}</> : "Checkout is paused. Ask about availability."}
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  One-time service. No subscription required.
                </span>
              </div>
            </div>

            <Card className="border-primary/30" id="quick-audit-status">
              <CardHeader>
                <CardDescription>Launch price</CardDescription>
                <CardTitle className="text-4xl">{QUICK_MARKETING_AUDIT.priceLabel}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-5">
                <div>
                  <p className="mb-3 text-sm font-medium">{checkoutReady ? "You receive" : "Intended deliverables when available"}</p>
                  <ul className="space-y-3">
                    {QUICK_MARKETING_AUDIT.deliverables.map((item) => (
                      <li className="flex gap-3 text-sm text-muted-foreground" key={item}>
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {checkoutReady ? (
                  <div id="quick-audit-checkout">
                    <QuickAuditCheckoutForm />
                  </div>
                ) : (
                  <div className="rounded-lg border border-border/70 bg-muted/20 p-4">
                    <p className="font-medium">Have a question about the audit?</p>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      Checkout is currently paused while fulfillment is re-verified. No payment is accepted until verification is complete. Write to{" "}
                      <a className="underline underline-offset-4 [overflow-wrap:anywhere]" href={AMS_PUBLIC_EMAIL_HREF}>
                        {AMS_PUBLIC_EMAIL}
                      </a>{" "}
                      to discuss your goals.
                    </p>
                    <Button asChild className="mt-4 w-full">
                      <Link href="/contact?topic=audit">Ask about the audit</Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </section>

          <section className="grid gap-5 md:grid-cols-3">
            {idealFor.map((item, index) => (
              <Card key={item}>
                <CardHeader>
                  <CardDescription>Best fit 0{index + 1}</CardDescription>
                  <CardTitle className="text-lg">{item}</CardTitle>
                </CardHeader>
              </Card>
            ))}
          </section>

          <section className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{checkoutReady ? "What happens next" : "How the audit will work"}</CardTitle>
                <CardDescription>{checkoutReady ? "A simple delivery process." : "An inquiry does not start an order."}</CardDescription>
              </CardHeader>
              <CardContent>
                <ol className="space-y-4 text-sm text-muted-foreground">
                  <li><strong className="text-foreground">1. Get in touch.</strong> Tell AMS about the business and the marketing problem you want reviewed.</li>
                  <li><strong className="text-foreground">2. Review.</strong> AMS looks at positioning, offer, website or social presence, and the challenge you identified.</li>
                  <li><strong className="text-foreground">3. Build.</strong> Findings become specific fixes, stronger copy, and a 7-day action plan.</li>
                  {checkoutReady && (
                    <li><strong className="text-foreground">4. Deliver.</strong> Once work begins, delivery is targeted within 48 hours.</li>
                  )}
                </ol>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Why start here</CardTitle>
                <CardDescription>A clear first step before a monthly plan.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4 text-sm text-muted-foreground">
                <p>
                  The audit focuses on changes a busy owner can make in a week.
                </p>
                <p>
                  This service covers the outcome described here. It does not promise specific rankings, leads, or revenue.
                </p>
              </CardContent>
            </Card>
          </section>
        </div>
      </main>
      <AmsPublicFooter />
    </>
  )
}
