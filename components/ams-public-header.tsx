"use client"

import Link from "next/link"
import { useEffect, useId, useState } from "react"

import { AMS_PUBLIC_NAV } from "@/lib/ams-public"

export function AmsPublicHeader() {
  const [open, setOpen] = useState(false)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open])

  return (
    <header className="ams-public-header">
      <div className="ams-public-header__inner">
        <Link href="/" className="ams-public-brand" aria-label="Aspect Marketing Solutions home">
          <span className="ams-public-brand__mark">A</span>
          <span className="ams-public-brand__name">
            Aspect <strong>Marketing Solutions</strong>
          </span>
        </Link>

        <nav className="ams-public-nav" aria-label="Primary navigation">
          {AMS_PUBLIC_NAV.map((item) => (
            <Link key={item.href} href={item.href}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="ams-public-header__actions">
          <Link href="/login?next=/dashboard" className="ams-public-signin">
            Sign in
          </Link>
          <Link href="/quick-marketing-audit" className="ams-public-cta">
            Book $49 audit
          </Link>
          <button
            type="button"
            className="ams-public-menu-button"
            aria-expanded={open}
            aria-controls={menuId}
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((value) => !value)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>

      <div
        id={menuId}
        className={`ams-public-mobile-nav${open ? " is-open" : ""}`}
        hidden={!open}
      >
        <nav aria-label="Mobile navigation">
          {AMS_PUBLIC_NAV.map((item) => (
            <Link key={item.href} href={item.href} onClick={() => setOpen(false)}>
              {item.label}
            </Link>
          ))}
          <Link href="/roadmap" onClick={() => setOpen(false)}>
            Roadmap
          </Link>
          <Link href="/login?next=/dashboard" onClick={() => setOpen(false)}>
            Sign in
          </Link>
          <Link href="/quick-marketing-audit" className="ams-public-cta" onClick={() => setOpen(false)}>
            Book your $49 marketing audit
          </Link>
        </nav>
      </div>
    </header>
  )
}
