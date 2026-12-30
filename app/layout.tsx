import type React from "react"
import type { Metadata } from "next"
import { MarketingAttribution } from "@/components/marketing-attribution"
import "./globals.css"

const siteUrl = "https://www.aspectmarketingsolutions.app"
const title = "Aspect Marketing Solutions | Marketing help for small businesses"
const description =
  "Aspect Marketing Solutions helps small businesses figure out why their marketing is not bringing in customers, and gives them a simple plan to fix it. Start with a $49 marketing audit."

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "Aspect Marketing Solutions",
  title,
  description,
  keywords: [
    "small business marketing",
    "marketing audit",
    "marketing plan",
    "Kentucky marketing",
    "Aspect Marketing Solutions",
  ],
  openGraph: {
    type: "website",
    url: siteUrl,
    siteName: "Aspect Marketing Solutions",
    title,
    description,
    locale: "en_US",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
  robots: {
    index: true,
    follow: true,
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-background font-sans antialiased">
        <a className="ams-skip-link" href="#main-content">
          Skip to content
        </a>
        <MarketingAttribution />
        {children}
      </body>
    </html>
  )
}
