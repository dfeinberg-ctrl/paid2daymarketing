import Link from "next/link";
import { PageHeader, SampleNote } from "@/components/ui";
import { ALERTS, CONNECTORS, SENDBACKS, SENDBACK_CLASS, SEVERITY_CLASS } from "./data";

const mu: React.CSSProperties = { fontSize: 13, color: "var(--ink-2)", marginTop: 2 };
const stat: React.CSSProperties = { background: "#F8FAFC", border: "1px solid var(--line)", borderRadius: 10, padding: 14 };
const big: React.CSSProperties = { fontSize: 26, fontWeight: 700, margin: "4px 0 2px" };
const swatch = (background: string): React.CSSProperties => ({
  display: "inline-block", width: 10, height: 10, borderRadius: 2, marginRight: 6, background,
});

function Stat({ label, value, sub, color }: { label: string; value: string; sub: string; color?: string }) {
  return (
    <div style={stat}>
      <div style={mu}>{label}</div>
      <div style={{ ...big, color }}>{value}</div>
      <div style={mu}>{sub}</div>
    </div>
  );
}

export default function HealthPage() {
  return (
    <>
      <PageHeader
        title="Alerts & data health"
        subtitle="Can we trust today's numbers, and what needs attention – checked 14 Dec, 6:00am"
      >
        <span className="badge b-bad">2 critical</span>
        <span className="badge b-warn">3 warnings</span>
        <span className="badge b-good">1 info</span>
      </PageHeader>
      <SampleNote href="/health" />

      <section className="card" aria-labelledby="al-h">
        <h2 id="al-h">Alerts</h2>
        <p className="sub">Newest first. Budget changes from an alert still need human approval.</p>
        <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {ALERTS.map((a, i) => (
            <li
              key={a.title}
              style={{
                display: "flex", flexWrap: "wrap", alignItems: "center", gap: "12px 16px", padding: "14px 0",
                borderTop: i ? "1px solid var(--line)" : "none", fontSize: 14,
              }}
            >
              <span className={`badge ${SEVERITY_CLASS[a.sev]}`} style={{ minWidth: 64, textAlign: "center" }}>{a.sev}</span>
              <div style={{ flex: "1 1 320px" }}>
                <div style={{ fontWeight: 600 }}>{a.title}</div>
                <div style={mu}>{a.detail}</div>
              </div>
              {a.href ? (
                <Link className="pill" href={a.href} style={{ minHeight: 44 }}>{a.action}</Link>
              ) : (
                <button className="pill" type="button" disabled title="Sample screen: no live changes" style={{ minHeight: 44 }}>
                  {a.action}
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className="card" aria-labelledby="cn-h">
        <h2 id="cn-h">Connector status</h2>
        <p className="sub">Spend reconciliation compares each platform&apos;s own UI with our data store. Over 2% difference is flagged.</p>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Source</th>
                <th scope="col" className="l">Method</th>
                <th scope="col">Last sync</th>
                <th scope="col">Rows synced</th>
                <th scope="col" className="l">Freshness</th>
                <th scope="col">Spend in platform UI</th>
                <th scope="col">Spend in data store</th>
                <th scope="col">Difference</th>
              </tr>
            </thead>
            <tbody>
              {CONNECTORS.map((c) => (
                <tr key={c.source}>
                  <th scope="row">{c.source}</th>
                  <td className="l">{c.method}</td>
                  <td>{c.lastSync}</td>
                  <td>{c.rows}</td>
                  <td className="l">
                    <span className={`badge ${c.stale ? "b-warn" : "b-good"}`}>{c.stale ?? "Fresh"}</span>
                  </td>
                  <td>{c.ui}</td>
                  <td>{c.store}</td>
                  <td style={c.flagged ? { color: "#7C2D12", fontWeight: 700 } : undefined}>{c.diff}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid2">
        <section className="card" aria-labelledby="at-h">
          <h2 id="at-h">Attribution quality</h2>
          <p className="sub">How the 1,875 funded borrowers were tied to a source</p>
          <div role="img" aria-label="61% deterministic, 27% modelled, 12% unattributed" style={{ display: "flex", height: 28, borderRadius: 6, overflow: "hidden" }}>
            <div style={{ width: "61%", background: "#1D4ED8" }} />
            <div style={{ width: "27%", background: "#93C5FD" }} />
            <div style={{ width: "12%", background: "#CBD5E1" }} />
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 16, marginTop: 10, fontSize: 13 }}>
            <span><span style={swatch("#1D4ED8")} /><b>61%</b> deterministic</span>
            <span><span style={swatch("#93C5FD")} /><b>27%</b> modelled</span>
            <span><span style={swatch("#CBD5E1")} /><b>12%</b> unattributed</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginTop: 18 }}>
            <Stat label="iOS tracking opt-in" value="35%" sub="Rest modelled via SKAdNetwork" />
            <Stat label="Web click-ID capture" value="94%" sub="gclid / fbclid / ttclid kept to sign-up" />
          </div>
        </section>
        <section className="card" aria-labelledby="fr-h">
          <h2 id="fr-h">Fraud &amp; quality</h2>
          <p className="sub">Last 30 days, before spend is credited to a source</p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
            <Stat label="Suspicious installs blocked" value="312" sub="2.6% of downloads" />
            <Stat label="Duplicate devices" value="47" sub="Same device, 2+ accounts" />
            <Stat label="Sign-ups from flagged IPs" value="23" sub="VPN / data-centre ranges" />
            <Stat label="Affiliate sources on watch" value="2" sub="Source X, source K" color="#78350F" />
          </div>
        </section>
      </div>

      <section className="card" aria-labelledby="sb-h">
        <h2 id="sb-h">&lsquo;Funded&rsquo; send-back health</h2>
        <p className="sub">
          Funded events and their value (A$50 in 90-day fees) sent back so each platform optimises for borrowers,
          not installs
        </p>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Platform</th>
                <th scope="col">Events sent</th>
                <th scope="col">Accepted</th>
                <th scope="col">Match quality</th>
                <th scope="col" className="l">Last error</th>
                <th scope="col" className="l">Status</th>
              </tr>
            </thead>
            <tbody>
              {SENDBACKS.map((s) => (
                <tr key={s.platform}>
                  <th scope="row">{s.platform}</th>
                  <td>{s.sent}</td>
                  <td>{s.accepted}</td>
                  <td>{s.match}</td>
                  <td className="l" style={{ whiteSpace: "normal" }}>{s.error}</td>
                  <td className="l"><span className={`badge ${SENDBACK_CLASS[s.status]}`}>{s.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
