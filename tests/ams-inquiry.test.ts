import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import test from "node:test"

import { agents } from "../app/agents/agentCatalog"
import { getAgentSalesOffer } from "../app/agents/agentSales"
import { makeInquiry } from "../lib/ams-inquiry"
import { AMS_AUDIT_MAILTO, AMS_AUDIT_SUBJECT, AMS_PUBLIC_EMAIL } from "../lib/ams-public"

function inquiry(overrides: Record<string, string> = {}) {
  const data = new FormData()
  const fields = { name: "  Alex  ", email: "alex+shop@example.com", message: "Which plan?", ...overrides }
  for (const [key, value] of Object.entries(fields)) data.set(key, value)
  return makeInquiry(data)
}

test("a general inquiry is addressed to the business and includes the reply address", () => {
  const result = inquiry()
  assert.ok(result.ok && result.mailto)
  const url = new URL(result.mailto)
  assert.equal(url.protocol, "mailto:")
  assert.equal(url.pathname, "kimberley@aspectmarketingsolutions.app")
  assert.equal(url.searchParams.get("subject"), "AMS inquiry")
  assert.equal(url.searchParams.get("body"), "Name: Alex\r\nReply email: alex+shop@example.com\r\n\r\nWhich plan?")
})

test("audit subject is the same for the draft and the direct email link", () => {
  const result = inquiry({ topic: AMS_AUDIT_SUBJECT })
  assert.ok(result.ok && result.mailto)
  assert.equal(new URL(AMS_AUDIT_MAILTO).pathname, AMS_PUBLIC_EMAIL)
  assert.equal(new URL(AMS_AUDIT_MAILTO).searchParams.get("subject"), result.subject)
  assert.match(result.subject, /\$49/)
  assert.doesNotMatch(result.subject, /book|buy/i)
})

test("plus signs, Unicode, punctuation, and newlines survive with only subject and body parameters", () => {
  const topic = "50% off? #1 &cc=other@example.com"
  const result = inquiry({ topic, message: "Café 🥐 + cake\nA & B\rC\r\nD" })
  assert.ok(result.ok && result.mailto)
  const url = new URL(result.mailto)
  assert.deepEqual([...url.searchParams.keys()], ["subject", "body"])
  assert.equal(url.searchParams.get("subject"), topic)
  assert.equal(url.searchParams.get("body"), result.body)
  assert.ok(result.body.endsWith("Café 🥐 + cake\r\nA & B\r\nC\r\nD"))
  assert.equal(url.hash, "")
})

test("incomplete forms, invalid reply addresses, and multi-line subjects or names cannot open a draft", () => {
  for (const key of ["name", "email", "message"]) assert.equal(inquiry({ [key]: "   " }).ok, false)
  for (const email of ["noaddress", "a @b", "@b", "a@@b", "a@b\nCc: x@y"]) {
    assert.equal(inquiry({ email }).ok, false)
  }
  for (const key of ["topic", "name"]) assert.equal(inquiry({ [key]: "Hi\r\nCc: x@y" }).ok, false)
})

test("the manual fallback preserves long drafts and never launches a partial email", () => {
  for (const message of ["x".repeat(4000), "🌎".repeat(200)]) {
    const result = inquiry({ message })
    assert.ok(result.ok)
    assert.equal(result.mailto, null)
    assert.ok(result.body.endsWith(message))
  }
})

test("all four field limits are enforced independently", () => {
  for (const [key, max] of Object.entries({ name: 120, email: 160, topic: 140, message: 4000 })) {
    const value = key === "email" ? "x".repeat(max - 6) + "@a.com" : "x".repeat(max)
    assert.equal(inquiry({ [key]: value }).ok, true)
    assert.equal(inquiry({ [key]: value + "x" }).ok, false)
  }
})

test("disabled audit and subscription offers route to inquiries, active offers retain their existing paths", () => {
  const audit = agents.find(a => a.slug === "marketing-audit-agent")
  assert.ok(audit)
  assert.equal(getAgentSalesOffer(audit).primaryHref, "/contact?topic=audit")
  assert.equal(getAgentSalesOffer(audit, false, true).primaryHref, "/quick-marketing-audit")
  const live = agents.filter(a => a.status === "live")
  assert.equal(live.length, 7)
  for (const agent of live) {
    assert.equal(getAgentSalesOffer(agent).primaryHref, "/contact")
    assert.equal(getAgentSalesOffer(agent, true).primaryHref, "/pricing#plans")
  }
})

test("the public pages retain a no-login path, both email options and the fixed audit topic", () => {
  const read = (path: string) => readFileSync(path, "utf8")
  for (const file of ["app/page.tsx", "app/quick-marketing-audit/page.tsx", "app/pricing/page.tsx"]) {
    assert.ok(read(file).includes('href="/contact?topic=audit"'))
  }
  assert.ok(read("app/ethical-agent-farm/page.tsx").includes('"/contact?topic=audit"'))
  assert.doesNotMatch(read("app/contact/layout.tsx"), /to book/i)
  assert.match(read("app/login/page.tsx"), /href="\/contact"/)
  assert.match(read("app/contact/page.tsx"), /topic === "audit"/)
  assert.match(read("app/contact/page.tsx"), /href=\{AMS_PUBLIC_EMAIL_HREF\}/)
  const form = read("components/ams-contact-form.tsx")
  for (const text of ["Open email draft", "Press Send", "Copy email address", "Copy message",
    "Prepare for copy", "field.select()", "event.preventDefault()", "disabled={!ready}", "onChange={clearDraft}"]) {
    assert.ok(form.includes(text), text)
  }
  assert.doesNotMatch(form, /Send message|message sent|fetch\(|localStorage|sessionStorage/i)
})

test("public mail links can shrink within narrow footer grid columns", () => {
  const css = readFileSync("app/globals.css", "utf8")
  const mailRule = css.split('.ams-public-footer a[href^="mailto:"] {')[1]?.split("}")[0]
  assert.match(mailRule ?? "", /overflow-wrap:\s*anywhere/)
})
