import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import { isAndroidWebViewUserAgent } from "../lib/credit-topups"

test("Android WebView user agents are detected so Google sign-in can leave the WebView", () => {
  assert.equal(
    isAndroidWebViewUserAgent(
      "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36",
    ),
    true,
  )
  assert.equal(
    isAndroidWebViewUserAgent(
      "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36",
    ),
    false,
  )
})

test("login page keeps a Chrome escape hatch for embedded Android browsers", () => {
  const login = readFileSync(new URL("../app/login/page.tsx", import.meta.url), "utf8")
  const notice = readFileSync(
    new URL("../components/android-webview-login-notice.tsx", import.meta.url),
    "utf8",
  )
  assert.match(login, /AndroidWebViewLoginNotice/)
  assert.match(notice, /Open sign-in in Chrome/)
  assert.match(notice, /Google blocks account sign-in in embedded WebViews/)
})

test("Android companion opens system-browser sign-in and still blocks payments", () => {
  const activity = readFileSync(
    new URL(
      "../android/app/src/main/java/com/aspectmarketingsolutions/app/MainActivity.java",
      import.meta.url,
    ),
    "utf8",
  )
  const manifest = readFileSync(
    new URL("../android/app/src/main/AndroidManifest.xml", import.meta.url),
    "utf8",
  )
  assert.match(activity, /Sign in with Google/)
  assert.match(activity, /\/login\?next=\/dashboard/)
  assert.match(activity, /AUTH_STATUS_URL/)
  assert.doesNotMatch(activity, /android\.webkit\.WebView/)
  assert.doesNotMatch(manifest, /android.webkit.WebView/)
  assert.match(activity, /Purchases, subscriptions, Stripe checkout/)
})
