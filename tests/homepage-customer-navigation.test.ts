import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import test from "node:test"

const homepage = fs.readFileSync(path.join(process.cwd(), "app/page.tsx"), "utf8")
const header = fs.readFileSync(path.join(process.cwd(), "components/ams-public-header.tsx"), "utf8")
const nav = fs.readFileSync(path.join(process.cwd(), "lib/ams-public.ts"), "utf8")
const footer = fs.readFileSync(path.join(process.cwd(), "components/ams-public-footer.tsx"), "utf8")

test("homepage puts audit, pricing, contact, and sign-in paths in primary navigation", () => {
  assert.match(nav, /href: "\/pricing"/)
  assert.match(nav, /href: "\/quick-marketing-audit"/)
  assert.match(nav, /href: "\/contact"/)
  assert.match(header, /href="\/login\?next=\/dashboard"/)
  assert.match(homepage, /href="\/quick-marketing-audit"/)
  assert.match(homepage, /href="\/contact"/)
  assert.match(homepage, /href="\/pricing"/)
})

test("homepage leads with a customer call to action instead of paused checkout banners", () => {
  assert.match(homepage, /Book your \$49 marketing audit/)
  assert.match(homepage, /Get in touch/)
  assert.doesNotMatch(homepage, /PAUSED/)
  assert.doesNotMatch(homepage, /New subscription checkout is paused/)
  assert.doesNotMatch(homepage, /checkout is paused and no payment is accepted/)
})

test("homepage and footer publish the owner contact email", () => {
  assert.match(homepage, /AMS_PUBLIC_EMAIL/)
  assert.match(footer, /AMS_PUBLIC_EMAIL/)
  const contact = fs.readFileSync(path.join(process.cwd(), "lib/ams-public.ts"), "utf8")
  assert.match(contact, /kimberley@aspectmarketingsolutions\.app/)
  assert.doesNotMatch(contact, /kimberleyaversbiz@gmail\.com/)
})
