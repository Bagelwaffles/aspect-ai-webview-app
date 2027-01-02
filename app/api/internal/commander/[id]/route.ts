import { NextRequest, NextResponse } from "next/server"

import { isSpecialistId } from "@/lib/specialists/catalog"
import { authorizeCommanderRequest } from "@/lib/server/commander-auth"
import {
  getCommanderActivitySnapshot,
  refreshCommanderActivity,
} from "@/lib/server/commander-activity"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

type RouteContext = {
  params: Promise<{ id: string }>
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  })
}

export async function GET(request: NextRequest, context: RouteContext) {
  if (!(await authorizeCommanderRequest(request)).ok) {
    return json({ ok: false, code: "COMMANDER_AUTH_REQUIRED" }, 401)
  }

  const { id } = await context.params
  if (!isSpecialistId(id)) {
    return json({ ok: false, code: "UNKNOWN_SPECIALIST" }, 404)
  }

  const snapshot = await getCommanderActivitySnapshot()
  const report = snapshot.reports.find((item) => item.agent === id)
  return json({ ok: true, schemaVersion: snapshot.schemaVersion, checkedAt: snapshot.checkedAt, report })
}

export async function POST(request: NextRequest, context: RouteContext) {
  if (!(await authorizeCommanderRequest(request)).ok) {
    return json({ ok: false, code: "COMMANDER_AUTH_REQUIRED" }, 401)
  }

  const { id } = await context.params
  if (!isSpecialistId(id)) {
    return json({ ok: false, code: "UNKNOWN_SPECIALIST" }, 404)
  }

  const refreshed = await refreshCommanderActivity({}, [id])
  const report = refreshed.snapshot.reports.find((item) => item.agent === id)
  return json({
    ok: true,
    ran: id,
    executionPerformed: true,
    mutationPerformed: false,
    report,
  })
}
