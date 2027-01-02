"use client"

import { isAndroidWebViewUserAgent } from "@/lib/credit-topups"

export function AndroidWebViewLoginNotice({
  loginUrl,
  userAgent,
}: {
  loginUrl: string
  userAgent: string | null
}) {
  const blocked =
    isAndroidWebViewUserAgent(userAgent) ||
    (typeof navigator !== "undefined" && isAndroidWebViewUserAgent(navigator.userAgent))

  if (!blocked) return null

  return (
    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
      <p className="font-semibold">Google sign-in cannot run inside this Android browser view.</p>
      <p className="mt-2 text-amber-100/80">
        Google blocks account sign-in in embedded WebViews. Open AMS in Chrome to continue.
      </p>
      <a
        className="mt-3 inline-block font-semibold underline"
        href={chromeIntentUrl(loginUrl)}
        target="_blank"
        rel="noreferrer"
      >
        Open sign-in in Chrome
      </a>
    </div>
  )
}

export function shouldBlockGoogleSignInInWebView(userAgent: string | null | undefined) {
  return isAndroidWebViewUserAgent(userAgent)
}

function chromeIntentUrl(loginUrl: string) {
  if (typeof window === "undefined") return loginUrl
  const absolute = new URL(loginUrl, window.location.origin)
  return `intent://${absolute.host}${absolute.pathname}${absolute.search}#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(absolute.toString())};end`
}
