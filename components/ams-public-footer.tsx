import Link from "next/link"

import { AMS_FOUNDER_LOCATION, AMS_PUBLIC_EMAIL, AMS_PUBLIC_EMAIL_HREF } from "@/lib/ams-public"

export function AmsPublicFooter() {
  return (
    <footer className="ams-public-footer">
      <div className="ams-public-footer__inner">
        <div className="ams-public-footer__brand">
          <Link href="/" className="ams-public-brand" aria-label="Aspect Marketing Solutions home">
            <span aria-hidden="true" className="ams-public-brand__mark">A</span>
            <span className="ams-public-brand__name">
              Aspect <strong>Marketing Solutions</strong>
            </span>
          </Link>
          <p>
            Founder-led marketing help for small businesses, based in {AMS_FOUNDER_LOCATION}.
          </p>
          <a href={AMS_PUBLIC_EMAIL_HREF}>{AMS_PUBLIC_EMAIL}</a>
        </div>

        <nav className="ams-public-footer__nav" aria-label="Footer navigation">
          <div>
            <p>Explore</p>
            <Link href="/quick-marketing-audit">$49 Audit</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/about">About</Link>
            <Link href="/agents">Live tools</Link>
            <Link href="/roadmap">Roadmap</Link>
          </div>
          <div>
            <p>Company</p>
            <Link href="/contact">Contact</Link>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/refund">Refunds</Link>
            <Link href="/google-data-use">Google data use</Link>
          </div>
        </nav>
      </div>
      <div className="ams-public-footer__legal">
        <p>© 2026 Aspect Marketing Solutions</p>
        <a href={AMS_PUBLIC_EMAIL_HREF}>{AMS_PUBLIC_EMAIL}</a>
      </div>
    </footer>
  )
}
