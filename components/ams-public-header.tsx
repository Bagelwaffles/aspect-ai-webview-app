"use client"

import Link from "next/link"
import { useEffect, useId, useRef, useState } from "react"

import { AMS_PUBLIC_NAV } from "@/lib/ams-public"

export function AmsPublicHeader() {
  const [open, setOpen] = useState(false)
  const menuId = useId()

  const toggle = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
        toggle.current?.focus()
      }
    }
    const outside = (event: Event) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target) && !toggle.current?.contains(event.target)) setOpen(false)
    }
    const desktop = window.matchMedia("(min-width: 1025px)")
    const close = () => setOpen(false)
    desktop.addEventListener("change", close)
    window.addEventListener("keydown", onKey)
    document.addEventListener("pointerdown", outside)
    document.addEventListener("focusin", outside)
    return () => {
      desktop.removeEventListener("change", close)
      window.removeEventListener("keydown", onKey)
      document.removeEventListener("pointerdown", outside)
      document.removeEventListener("focusin", outside)
    }
  }, [open])

  return (
    <header className="ams-public-header">
      <div className="ams-public-header__inner">
        <Link href="/" className="ams-public-brand" aria-label="Aspect Marketing Solutions home">
          <span aria-hidden="true" className="ams-public-brand__mark">A</span>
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
            Review $49 audit
          </Link>
          <button
            ref={toggle}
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
        ref={panel}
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
          <Link href="/privacy" onClick={() => setOpen(false)}>Privacy and trust</Link>
          <Link href="/roadmap" onClick={() => setOpen(false)}>
            Roadmap
          </Link>
          <Link href="/login?next=/dashboard" onClick={() => setOpen(false)}>
            Sign in
          </Link>
          <Link href="/quick-marketing-audit" className="ams-public-cta" onClick={() => setOpen(false)}>
            Review the $49 marketing audit
          </Link>
        </nav>
      </div>
    </header>
  )
}
