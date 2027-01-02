import type { Metadata } from "next"
import Link from "next/link"

import { AmsPublicFooter } from "@/components/ams-public-footer"
import { AmsPublicHeader } from "@/components/ams-public-header"

export const metadata: Metadata = {
  title: "Google data use | Aspect Marketing Solutions",
  description:
    "How Aspect Marketing Solutions uses owner-authorized Gmail connections, including limits, customer Gmail availability, and deletion requests.",
}

export default function GoogleDataUsePage() {
  return (
    <>
      <AmsPublicHeader />
      <main id="main-content" className="ams-public-page min-h-screen px-5 py-12 sm:px-8 lg:py-16">
        <article className="mx-auto max-w-3xl space-y-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Compliance</p>
          <h1 id="owner-gmail-data-use" className="text-4xl font-black tracking-tight">
            How AMS uses Gmail for internal business notifications.
          </h1>
          <p className="leading-7 text-muted-foreground">
            In the protected owner workspace, AMS is testing separately authorized Gmail
            connections that inspect selected message headers for business inquiries,
            payments, Google Play updates, and account-security alerts. Only the primary
            owner account may send owner notifications and, after separate activation,
            a fixed first-contact acknowledgment; the secondary account is read-only.
            Customer Gmail connections and unrestricted AI-generated email replies are
            not available. See our{" "}
            <Link className="underline underline-offset-4" href="/privacy">
              Google data-use, privacy and manual deletion disclosures
            </Link>
            .
          </p>
        </article>
      </main>
      <AmsPublicFooter />
    </>
  )
}
