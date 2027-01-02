import { configuredMobile } from "@/lib/server/mobile-owner"
import { z } from "zod"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
const reply = (data: unknown, status = 200) => Response.json(data, {
  status, headers: { "Cache-Control": "private, no-store" },
})
const unavailable = () => reply({ error: "Mobile sign-in is not enabled or configured on this server." }, 503)
const interrupted = () => reply({ error: "The pairing or session service is unavailable. Try again later." }, 503)
const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("challenge") }).strict(),
  z.object({ action: z.literal("exchange"), nonce: z.string().length(43), proof: z.string().min(88).max(104), idToken: z.string().min(1).max(8192) }).strict(),
])
export async function POST(request: Request) {
  if (request.headers.has("origin") || request.headers.has("cookie") ||
      request.headers.get("content-type")?.split(";")[0] !== "application/json") return reply({error:"Native app required"}, 403)
  const length = Number(request.headers.get("content-length"))
  if (!Number.isSafeInteger(length) || length < 1 || length > 9000) return reply({error:"Invalid request size"}, 400)
  try {
    const service = configuredMobile()
    if (!service) return unavailable()
    const parsed = input.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return reply({ error: "Invalid sign-in request" }, 400)
    const data = parsed.data
    if (!await service.allowed(data.action)) return reply({error:"Please wait a minute and try again."}, 429)
    if (data.action === "challenge") return reply(await service.challenge())
    const session = await service.exchange(data.nonce, data.idToken, data.proof)
    return session ? reply(session) : reply({ error: "Owner verification failed. Check the Google account and Android client registration." }, 401)
  } catch { return interrupted() }
}
export async function DELETE(request: Request) {
  if (request.headers.has("origin") || request.headers.has("cookie")) return reply({ error: "Native app required" }, 403)
  try {
    const service = configuredMobile()
    if (!service) return unavailable()
    await service.logout(request.headers.get("x-ams-mobile-session") ?? "")
    return reply({ ok: true })
  } catch { return interrupted() }
}
