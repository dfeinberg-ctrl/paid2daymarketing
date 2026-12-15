import { retentionView, type CurvePoint } from "@/lib/queries/retention";
import { toMonth } from "@/lib/period";
import { aud0, aud2, dec1, int, pct } from "@/lib/format";
import { FakeDataNote, Kpi, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const ARREARS_LIMIT = 0.03;
const MIN_FUNDED = 50; // under 50 funded is directional only (CLAUDE.md rule 2)
const label = (d: string) => toMonth(d.slice(0, 7)).label;
const short = (d: string) => label(d).replace(/ \d{4}$/, "").slice(0, 3);
const LINE = ["#0F172A", "#1D4ED8", "#64748B"];
const Sample = () => <span className="badge b-grey" style={{ marginLeft: 6 }}>sample</span>;

/** Share of each cohort borrowing in months 1+ after their first advance. */
function Curve({ points }: { points: CurvePoint[] }) {
  const cohorts = [...new Set(points.map((p) => p.cohort_month))].sort().reverse();
  const maxM = Math.max(...points.map((p) => p.month_number), 1);
  const top = Math.max(0.1, Math.ceil(Math.max(...points.map((p) => p.share)) * 10) / 10);
  const x = (m: number) => 60 + ((m - 1) * 540) / Math.max(maxM - 1, 1);
  const y = (s: number) => 240 - (s / top) * 220;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * top);
  const desc = cohorts
    .map((c) => `${label(c)}: ${points.filter((p) => p.cohort_month === c).map((p) => pct(p.share, 0)).join(", ")}`)
    .join(". ");
  return (
    <svg role="img" aria-label={`Retention by cohort, months 1 to ${maxM}. ${desc}`} viewBox="0 0 680 300" style={{ width: "100%", maxWidth: 760, height: "auto", display: "block" }}>
      <g stroke="#E5E7EB">
        {ticks.slice(1).map((t) => <line key={t} x1="60" x2="600" y1={y(t)} y2={y(t)} />)}
      </g>
      <line x1="60" x2="600" y1="240" y2="240" stroke="#94A3B8" />
      <g fontFamily="Inter, sans-serif" fontSize="12" fill="#475569" textAnchor="end">
        {ticks.map((t) => <text key={t} x="52" y={y(t) + 4}>{pct(t, 0)}</text>)}
      </g>
      <g fontFamily="Inter, sans-serif" fontSize="12" fill="#475569" textAnchor="middle">
        {Array.from({ length: maxM }, (_, i) => <text key={i} x={x(i + 1)} y="260">M{i + 1}</text>)}
        <text x="330" y="290" fontWeight="600">Months since first advance</text>
      </g>
      <text x="14" y="130" transform="rotate(-90 14 130)" fontFamily="Inter, sans-serif" fontSize="12" fontWeight="600" fill="#475569" textAnchor="middle">
        % of cohort borrowing
      </text>
      {cohorts.map((c, i) => {
        const pts = points.filter((p) => p.cohort_month === c);
        return (
          <g key={c}>
            <polyline points={pts.map((p) => `${x(p.month_number)},${y(p.share)}`).join(" ")} fill="none" stroke={LINE[i % 3]} strokeWidth="2.5" />
            {pts.map((p) => (
              <g key={p.month_number}>
                <circle cx={x(p.month_number)} cy={y(p.share)} r="4" fill={LINE[i % 3]} />
                <text x={x(p.month_number)} y={y(p.share) - 10} fontFamily="Inter, sans-serif" fontSize="12" fontWeight="600" textAnchor="middle" fill={LINE[i % 3]}>
                  {pct(p.share, 0)}
                </text>
              </g>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

const PROGRAMS = [
  ["First-advance nudge", "Live", "Push + email · approved but no advance yet", "523", "31%", "Took a first advance within 7 days"],
  ["Repeat reminder before payday", "Live", "SMS + push · 2 days before payday, repaid in full", "2,410", "38%", "Advance taken in the same pay cycle"],
  ["Lapsed win-back", "Testing", "Email + push · no advance in 60+ days", "271", "12%", "312 lapsed, 41 excluded by guardrail · A/B on subject line"],
  ["Budgeting feature engagement", "Live", "Push + email · active borrowers not using budgets", "1,879", "22%", "Set up a budget or savings goal within 14 days"],
];

export default async function RetentionPage() {
  const v = await retentionView();
  const lowRepeat = (r: number | null) =>
    r !== null && v.loyaltyTotal?.repeat != null && r < v.loyaltyTotal.repeat - 0.05; // 5+ points under all paid
  const t = v.loyaltyTotal;
  const youngest = v.cohorts.filter((c) => !v.curve.some((p) => p.cohort_month === c.cohort_month));

  return (
    <>
      <PageHeader
        title="Retention"
        subtitle="Repeat advances drive lifetime fees – are borrowers coming back, and which channels bring the loyal ones?"
      />
      <FakeDataNote>By cohort: borrowers grouped by the month of their first advance.</FakeDataNote>

      <div className="kpis">
        <Kpi
          label="Active borrowers"
          value={int(v.active)}
          sub={`Took an advance in ${label(v.activeMonth)} · ${int(v.newBorrowers)} new`}
        />
        <Kpi
          hero
          label="2nd advance within 60 days"
          value={pct(t?.repeat, 0)}
          sub={v.loyaltyCohort ? `${label(v.loyaltyCohort)} cohort, paid channels` : "no cohort is 60 days old yet"}
        />
        <Kpi label="Advances per borrower per year · sample" value="7.1" sub="Not in the marts yet: mockup figure" />
        <Kpi label="Lapsed borrowers · sample" value="312" sub="Not in the marts yet: mockup figure" />
        <Kpi label="Fees from repeat advances · sample" value="68%" sub="Not in the marts yet: mockup figure" />
      </div>

      <section aria-labelledby="curve-h" className="card">
        <h2 id="curve-h" style={{ marginBottom: 4 }}>Retention curve by monthly cohort</h2>
        <p className="sub" style={{ margin: "0 0 12px" }}>
          Share of each cohort that took an advance in each month after their first.
        </p>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 18, fontSize: 13, color: "#334155", marginBottom: 8 }}>
          {[...new Set(v.curve.map((p) => p.cohort_month))].sort().reverse().map((c, i) => (
            <span key={c} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <svg width="26" height="10" aria-hidden="true"><line x1="0" y1="5" x2="26" y2="5" stroke={LINE[i % 3]} strokeWidth="2.5" /></svg>
              {short(c)} cohort ({int(v.curve.find((p) => p.cohort_month === c)!.size)})
            </span>
          ))}
          {youngest.map((c) => (
            <span key={c.cohort_month}>
              {short(c.cohort_month)} cohort ({int(c.size)}): no month after the first yet
            </span>
          ))}
        </div>
        {v.curve.length ? <Curve points={v.curve} /> : <p className="sub">No cohort has a month after its first yet.</p>}
      </section>

      <section aria-labelledby="ch-h" className="card">
        <h2 id="ch-h" style={{ marginBottom: 4 }}>Loyalty by acquisition channel</h2>
        <p className="sub" style={{ margin: "0 0 14px" }}>
          {v.loyaltyCohort ? `${label(v.loyaltyCohort)} cohort, the newest old enough for a 60-day repeat rate. ` : ""}
          Cheap to acquire is not the same as valuable. Sorted by 90-day fees ÷ cost.
        </p>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Channel</th>
                <th scope="col">Funded</th>
                <th scope="col">Cost per funded</th>
                <th scope="col">Repeat rate (2nd advance in 60 days)</th>
                <th scope="col">90-day fees per borrower</th>
                <th scope="col">90-day fees ÷ cost</th>
              </tr>
            </thead>
            <tbody>
              {v.loyalty.map((r) => (
                <tr key={r.channel}>
                  <th scope="row">
                    {r.channel_name}
                    {r.funded < MIN_FUNDED ? <span className="badge b-grey" style={{ marginLeft: 6 }}>directional</span> : null}
                  </th>
                  <td>{int(r.funded)}</td>
                  <td>{aud2(r.cac)}</td>
                  <td style={lowRepeat(r.repeat) ? { fontWeight: 700, color: "#78350F" } : undefined}>
                    {pct(r.repeat, 0)} {lowRepeat(r.repeat) ? <span className="badge b-warn">low</span> : null}
                  </td>
                  <td>{aud0(r.fees90)}</td>
                  <td style={{ fontWeight: 700 }}>{r.valueToCost === null ? "–" : `${dec1(r.valueToCost)}×`}</td>
                </tr>
              ))}
            </tbody>
            {t ? (
              <tfoot>
                <tr>
                  <th scope="row" className="l">{t.channel_name}</th>
                  <td>{int(t.funded)}</td>
                  <td>{aud2(t.cac)}</td>
                  <td>{pct(t.repeat, 0)}</td>
                  <td>{aud0(t.fees90)}</td>
                  <td>{t.valueToCost === null ? "–" : `${dec1(t.valueToCost)}×`}</td>
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
        <p className="foot">
          Cost = media cost per funded borrower. The mockup&apos;s 6-month fees and 12-month lifetime
          value need older cohorts than the data has, so this uses 90-day fees. &ldquo;Low&rdquo; = 5+
          points under all paid channels. Channels under {MIN_FUNDED} funded are directional only.
        </p>
      </section>

      <section aria-labelledby="prog-h" className="card">
        <h2 id="prog-h" style={{ marginBottom: 4 }}>Lifecycle programs<Sample /></h2>
        <p className="sub" style={{ margin: "0 0 14px" }}>
          Push, SMS and email journeys run from HubSpot. HubSpot isn&apos;t connected yet: these are the
          mockup&apos;s sample figures.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 14 }}>
          {PROGRAMS.map(([name, state, how, aud, conv, note]) => (
            <div key={name} style={{ border: "1px solid var(--line)", borderRadius: 10, padding: 16 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <div style={{ fontWeight: 600, fontSize: 15 }}>{name}</div>
                <span className={`badge ${state === "Live" ? "b-good" : "b-warn"}`}>{state}</span>
              </div>
              <div style={{ fontSize: 13, color: "var(--ink-2)", marginTop: 4 }}>{how}</div>
              <div style={{ display: "flex", gap: 24, marginTop: 12 }}>
                <div><div style={{ fontSize: 12, color: "var(--ink-2)" }}>Audience</div><div style={{ fontSize: 18, fontWeight: 700 }}>{aud}</div></div>
                <div><div style={{ fontSize: 12, color: "var(--ink-2)" }}>Conversion</div><div style={{ fontSize: 18, fontWeight: 700 }}>{conv}</div></div>
              </div>
              <div style={{ fontSize: 12, color: "var(--ink-2)", marginTop: 8 }}>{note}</div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid2">
        <section aria-labelledby="guard-h" className="card">
          <h2 id="guard-h" style={{ marginBottom: 4 }}>Responsible lending guardrails</h2>
          <p style={{ margin: "0 0 14px", fontSize: 14, fontWeight: 600, color: "var(--blue-ink)" }}>
            The optimiser never targets stretched borrowers.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 14, fontSize: 14 }}>
            <div style={{ padding: "12px 14px", borderRadius: 8, background: "#FEF3C7", color: "#78350F" }}>
              <Sample /> <strong>186 borrowers</strong> have taken 3+ consecutive advances. Each gets a
              budgeting check-in and is excluded from win-back and payday reminders.
            </div>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Hardship requests<Sample /></span>
              <strong>0.4%</strong>
            </div>
            {v.cohorts.map((c) => {
              const over = (c.arrears ?? 0) > ARREARS_LIMIT;
              return (
                <div key={c.cohort_month}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span>Arrears · {label(c.cohort_month)} cohort</span>
                    <span>
                      <strong style={over ? { color: "#7C2D12" } : undefined}>{pct(c.arrears)}</strong>{" "}
                      <span style={{ color: "var(--ink-2)" }}>vs 3% limit</span>
                    </span>
                  </div>
                  <div
                    role="img"
                    aria-label={`Arrears ${pct(c.arrears)}, ${pct((c.arrears ?? 0) / ARREARS_LIMIT, 0)} of the 3 percent limit`}
                    style={{ height: 10, background: "#F1F5F9", borderRadius: 999, marginTop: 8, overflow: "hidden" }}
                  >
                    <div style={{ width: `${Math.min(100, ((c.arrears ?? 0) / ARREARS_LIMIT) * 100)}%`, height: "100%", background: over ? "var(--rust)" : "var(--blue)" }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
        <section aria-labelledby="eng-h" className="card">
          <h2 id="eng-h" style={{ marginBottom: 4 }}>Engagement drives usage<Sample /></h2>
          <p className="sub" style={{ margin: "0 0 14px" }}>
            Feature usage isn&apos;t in the data yet; mockup figures. <strong style={{ color: "var(--ink)" }}>41%</strong> of
            active borrowers use budgeting or savings features.
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 12, fontSize: 14 }}>
            {[
              ["Feature users · repeat rate", 83, "var(--blue)"],
              ["Non-users · repeat rate", 68, "#64748B"],
            ].map(([l, n, c]) => (
              <div key={l}>
                <div style={{ display: "flex", justifyContent: "space-between" }}><span>{l}</span><strong>{n}%</strong></div>
                <div role="img" aria-label={`${l} ${n} percent (sample)`} style={{ height: 10, background: "#F1F5F9", borderRadius: 999, marginTop: 6, overflow: "hidden" }}>
                  <div style={{ width: `${n}%`, height: "100%", background: c as string }} />
                </div>
              </div>
            ))}
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <span>Advances per year</span>
              <span><strong>7.6</strong> <span style={{ color: "var(--ink-2)" }}>vs 6.7</span></span>
            </div>
          </div>
          <p className="foot">Users may self-select; a holdout test on the engagement program is running in Experiments.</p>
        </section>
      </div>
    </>
  );
}
