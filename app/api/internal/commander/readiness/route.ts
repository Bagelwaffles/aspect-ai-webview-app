import { NextRequest, NextResponse } from "next/server"

import { authorizeCommanderRequest } from "@/lib/server/commander-auth"
import { getProtectedProviderReadiness } from "@/lib/server/commander-activity"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET(request: NextRequest) {
  if (!(await authorizeCommanderRequest(request)).ok) {
    return NextResponse.json(
      { ok: false, code: "COMMANDER_AUTH_REQUIRED" },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    )
  }

  const providers = await getProtectedProviderReadiness()
  return NextResponse.json(
    { ok: true, providers },
    { headers: { "Cache-Control": "no-store" } },
  )
}
