import { AmsPublicHeader } from "@/components/ams-public-header"
import { AmsPublicFooter } from "@/components/ams-public-footer"
import type { Metadata } from "next"
import { isSubscriptionCheckoutEnabled } from "@/lib/content-agent-launch"
import { isQuickAuditRuntimeLaunchEnabled } from "@/lib/server/quick-audit-runtime"
import Link from "next/link"
import { ArrowRight, Bot, ClipboardCheck, Sparkles } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

export const metadata: Metadata = {
  title: "Start with AMS | Aspect Marketing Solutions",
  description:
    "Review AMS offers and availability. The $49 Quick Marketing Audit checkout is currently paused while fulfillment is re-verified; no payment is accepted until verification is complete.",
}

export const dynamic = "force-dynamic"

export default async function ContactPage() {
  const subscriptionCheckoutLive = isSubscriptionCheckoutEnabled()
  const auditCheckoutLive = await isQuickAuditRuntimeLaunchEnabled()
  return (
    <div className="ams-public-page">
      <AmsPublicHeader />
      <main id="main-content" tabIndex={-1} className="min-h-screen bg-background px-5 py-12 sm:px-8 lg:py-20">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="max-w-3xl space-y-4">
          <Badge variant="outline" className="border-primary/30 bg-primary/10 text-primary">
            <Sparkles className="mr-2 h-3.5 w-3.5" />
            Start with AMS
          </Badge>
          <h1 className="text-4xl font-black tracking-tight sm:text-6xl">Let&apos;s talk about your business.</h1>
          <p className="text-base leading-7 text-muted-foreground sm:text-lg">
            Tell us what you want to improve and ask about the $49 Quick Marketing Audit. Email is our direct contact channel; we are based in Kentucky. {auditCheckoutLive ? "Review current audit checkout details." : "Audit checkout is currently paused while fulfillment is re-verified; no payment is accepted until verification is complete. Business readiness is also required."}
          </p>
        </div>

        <Card className="border-primary/25 bg-primary/5">
          <CardHeader>
            <CardTitle>Contact Aspect Marketing Solutions</CardTitle>
            <CardDescription>Include your business name, website or social page, and your main marketing challenge. Please do not send passwords or payment details.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <a className="break-all text-primary underline" href="mailto:kimberleyaversbiz@gmail.com">kimberleyaversbiz@gmail.com</a>
            <div><Button asChild><a href="mailto:kimberleyaversbiz@gmail.com?subject=AMS%20%2449%20Marketing%20Audit%20Inquiry">Email us about the $49 audit <ArrowRight className="ml-2 h-4 w-4" /></a></Button></div>
          </CardContent>
        </Card>

        <div className="grid gap-5 lg:grid-cols-3">
          <Card className="border-primary/25 bg-primary/5">
            <CardHeader>
              <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ClipboardCheck className="h-5 w-5" />
              </div>
              <CardDescription>One-time service</CardDescription>
              <CardTitle>$49 Quick Marketing Audit</CardTitle>
              <CardDescription className="leading-6">
                When available, the offer is intended to include five marketing problems, five specific fixes, a stronger headline and offer, one promotional post, and a practical 7-day action plan. Delivery is targeted within 48 hours when the offer is available.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full">
                <Link href="/quick-marketing-audit">
                  Check audit availability <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-foreground">
                <Bot className="h-5 w-5" />
              </div>
              <CardDescription>{subscriptionCheckoutLive ? "Subscription checkout available" : "Subscription checkout paused"}</CardDescription>
              <CardTitle>7 Live AI agents</CardTitle>
              <CardDescription className="leading-6">
                Content, Lead Magnet, Email Campaign, Nurture, Outreach, SEO, and Product Creator are included in AMS shared-credit plans starting at $29/month.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="w-full">
                <Link href="/pricing#plans">
                  Compare plans <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div className="mb-2 flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-foreground">
                <Sparkles className="h-5 w-5" />
              </div>
              <CardDescription>Explore first</CardDescription>
              <CardTitle>Browse the Agent Store</CardTitle>
              <CardDescription className="leading-6">
                Compare Live, Beta, Setup Required, Blocked, and Planned capabilities. Review each product page for its current access and checkout status.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild variant="outline" className="w-full">
                <Link href="/agents#catalog">
                  Open the Agent Store <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>

        <Card className="border-emerald-500/20 bg-emerald-500/5">
          <CardHeader>
            <CardTitle>Start with a clear next step</CardTitle>
            <CardDescription className="leading-6">
              Check audit availability, review plan details, or explore the catalog to see what each agent can do. The audit offer remains $49. {auditCheckoutLive ? "Review current checkout availability." : "Checkout is paused; no payment is accepted."}
            </CardDescription>
          </CardHeader>
        </Card>

        <div className="flex flex-wrap gap-3 border-t border-border/70 pt-8">
          <Button asChild variant="outline">
            <Link href="/">Back home</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link href="/agents">Agent Store</Link>
          </Button>
        </div>
      </div>
    </main>
      <AmsPublicFooter />
    </div>
  )
}
