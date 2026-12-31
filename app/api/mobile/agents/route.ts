import { agents as inventory } from "@/app/agents/agentCatalog"
import { mobilePrincipal } from "@/lib/server/mobile-owner"
import { mobileCatalog } from "@/lib/server/mobile-agents"
import { getEntitlementSnapshot, snapshotHasAgentAccess } from "@/lib/server/entitlements"
import { getContentAgentProviderDisclosure, isContentAgentProviderConfigured } from "@/lib/server/content-agent"
export const dynamic = "force-dynamic"
export const runtime = "nodejs"

export async function GET(request: Request) {
  const headers = { "Cache-Control": "private, no-store" }
  const user = await mobilePrincipal(request)
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401, headers })
  try {
    const account = await getEntitlementSnapshot(user.subject)
    return Response.json({
      inventory: inventory.map(({ slug, name, status, statusReason }) => ({ slug, name, status, statusReason })),
      agents: mobileCatalog, credits: account.totalCredits, plan: account.plan,
      entitled: snapshotHasAgentAccess(account, "content"),
      configured: isContentAgentProviderConfigured(), provider: getContentAgentProviderDisclosure(),
    }, { headers })
  } catch {
    return Response.json({ error: "Could not check agent access." }, { status: 503, headers })
  }
}
