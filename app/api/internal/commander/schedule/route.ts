import { NextRequest, NextResponse } from "next/server"

import { authorizeMonitoringCron } from "@/lib/server/backend-monitoring"
import { authorizeCommanderRequest } from "@/lib/server/commander-auth"
import { runDueCommanderChecks } from "@/lib/server/commander-activity"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"
export const maxDuration = 60

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  })
}

async function authorized(request: NextRequest) {
  if (authorizeMonitoringCron(request.headers.get("authorization"))) return true
  return (await authorizeCommanderRequest(request)).ok
}

export async function GET(request: NextRequest) {
  if (!(await authorized(request))) {
    return json({ ok: false, code: "COMMANDER_AUTH_REQUIRED" }, 401)
  }

  const result = await runDueCommanderChecks()
  return json({
    ok: true,
    schedulingEnabled: result.enabled,
    ran: result.ran,
    executionPerformed: result.enabled && result.ran.length > 0,
    mutationPerformed: false,
    ...result.snapshot,
  })
}

export async function POST(request: NextRequest) {
  return GET(request)
}
