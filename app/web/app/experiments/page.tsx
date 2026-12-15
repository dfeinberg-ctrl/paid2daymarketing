import { Kpi, PageHeader, SampleNote } from "@/components/ui";
import { GEO_ON, GEO_PAUSED, NEXT_TESTS, STATUS_STYLE, TESTS } from "./data";

const range: React.CSSProperties = { fontWeight: 400, fontSize: 12, color: "var(--ink-2)" };
const tile: React.CSSProperties = { border: "1px solid var(--line)", borderRadius: 10, padding: 12 };
const tileLabel: React.CSSProperties = { fontSize: 12, fontWeight: 600, color: "var(--ink-2)" };

export default function ExperimentsPage() {
  return (
    <>
      <PageHeader
        title="Experiments"
        subtitle="The test log that proves what really works – measured in funded borrowers, beyond what ad platforms claim"
      >
        {/* Sample screen: there is no test log to add to or filter yet. */}
        <button className="pill" type="button" disabled style={{ minHeight: 44, background: "var(--ink)", color: "#fff", borderColor: "var(--ink)" }}>
          New test
        </button>
        <button className="pill" type="button" disabled style={{ minHeight: 44 }}>
          Completed (3)
        </button>
      </PageHeader>
      <SampleNote href="/experiments" />

      <div className="kpis">
        <Kpi label="Running" value="3 tests" sub="2 creative · 1 bid strategy" />
        <Kpi hero label="Ready to ship" value="Bank screen" sub="≈ +155 funded a month, no extra spend" />
        <Kpi label="Meta, true cost per funded" value="≈ A$73" sub="vs A$55.88 Meta reports" />
      </div>

      <section className="card" aria-labelledby="run-h">
        <h2 id="run-h">Tests this month</h2>
        <p className="sub">Ranges are 90% intervals. A decision is made only once the sample and the 2-week minimum are both met.</p>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Test</th>
                <th scope="col" className="l">Type</th>
                <th scope="col" className="l">Metric</th>
                <th scope="col" className="l">Status</th>
                <th scope="col">Days in</th>
                <th scope="col">Sample vs needed</th>
                <th scope="col">Current result</th>
                <th scope="col" className="l">Decision</th>
              </tr>
            </thead>
            <tbody>
              {TESTS.map((t) => (
                <tr key={t.name}>
                  <th scope="row" style={{ whiteSpace: "normal" }}>{t.name}</th>
                  <td className="l">{t.type}</td>
                  <td className="l">{t.metric}</td>
                  <td className="l"><span className="badge" style={STATUS_STYLE[t.status]}>{t.status}</span></td>
                  <td>{t.days}</td>
                  <td>{t.sample}</td>
                  <td style={{ fontWeight: 700 }}>{t.result}<div style={range}>{t.range}</div></td>
                  <td className="l" style={t.decided ? { fontWeight: 600 } : undefined}>{t.decision}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card" aria-labelledby="geo-h">
        <div style={{ fontSize: 12, fontWeight: 600, color: "var(--blue-ink)" }}>FEATURED · INCREMENTALITY</div>
        <h2 id="geo-h" style={{ margin: "4px 0 14px" }}>
          Meta geo holdout: how many of Meta&apos;s funded borrowers would have come anyway?
        </h2>
        <p className="sub">
          Meta was paused in 2 SA4 regions (Newcastle and Lake Macquarie; Geelong) for 4 weeks and kept running
          in 2 matched control regions (Illawarra; Bendigo). Regions were matched on 8 weeks of funded per 100k
          adults, age mix and SEIFA decile.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 24, alignItems: "start" }}>
          <svg
            role="img"
            aria-label="Cumulative funded borrowers per 100,000 adults over 4 weeks. Control regions with Meta on reach 48.0; holdout regions with Meta paused reach 32.4, about 32% lower."
            viewBox="0 0 640 230"
            style={{ width: "100%", height: "auto", fontFamily: "Inter, sans-serif" }}
          >
            <g stroke="#E5E7EB" strokeWidth="1">
              {[20, 54, 88, 122, 156].map((y) => <line key={y} x1="48" y1={y} x2="528" y2={y} />)}
            </g>
            <line x1="48" y1="190" x2="528" y2="190" stroke="#94A3B8" strokeWidth="1" />
            <g fontSize="12" fill="#475569" textAnchor="end">
              {[0, 10, 20, 30, 40, 50].map((v) => <text key={v} x="40" y={194 - v * 3.4}>{v}</text>)}
            </g>
            <g fontSize="12" fill="#475569" textAnchor="middle">
              {["Start", "Wk 1", "Wk 2", "Wk 3", "Wk 4"].map((w, i) => <text key={w} x={48 + i * 120} y="210">{w}</text>)}
            </g>
            <polyline points={GEO_ON} fill="none" stroke="#1D4ED8" strokeWidth="2.5" />
            <polyline points={GEO_PAUSED} fill="none" stroke="#D97706" strokeWidth="2.5" strokeDasharray="6 4" />
            <circle cx="528" cy="26.8" r="4" fill="#1D4ED8" />
            <circle cx="528" cy="79.8" r="4" fill="#D97706" />
            <text x="538" y="24" fontSize="12" fontWeight="600" fill="#1E3A8A">Meta on</text>
            <text x="538" y="40" fontSize="12" fill="#0F172A">48.0</text>
            <text x="538" y="77" fontSize="12" fontWeight="600" fill="#78350F">Meta paused</text>
            <text x="538" y="93" fontSize="12" fill="#0F172A">32.4</text>
            <text x="48" y="228" fontSize="11" fill="#475569">Cumulative funded per 100k adults</text>
          </svg>
          <div style={{ fontSize: 14, lineHeight: 1.6 }}>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 12, marginBottom: 14 }}>
              <div style={tile}>
                <div style={tileLabel}>Meta claimed</div>
                <div style={{ fontSize: 22, fontWeight: 700 }}>797 funded</div>
                <div style={{ fontSize: 12, color: "var(--ink-2)" }}>A$55.88 per funded</div>
              </div>
              <div style={tile}>
                <div style={tileLabel}>Truly incremental</div>
                <div style={{ fontSize: 22, fontWeight: 700 }}>~610 funded</div>
                <div style={{ fontSize: 12, color: "var(--ink-2)" }}>range 540–680 · 77% of claimed</div>
              </div>
              <div style={{ ...tile, borderColor: "#FEF3C7", background: "#FEF3C7", color: "#78350F" }}>
                <div style={{ ...tileLabel, color: "#78350F" }}>True cost per funded</div>
                <div style={{ fontSize: 22, fontWeight: 700 }}>≈ A$73</div>
                <div style={{ fontSize: 12 }}>A$66–82 · over the A$59.67 allowance</div>
              </div>
            </div>
            <p style={{ margin: "0 0 8px" }}>
              Where Meta was paused, funded borrowers per 100k adults ran 32% lower. Applied nationally, Meta drove
              about 32.5% of all 1,875 funded: ~610. Meta claimed 797, so about 190 would have found us anyway
              (search, app store, word of mouth).
            </p>
            <p style={{ margin: 0 }}>
              <strong>Decision:</strong> hold Meta at 42% of budget, don&apos;t scale it. The planner now uses A$73
              for Meta&apos;s marginal cost. Re-run in Q2 with 3 regions a side to narrow the range.
            </p>
          </div>
        </div>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(380px, 1fr))", gap: 16, alignItems: "start" }}>
        <section className="card" aria-labelledby="bank-h">
          <h2 id="bank-h">Onboarding test: &ldquo;why we need your bank&rdquo; screen</h2>
          <p className="sub">
            Variant adds one screen before bank connect: read-only access, what we check (pay dates, regular
            bills), and that we never see passwords.
          </p>
          <div style={{ fontSize: 13, display: "flex", flexDirection: "column", gap: 12 }}>
            {[
              { label: "Control · straight to bank connect", pct: 65.0, n: "1,391", color: "#94A3B8" },
              { label: "Variant · “why we need your bank”", pct: 70.4, n: "1,507", color: "var(--blue)" },
            ].map((a) => (
              <div key={a.label}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span>{a.label}</span>
                  <strong>{a.pct.toFixed(1)}%</strong>
                </div>
                <div style={{ background: "#F1F5F9", borderRadius: 4, height: 14 }}>
                  <div style={{ width: `${a.pct}%`, height: 14, background: a.color, borderRadius: 4 }} />
                </div>
                <div style={{ color: "var(--ink-2)", marginTop: 2 }}>{a.n} of 2,140 signed up</div>
              </div>
            ))}
          </div>
          <p style={{ margin: "16px 0 0", fontSize: 14, lineHeight: 1.6 }}>
            <strong>+5.4 points</strong> (90% range +3.1 to +7.7), more than 99% confidence the variant is better.
            Guardrails held: approval rate 57% vs 56%, no change in arrears flags. At current sign-ups that is ≈
            +155 funded a month, taking blended cost per funded from A$56.56 to about A$52.
          </p>
        </section>
        <section className="card" aria-labelledby="rules-h">
          <h2 id="rules-h">Rules</h2>
          <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14, lineHeight: 1.6, display: "flex", flexDirection: "column", gap: 8 }}>
            <li><strong>Pre-register the success metric</strong> and the decision rule before launch. They lock on day 1.</li>
            <li><strong>Minimum sample:</strong> 60 funded per arm for cost-per-funded tests, 1,500 sign-ups per arm for onboarding rates, 2 matched regions a side for holdouts.</li>
            <li><strong>2-week minimum</strong>, covering one full fortnightly pay cycle, even if the result looks clear sooner.</li>
            <li><strong>One change at a time</strong> per channel and audience. No budget or bid edits to test cells mid-test.</li>
            <li><strong>Report a range, not a point.</strong> Ship only if the guardrails hold: arrears under 3%, no rise in hardship requests.</li>
          </ol>
        </section>
      </div>

      <section className="card" aria-labelledby="next-h">
        <h2 id="next-h">Next tests, ranked by expected value</h2>
        <p className="sub">Expected value = chance it wins × monthly gain (saved spend or extra 90-day fees) if it does.</p>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Rank</th>
                <th scope="col" className="l">Test</th>
                <th scope="col" className="l">Hypothesis</th>
                <th scope="col">Expected value a month</th>
                <th scope="col">Time to answer</th>
                <th scope="col" className="l">Effort</th>
              </tr>
            </thead>
            <tbody>
              {NEXT_TESTS.map((t, i) => (
                <tr key={t.test}>
                  <td className="l">{i + 1}</td>
                  <th scope="row" style={{ whiteSpace: "normal" }}>{t.test}</th>
                  <td className="l" style={{ whiteSpace: "normal" }}>{t.hypothesis}</td>
                  <td style={{ fontWeight: 700 }}>{t.value}</td>
                  <td>{t.time}</td>
                  <td className="l">{t.effort}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
