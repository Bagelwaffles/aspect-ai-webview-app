import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

test("homepage stays focused on the audit, plans, and customer outcomes", () => {
  const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8")
  assert.ok(page.includes("Book your $49 marketing audit"))
  assert.ok(page.includes("$29"))
  assert.ok(page.includes("$79"))
  assert.ok(page.includes("$149"))
  assert.ok(!page.includes("Five statuses."))
  assert.ok(!page.includes("How AMS uses Gmail for internal business notifications."))
})

test("homepage does not invent testimonials or queued agent labels", () => {
  const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8")
  assert.ok(!page.includes('status: "Queued next"'))
  assert.ok(page.includes("Testimonials will appear here when they are real."))
  assert.ok(page.includes("AMS does not publish invented reviews"))
})
