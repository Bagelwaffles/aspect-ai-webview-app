import { createHash, randomBytes, verify, createPublicKey } from "node:crypto"
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose"
import { Redis } from "@upstash/redis"
import { configuredOperatorOwnerEmail } from "../operator-owner"
import type { CustomerApiPrincipal } from "./customer-api-auth"

const googleKeys = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"))
const digest = (s: string) => createHash("sha256").update(s).digest("hex")
const random = () => randomBytes(32).toString("base64url")
const opaque = /^[\w-]{43}$/
export const lifetime = 900
export type Config = { device: string; audience: string; presenter: string; email: string; subject: string; scope: string }
export interface Vault {
  put(key: string, data: string, seconds: number): Promise<void>
  read(key: string): Promise<string | null>
  remove(key: string): Promise<number>
  count(key: string): Promise<number>
}
function enrollment(device: string) {
  const phone = createPublicKey({ key: Buffer.from(device, "base64"), format: "der", type: "spki" })
  if (phone.asymmetricKeyType !== "ec" || phone.asymmetricKeyDetails?.namedCurve !== "prime256v1") {
    throw new Error("Invalid phone enrollment")
  }
  const spki = phone.export({ format: "der", type: "spki" })
  return { phone, spki }
}

export function mobileOwner(config: Config, vault: Vault, keys: JWTVerifyGetKey = googleKeys) {
  const prefix = "ams:mobile:v1:" + digest(JSON.stringify(config)) + ":"
  const key = (type: string, value: string) => prefix + type + ":" + digest(value)
  return {
    async allowed(operation: "exchange" | "challenge") {
      return (await vault.count(prefix + operation + ":" + Math.floor(Date.now() / 60000))) <= 40
    },
    async challenge() {
      const { spki } = enrollment(config.device)
      const nonce = random()
      const fingerprint = createHash("sha256").update(nonce).update(Uint8Array.from(spki)).digest("base64url")
      await vault.put(key("nonce", nonce), "pending", 180)
      return { nonce, clientId: config.audience, deviceFingerprint: fingerprint }
    },
    async exchange(nonce: string, idToken: string, proof: string) {
      if (!opaque.test(nonce) || idToken.length > 8192) return null
      try {
        const { phone } = enrollment(config.device)
        if (!verify("sha256", new TextEncoder().encode("ams-login-v1:" + nonce + ":" + idToken), phone, Uint8Array.from(Buffer.from(proof, "base64")))) return null
      } catch { return null }
      const challengeKey = key("nonce", nonce)
      if (await vault.read(challengeKey) !== "pending") return null
      const { payload } = await jwtVerify(idToken, keys, {
        issuer: ["accounts.google.com", "https://accounts.google.com"],
        audience: config.audience, algorithms: ["RS256"], maxTokenAge: "3m",
        requiredClaims: ["exp", "sub", "iat", "nonce", "email", "email_verified", "azp"],
        clockTolerance: 5,
      }).catch(() => ({ payload: null }))
      if (!payload || payload.nonce !== nonce || payload.azp !== config.presenter ||
          payload.email_verified !== true || typeof payload.email !== "string" ||
          payload.email.trim().toLowerCase() !== config.email ||
          typeof payload.sub !== "string" || !payload.sub ||
          "customer:google:" + digest("google\u0000" + payload.sub) !== config.subject) return null
      // DEL is atomic. Two valid requests cannot both redeem one challenge.
      if (await vault.remove(challengeKey) !== 1) return null
      const token = random()
      await vault.put(key("session", token), "active", lifetime)
      return { token, expiresIn: lifetime }
    },
    async authenticate(token: string): Promise<CustomerApiPrincipal | null> {
      if (!opaque.test(token) || await vault.read(key("session", token)) !== "active") return null
      return { kind: "customer", subject: config.subject, email: config.email, billingEmail: config.email }
    },
    async logout(token: string) {
      if (opaque.test(token)) await vault.remove(key("session", token))
    },
  }
}

export function configuredMobile() {
  const e = process.env
  const email = configuredOperatorOwnerEmail()
  const device = e.AMS_MOBILE_DEVICE_PUBLIC_KEY?.trim()
  const audience = e.GOOGLE_CLIENT_ID?.trim()
  const presenter = e.AMS_MOBILE_ANDROID_CLIENT_ID?.trim()
  const subject = e.AMS_MOBILE_OWNER_SUBJECT?.trim()
  const url = e.AMS_MOBILE_REDIS_REST_URL?.trim()
  const token = e.AMS_MOBILE_REDIS_REST_TOKEN?.trim()
  if (e.AMS_MOBILE_ENABLED !== "true" || !device || !email || !audience || !presenter ||
      !subject || !/^customer:google:[0-9a-f]{64}$/.test(subject) ||
      !url?.startsWith("https://") || !token) return null
  const redis = new Redis({ url, token, retry: false })
  const scope = [e.VERCEL_ENV, e.VERCEL_URL, e.NEXTAUTH_URL].join("|")
  return mobileOwner({ device, email, audience, presenter, subject, scope }, {
    async put(key, data, seconds) {
      const result = await redis.set(key, data, { ex: seconds, nx: true })
      if (result !== "OK") throw new Error("Session store unavailable")
    },
    read: key => redis.get<string>(key),
    remove: key => redis.del(key),
    count: key => redis.eval<number[], number>(
      "local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],120) end; return n",
      [key], []),
  })
}
export async function mobilePrincipal(request: Request) {
  // Never mix an app token with someone else's browser session.
  if (request.headers.has("cookie") || request.headers.has("origin")) return null
  try {
    const service = configuredMobile()
    return service ? await service.authenticate(request.headers.get("x-ams-mobile-session") ?? "") : null
  } catch { return null }
}
