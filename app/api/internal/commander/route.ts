import { NextRequest, NextResponse } from "next/server"

import { authorizeCommanderRequest } from "@/lib/server/commander-auth"
import {
  getCommanderActivitySnapshot,
  refreshCommanderActivity,
} from "@/lib/server/commander-activity"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  })
}

export async function GET(request: NextRequest) {
  if (!(await authorizeCommanderRequest(request)).ok) {
    return json({ ok: false, code: "COMMANDER_AUTH_REQUIRED" }, 401)
  }

  const snapshot = await getCommanderActivitySnapshot()
  return json({ ok: true, ...snapshot })
}

export async function POST(request: NextRequest) {
  if (!(await authorizeCommanderRequest(request)).ok) {
    return json({ ok: false, code: "COMMANDER_AUTH_REQUIRED" }, 401)
  }

  const refreshed = await refreshCommanderActivity()
  return json({
    ok: true,
    ran: "all",
    executionPerformed: true,
    mutationPerformed: false,
    ...refreshed.snapshot,
  })
}
