import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

const page = readFileSync(new URL("../app/pricing/page.tsx", import.meta.url), "utf8")

test("pricing leads with the published audit and monthly plans", () => {
  assert.ok(page.includes("Start with a $49 audit, or compare monthly plans."))
  assert.ok(page.includes("$29"))
  assert.ok(page.includes("$79"))
  assert.ok(page.includes("$149"))
  assert.ok(page.includes("isSubscriptionCheckoutEnabled"))
  assert.ok(page.includes("isQuickAuditRuntimeLaunchEnabled"))
  assert.ok(page.includes("Get in touch"))
  assert.ok(page.includes("Online checkout is not open yet"))
  assert.ok(page.includes("subscriptionCheckoutLive ? ("))
})

test("standalone checkout stays closed and pricing does not invent purchasable one-off agent rates", () => {
  assert.ok(!page.includes("Pay for one completed run, or subscribe for better value."))
  assert.ok(!page.includes("Use a Live AMS marketing agent from $12 per completed standalone run"))
  assert.ok(page.includes("Get in touch"))
})

test("standalone rates are reference only and top-ups have their own gate", () => {
  assert.match(page, /Reference: standalone agent rates and credit top-ups/)
  assert.match(page, /standalone checkout is not currently available/)
  assert.match(page, /Subscription access uses shared credits/)
  assert.match(page, /NEXT_PUBLIC_AMS_CREDIT_TOPUP_CHECKOUT_ENABLED/)
  assert.match(page, /no payment is accepted until verification is complete/i)
})
