import { NextRequest, NextResponse } from "next/server"

import { isSpecialistId } from "@/lib/specialists/catalog"
import { authorizeCommanderRequest } from "@/lib/server/commander-auth"
import { runSpecialist } from "@/lib/server/specialist-workers"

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

  const specialist = await runSpecialist(id)
  return json({ ok: true, specialist })
}

export async function POST(request: NextRequest, context: RouteContext) {
  return GET(request, context)
}
