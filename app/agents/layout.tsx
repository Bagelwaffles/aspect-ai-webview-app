import type { Metadata } from "next"
import type { ReactNode } from "react"

const title = "Live marketing tools | Aspect Marketing Solutions"
const description =
  "See the seven live AMS marketing tools included in monthly plans, covering content, leads, email, follow-up, outreach, search, and offers."
const url = "https://www.aspectmarketingsolutions.app/agents"

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: url },
  openGraph: {
    type: "website",
    url,
    siteName: "Aspect Marketing Solutions",
    title,
    description,
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
}

export default function AgentsLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children
}
