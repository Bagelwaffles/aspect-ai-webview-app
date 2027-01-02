import type { Metadata } from "next"
import type { ReactNode } from "react"

const title = "Contact | Aspect Marketing Solutions"
const description =
  "Contact Aspect Marketing Solutions to book a $49 marketing audit or ask a question. Founder-led help from Edmonton, Kentucky."
const url = "https://www.aspectmarketingsolutions.app/contact"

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

export default function ContactLayout({ children }: Readonly<{ children: ReactNode }>) {
  return children
}
