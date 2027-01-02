import Link from "next/link"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { Bot, Gauge, ShieldCheck } from "lucide-react"

import { verifyInternalAdminCookie } from "@/app/lib/internal-admin-cookie"
import { persistCommanderSnapshot } from "@/lib/server/commander-activity"
import { getCommanderSnapshot } from "@/lib/server/specialist-workers"

import styles from "../dashboard.module.css"

export const dynamic = "force-dynamic"

function connectionClass(state: string) {
  return state === "connected" ? styles.good : styles.warn
}

function paymentsClass(status: string) {
  return status === "PAUSED" ? styles.good : styles.warn
}

export default async function CommanderDashboardPage() {
  const cookieStore = await cookies()
  const adminAccess = cookieStore.get("ams_internal_admin_access")?.value
  const expectedSecret = process.env.INTERNAL_ADMIN_SECRET?.trim()
  const adminSession = expectedSecret
    ? await verifyInternalAdminCookie(adminAccess, expectedSecret)
    : null

  if (!adminSession?.email) {
    redirect("/admin/login?next=/dashboard/commander")
  }

  const snapshot = await getCommanderSnapshot()
  await persistCommanderSnapshot(snapshot)

  return (
    <main className={styles.shell}>
      <aside className={styles.sidebar}>
        <Link href="/" className={styles.brand} aria-label="Aspect Marketing Solutions home">
          <span className={styles.brandMark}>A</span>
          <span>
            <strong>ASPECT</strong>
            <small>MARKETING SOLUTIONS</small>
          </span>
        </Link>
        <nav className={styles.nav} aria-label="Command center navigation">
          <p>CORE</p>
          <Link href="/dashboard"><Gauge size={18} /> Dashboard</Link>
          <Link className={styles.active} href="/dashboard/commander"><Bot size={18} /> Commander</Link>
          <Link href="/agents"><Bot size={18} /> Agent Network</Link>
        </nav>
        <div className={styles.sideNote}>
          <ShieldCheck size={18} />
          <div>
            <strong>Payments {snapshot.paymentsStatus.toLowerCase()}</strong>
            <span>{snapshot.paymentsReason} These workers report status. They do not open checkout or take payment.</span>
          </div>
        </div>
      </aside>

      <section className={styles.main}>
        <header className={styles.topbar}>
          <div>
            <span className={styles.envBadge}>COMMANDER</span>
            <span className={styles.commit}>8 SPECIALISTS</span>
          </div>
          <div className={styles.userBlock}>
            <span className={styles.avatar}>{adminSession.email.slice(0, 1).toUpperCase()}</span>
            <div>
              <strong>{adminSession.email.split("@")[0]}</strong>
              <small>{adminSession.email}</small>
            </div>
          </div>
        </header>

        <div className={styles.content}>
          <section className={styles.heading}>
            <div>
              <p>AMS COMMANDER</p>
              <h1>Eight specialists. Honest connections.</h1>
              <span>
                Each worker reuses an existing AMS automation. A missing key shows as not connected.
                Nothing here invents revenue, rankings, or completed work.
              </span>
            </div>
            <div className={styles.headingActions}>
              <Link href="/dashboard">Back to dashboard</Link>
              <Link href="/api/internal/commander">Raw commander JSON</Link>
            </div>
          </section>

          <section className={styles.metrics}>
            <article>
              <span>DASHBOARD CONNECTIONS</span>
              <strong>
                {snapshot.dashboardConnections.connected}/{snapshot.dashboardConnections.total}
              </strong>
              <small>Each specialist health check answered this request.</small>
            </article>
            <article>
              <span>PAYMENTS</span>
              <strong className={paymentsClass(snapshot.paymentsStatus)}>{snapshot.paymentsStatus}</strong>
              <small>{snapshot.paymentsReason}</small>
            </article>
            <article>
              <span>COMMANDER</span>
              <strong>{snapshot.commander}</strong>
              <small>Checked {snapshot.checkedAt}</small>
            </article>
            <article>
              <span>EXTERNAL CONNECTIONS</span>
              <strong>
                {snapshot.specialists.filter((item) => item.externalConnection === "connected").length}/8
              </strong>
              <small>External accounts stay not connected until their keys exist.</small>
            </article>
          </section>

          <section className={styles.grid}>
            {snapshot.specialists.map((specialist) => (
              <article className={styles.panel} key={specialist.id}>
                <div className={styles.panelHeader}>
                  <div>
                    <p>SPECIALIST {specialist.number}</p>
                    <h2>{specialist.name}</h2>
                  </div>
                  <Bot size={22} />
                </div>
                <div className={styles.statusList}>
                  <div>
                    <span className={connectionClass(specialist.dashboardConnection)} />
                    <strong>Dashboard</strong>
                    <small>{specialist.dashboardConnection === "connected" ? "Connected" : "Not connected"}</small>
                  </div>
                  <div>
                    <span className={connectionClass(specialist.externalConnection)} />
                    <strong>External account</strong>
                    <small>{specialist.externalConnection === "connected" ? "Connected" : "Not connected"}</small>
                  </div>
                </div>
                <p style={{ color: "#c5cad6", fontSize: 13, lineHeight: 1.5 }}>{specialist.summary}</p>
                <p style={{ color: "#8d94a5", fontSize: 12 }}>{specialist.job}</p>
                <ul style={{ color: "#8d94a5", fontSize: 12, paddingLeft: 18 }}>
                  {specialist.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
                <small style={{ color: "#707788" }}>
                  Reused: {specialist.reusedAutomations.join(" · ")}
                </small>
              </article>
            ))}
          </section>
        </div>
      </section>
    </main>
  )
}
