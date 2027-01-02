import { NextResponse } from "next/server"

import { isCustomerAuthConfigured } from "@/lib/auth"
import { configuredNextAuthOrigin } from "@/lib/auth-origin"
import { commanderPaymentsCheck } from "@/lib/server/specialist-workers"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const configured = isCustomerAuthConfigured() && Boolean(configuredNextAuthOrigin())
  const payments = commanderPaymentsCheck()
  return NextResponse.json(
    {
      ok: true,
      customerAuth: configured ? "configured" : "not_connected",
      signInPath: "/login?next=/dashboard",
      googleSignInMethod: "system_browser",
      webViewGoogleSignIn: "blocked",
      paymentsPaused: payments.paused,
      paymentsStatus: payments.status,
      note: "Google blocks sign-in inside an embedded Android WebView. AMS Android opens Chrome or the system browser instead.",
    },
    { headers: { "Cache-Control": "no-store" } },
  )
}
