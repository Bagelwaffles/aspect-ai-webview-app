import { isSubscriptionCheckoutEnabled } from "@/lib/content-agent-launch"
import { isQuickAuditRuntimeLaunchEnabled } from "@/lib/server/quick-audit-runtime"
import type { Metadata } from "next"
import Link from "next/link"

import { AmsContactForm } from "@/components/ams-contact-form"
import { AmsPublicFooter } from "@/components/ams-public-footer"
import { AmsPublicHeader } from "@/components/ams-public-header"
import {
  AMS_AUDIT_MAILTO,
  AMS_FOUNDER_LOCATION,
  AMS_FOUNDER_NAME,
  AMS_PUBLIC_EMAIL,
  AMS_PUBLIC_EMAIL_HREF,
} from "@/lib/ams-public"

export const metadata: Metadata = {
  title: "Contact | Aspect Marketing Solutions",
  description:
    "Contact Aspect Marketing Solutions to book a $49 marketing audit or ask a question. Checkout is currently paused while fulfillment is re-verified.",
}

const [emailLocal, emailDomain] = AMS_PUBLIC_EMAIL.split("@")

export const dynamic = "force-dynamic"

export default async function ContactPage() {
  const auditReady = await isQuickAuditRuntimeLaunchEnabled()
  const plansReady = isSubscriptionCheckoutEnabled()
  return (
    <>
      <AmsPublicHeader />
      <main id="main-content" tabIndex={-1} className="ams-public-page min-h-screen px-5 py-12 sm:px-8 lg:py-20">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="space-y-5">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Contact</p>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Book the audit or ask a question.</h1>
            <p className="text-lg leading-8 text-muted-foreground">
              Tell us about the business and what is not bringing in customers. {AMS_FOUNDER_NAME} reads these messages directly from {AMS_FOUNDER_LOCATION}.
            </p>
            <div className="space-y-3 rounded-2xl border border-border/70 bg-card p-6">
              <p className="text-sm uppercase tracking-[0.16em] text-muted-foreground">Email</p>
              <a className="block max-w-full text-xl font-semibold text-foreground underline underline-offset-4" href={AMS_PUBLIC_EMAIL_HREF}>
                {emailLocal}@<wbr />
                {emailDomain}
              </a>
              <p className="text-sm leading-6 text-muted-foreground">
                Prefer email? Use the address above, or{" "}
                <a className="underline underline-offset-4" href={AMS_AUDIT_MAILTO}>
                  Email us about the $49 audit
                </a>
                .
              </p>
            </div>
            <p className="text-sm leading-6 text-muted-foreground">
              {!auditReady && "Checkout is currently paused while fulfillment is re-verified. No payment is accepted until verification is complete. "}Sending this form does not take a payment. Please leave out passwords and payment details.
            </p>
            <p>
              <Link className="underline" href="/pricing">Compare plans</Link>
              {plansReady ? " or choose a subscription." : " — new subscriptions are paused."}
            </p>
            <Link className="inline-flex text-sm font-semibold underline underline-offset-4" href="/quick-marketing-audit">
              {auditReady ? "Review the $49 Quick Marketing Audit" : "Check audit availability"}
            </Link>
          </div>
          <div className="rounded-3xl border border-border/70 bg-card p-6 sm:p-8">
            <h2 className="text-2xl font-bold">Send a message</h2>
            <p className="mt-2 mb-6 text-sm leading-6 text-muted-foreground">
              The form opens your email app with the message addressed to AMS. No paid form service is required.
            </p>
            <AmsContactForm />
          </div>
        </div>
      </main>
      <AmsPublicFooter />
    </>
  )
}
