import type { Metadata } from "next"
import Link from "next/link"

import { AmsPublicFooter } from "@/components/ams-public-footer"
import { AmsPublicHeader } from "@/components/ams-public-header"
import { agents } from "@/app/agents/agentCatalog"

export const metadata: Metadata = {
  title: "Roadmap | Aspect Marketing Solutions",
  description:
    "Upcoming Aspect Marketing Solutions tools and creator workflows. These items are not part of the current public offer.",
}

const upcoming = agents.filter((agent) => agent.status !== "live" && !agent.internal)

export default function RoadmapPage() {
  return (
    <>
      <AmsPublicHeader />
      <main id="main-content" className="ams-public-page min-h-screen px-5 py-12 sm:px-8 lg:py-20">
        <div className="mx-auto max-w-6xl space-y-10">
          <header className="max-w-3xl space-y-4">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">Coming soon</p>
            <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Roadmap</h1>
            <p className="text-lg leading-8 text-muted-foreground">
              The public AMS offer today is the $49 marketing audit and the monthly plans. The items below are future work, not products you can buy now.
            </p>
          </header>

          <section className="space-y-4">
            <h2 className="text-2xl font-bold">Creator tools</h2>
            <p className="max-w-3xl leading-7 text-muted-foreground">
              Streaming and creator workflows remain a separate pilot track. They are not part of the current small-business marketing offer.
            </p>
            <Link className="inline-flex font-semibold underline underline-offset-4" href="/creators">
              View the creator roadmap
            </Link>
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            {upcoming.map((agent) => (
              <article className="rounded-2xl border border-border/70 bg-card p-5" key={agent.slug}>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Coming soon</p>
                <h2 className="mt-2 text-xl font-bold">{agent.name}</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{agent.capabilities.join(" · ")}</p>
                <Link className="mt-4 inline-flex text-sm font-semibold underline underline-offset-4" href={`/agents/${agent.slug}`}>
                  View details
                </Link>
              </article>
            ))}
          </section>
        </div>
      </main>
      <AmsPublicFooter />
    </>
  )
}
