import { selectCatalogAgents } from "../app/agents/catalog-view"
import { agents } from "../app/agents/agentCatalog"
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

const agentStore = fs.readFileSync(path.join(process.cwd(), "app/agents/page.tsx"), "utf8")

test("public navigation retains keyboard support and featured agent routes", () => {
  assert.match(header, /toggle\.current\?\.focus/)
  assert.match(header, /pointerdown/)
  assert.match(header, /aria-expanded/)
  assert.match(nav, /href: "\/about"/)
  for (const slug of ["content-agent", "lead-magnet-agent", "nurture-agent"]) {
    assert.ok(homepage.includes(`/agents/${slug}`))
  }
  assert.match(homepage, /inquiry-only/)
  assert.match(homepage, /await isQuickAuditRuntimeLaunchEnabled\(\)/)
})

test("Agent Store leads with Live offers while keeping the complete roadmap discoverable", () => {
  assert.match(agentStore, /useState\(false\)/)
  assert.equal(selectCatalogAgents("All", "All", false).length, 7)
  assert.equal(selectCatalogAgents("All", "All", true).length, 33)
  assert.match(agentStore, /Show full \$\{agents.length\}-agent roadmap/)
  assert.match(agentStore, /selectCatalogAgents\(category, status, showRoadmap\)/)
  assert.match(agentStore, /Filter by availability/)
})


test("explicit roadmap status filters work before expanding the roadmap", () => {
  for (const status of ["beta", "planned", "blocked", "setup-required"] as const) {
    const results = selectCatalogAgents("All", status, false)
    assert.ok(results.length > 0)
    assert.deepEqual(results, agents.filter((agent) => agent.status === status))
  }
})

test("category and availability compose without exposing unavailable agents in the default view", () => {
  for (const category of new Set(agents.map((agent) => agent.category))) {
    assert.deepEqual(selectCatalogAgents(category, "All", false), agents.filter((agent) => agent.category === category && agent.status === "live"))
    assert.deepEqual(selectCatalogAgents(category, "All", true), agents.filter((agent) => agent.category === category))
  }
})

test("skip navigation reaches one focusable main landmark on shared public pages", () => {
  const layout = fs.readFileSync("app/layout.tsx", "utf8")
  assert.match(layout, /href="#main-content"/)
  for (const route of ["", "agents/", "agents/[slug]/", "contact/", "login/", "pricing/", "privacy/", "delete-account/", "ethical-agent-farm/", "quick-marketing-audit/"]) {
    const page = fs.readFileSync(`app/${route}page.tsx`, "utf8")
    assert.equal(page.match(/id="main-content"/g)?.length, 1, route)
    assert.match(page, /<main id="main-content" tabIndex=\{-1\}/, route)
  }
})
