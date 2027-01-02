import type { NextRequest } from "next/server"

import { verifyInternalAdminCookie } from "@/app/lib/internal-admin-cookie"
import { isInternalApiAuthorized } from "@/lib/server/internal-api-auth"

export async function authorizeCommanderRequest(request: NextRequest) {
  if (isInternalApiAuthorized(request)) {
    return { ok: true as const, via: "internal_api" as const }
  }

  const secret = process.env.INTERNAL_ADMIN_SECRET?.trim()
  const cookie = request.cookies.get("ams_internal_admin_access")?.value
  if (secret && (await verifyInternalAdminCookie(cookie, secret))) {
    return { ok: true as const, via: "operator_session" as const }
  }

  return { ok: false as const }
}
