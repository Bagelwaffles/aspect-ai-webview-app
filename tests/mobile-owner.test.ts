import assert from "node:assert/strict"
import { test } from "node:test"
import { createHash, generateKeyPairSync, sign } from "node:crypto"
import { generateKeyPair, SignJWT } from "jose"
import { mobileOwner, mobilePrincipal, lifetime, type Vault } from "../lib/server/mobile-owner"
import { mobileBrief, mobileCatalog } from "../lib/server/mobile-agents"
import { agents } from "../app/agents/agentCatalog"

const phone = generateKeyPairSync("ec", { namedCurve: "prime256v1" })
const config = {
  device: phone.publicKey.export({format:"der",type:"spki"}).toString("base64"),
  audience: "web", presenter: "android", scope: "test", email: "owner@example.test",
  subject: "customer:google:" + createHash("sha256").update("google\u0000owner").digest("hex"),
}
async function fixture() {
  const { publicKey, privateKey } = await generateKeyPair("RS256")
  const store = new Map<string, string>()
  const ttl: number[] = []
  const vault: Vault = {
    async put(k,v,t) { store.set(k,v); ttl.push(t) },
    async read(k) { return store.get(k) ?? null },
    async remove(k) { return Number(store.delete(k)) },
    async count() { return 41 },
  }
  const api = mobileOwner(config,vault,async () => publicKey)
  const { nonce, deviceFingerprint } = await api.challenge()
  assert.equal(deviceFingerprint, createHash("sha256").update(nonce).update(Uint8Array.from(Buffer.from(config.device, "base64"))).digest("base64url"))
  async function issue(extra: Record<string,unknown> = {}) {
    return new SignJWT({ nonce, sub:"owner", iss:"https://accounts.google.com", exp:Math.floor(Date.now()/1000)+60,
      email:config.email, email_verified:true, aud:config.audience, azp:config.presenter, ...extra })
      .setIssuedAt().setProtectedHeader({alg:"RS256"}).sign(privateKey)
  }
  function exchange(n: string, token: string) {
    const proof = sign("sha256", new TextEncoder().encode("ams-login-v1:" + n + ":" + token), phone.privateKey).toString("base64")
    return api.exchange(n, token, proof)
  }
  return { api: {...api, exchange, raw: api.exchange}, nonce, issue, store, ttl, vault }
}
test("mobile sessions bind the verified Google subject and redeem a challenge only once", async () => {
  const { api, nonce, issue, store, ttl, vault } = await fixture()
  const token = await issue()
  const other = generateKeyPairSync("ec", {namedCurve:"prime256v1"})
  const proof = sign("sha256", new TextEncoder().encode("ams-login-v1:" + nonce + ":" + token), other.privateKey).toString("base64")
  assert.equal(await api.raw(nonce,token,proof),null)
  assert.equal(await api.raw(nonce,token,""),null)
  const results = await Promise.all([api.exchange(nonce,token),api.exchange(nonce,token)])
  assert.equal(results.filter(Boolean).length,1)
  const session = results.find(Boolean)!
  assert.equal(session.expiresIn, lifetime)
  assert.deepEqual(ttl,[180,900])
  assert.equal((await api.authenticate(session.token))?.subject,config.subject)
  assert.equal((await api.authenticate(session.token))?.kind,"customer")
  assert.ok(![...store.keys()].some(k=>k.includes(session.token)))
  assert.equal(await mobileOwner({...config,scope:"different"},vault).authenticate(session.token),null)
  assert.equal(await api.allowed("exchange"),false)
  await api.logout(session.token)
  assert.equal(await api.authenticate(session.token),null)
})
test("mobile login rejects incorrect claims, signatures, expiry and missing challenges",async()=>{
  const { api, nonce, issue, store } = await fixture()
  for (const extra of [{azp:"different"},{aud:"different"},{email_verified:false},{sub:"other"},
    {email:"other@example.test"},{nonce:"other"},{iss:"unknown"},{exp:1}]) {
    assert.equal(await api.exchange(nonce, await issue(extra)),null)
  }
  const other = await fixture()
  assert.equal(await api.exchange(nonce,await other.issue({nonce})),null)
  store.clear()
  assert.equal(await api.exchange(nonce,await issue()),null)
  assert.equal(await mobilePrincipal(new Request("https://example.test",{headers:{cookie:"other=x"}})),null)
})
test("all live agents and only live agents map to bounded execution briefs",()=>{
  assert.deepEqual(mobileCatalog.map(a=>a.slug).sort(),agents.filter(a=>a.status==="live").map(a=>a.slug).sort())
  assert.equal(mobileCatalog.length,7)
  for (const a of mobileCatalog) {
    const fields: Record<string,string> = {}
    const props = a.form.properties as Record<string,{ enum?:string[]; maxLength?:number }>
    for(const [k,rule] of Object.entries(props)) fields[k]=rule.enum?.[0]??"Example"
    const input = mobileBrief({agent:a.slug,fields}) as {goal:string;audience:string}
    assert.equal(input.audience,"Example")
    assert.ok(input.goal.length>=3 && input.goal.length<=500)
    assert.equal(mobileBrief({agent:a.slug,fields:{...fields,owner:"another"}}),null)
    assert.equal(mobileBrief({agent:a.slug,fields:{}}),null)
  }
  assert.equal(mobileBrief({agent:"__proto__",fields:{}}),null)
})

test("bad enrollment fails before any challenge is stored", async () => {
  const { vault, store } = await fixture()
  store.clear()
  await assert.rejects(mobileOwner({ ...config, device: "invalid" }, vault).challenge())
  assert.equal(store.size, 0)
})

test("native session routes refuse browser requests and fail closed when disabled", async () => {
  const { POST, DELETE } = await import("../app/api/mobile/session/route")
  const url = "https://example.test/api/mobile/session"
  const previous = process.env.AMS_MOBILE_ENABLED
  try {
    process.env.AMS_MOBILE_ENABLED = "false"
    const body = JSON.stringify({action:"challenge"})
    const headers = { "content-type":"application/json", "content-length":String(body.length) }
    const res = await POST(new Request(url, {method:"POST", body, headers}))
    assert.equal(res.status,503)
    assert.equal(res.headers.get("cache-control"),"private, no-store")
    assert.equal((await POST(new Request(url, {method:"POST",body,headers:{...headers,origin:"https://example.test"}}))).status,403)
    assert.equal((await DELETE(new Request(url, {method:"DELETE",headers:{cookie:"other=x"}}))).status,403)
    const { GET } = await import("../app/api/mobile/activity/route")
    assert.equal((await GET(new Request("https://example.test/api/mobile/activity"))).status,401)
  } finally {
    if (previous === undefined) delete process.env.AMS_MOBILE_ENABLED
    else process.env.AMS_MOBILE_ENABLED = previous
  }
})
