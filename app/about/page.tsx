import type { Metadata } from "next"
import Link from "next/link"

import { AmsPublicFooter } from "@/components/ams-public-footer"
import { AmsPublicHeader } from "@/components/ams-public-header"
import {
  AMS_FOUNDER_LOCATION,
  AMS_FOUNDER_NAME,
  AMS_PUBLIC_EMAIL,
  AMS_PUBLIC_EMAIL_HREF,
} from "@/lib/ams-public"

export const metadata: Metadata = {
  title: "About | Aspect Marketing Solutions",
  description:
    "Aspect Marketing Solutions is a founder-led marketing business based in Edmonton, Kentucky, helping small businesses find why marketing is not bringing in customers.",
}

export default function AboutPage() {
  return (
    <>
      <AmsPublicHeader />
      <main id="main-content" className="ams-public-page min-h-screen px-5 py-12 sm:px-8 lg:py-20">
        <article className="mx-auto max-w-3xl space-y-8">
          <header className="space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">About</p>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">A small Kentucky business, built to make marketing clearer.</h1>
            <p className="text-lg leading-8 text-muted-foreground">
              Aspect Marketing Solutions helps small businesses figure out why their marketing is not bringing in customers, and gives them a simple plan to fix it.
            </p>
          </header>
          <section className="space-y-4 rounded-3xl border border-border/70 bg-card p-6 sm:p-8">
            <h2 className="text-2xl font-bold">{AMS_FOUNDER_NAME}, founder and CEO</h2>
            <p className="leading-7 text-muted-foreground">
              AMS is founder-led and bootstrapped. {AMS_FOUNDER_NAME} runs the business from {AMS_FOUNDER_LOCATION} and works directly with owners who want practical help, not a stack of unused software.
            </p>
            <p className="leading-7 text-muted-foreground">
              The first offer is a $49 marketing audit: a focused review, specific fixes, stronger messaging, and a 7-day action plan. Monthly plans at $29, $79, and $149 are published for later ongoing work.
            </p>
          </section>
          <section className="space-y-3">
            <h2 className="text-2xl font-bold">How we work</h2>
            <p className="leading-7 text-muted-foreground">
              Recommendations stay reviewable. AMS does not invent customer results, and public pages do not publish placeholder testimonials as if they were real.
            </p>
            <p className="leading-7 text-muted-foreground">
              Contact:{" "}
              <a className="underline underline-offset-4" href={AMS_PUBLIC_EMAIL_HREF}>
                {AMS_PUBLIC_EMAIL}
              </a>
            </p>
          </section>
          <div className="flex flex-wrap gap-3">
            <Link className="inline-flex min-h-11 items-center rounded-full bg-primary px-5 font-semibold text-primary-foreground" href="/contact">
              Get in touch
            </Link>
            <Link className="inline-flex min-h-11 items-center rounded-full border px-5 font-semibold" href="/quick-marketing-audit">
              Book your $49 marketing audit
            </Link>
          </div>
        </article>
      </main>
      <AmsPublicFooter />
    </>
  )
}
