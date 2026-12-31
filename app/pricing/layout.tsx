import type { Metadata } from "next"
import type { ReactNode } from "react"

const title = "Pricing | Aspect Marketing Solutions"
const description =
  "Compare the $49 Quick Marketing Audit and AMS monthly plans at $29, $79, and $149. Online checkout is not open yet; start by getting in touch."
const url = "https://www.aspectmarketingsolutions.app/pricing"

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

export default function PricingLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children
}
