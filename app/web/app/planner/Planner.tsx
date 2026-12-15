"use client";

import { useState } from "react";
import { PageHeader, SampleNote } from "@/components/ui";
import { ALL_IN_TARGET, MEDIA_ALLOWANCE } from "@/lib/config";
import { aud0, aud2, dec1, int } from "@/lib/format";
import { CURRENT_MIX, DEFAULT_BUDGET, SUGGESTED_MIX, plan, type Mix } from "./model";

const signed = (n: number) => (Math.round(n) >= 0 ? "+" : "−") + int(Math.abs(n));

const PACE: [string, number][] = [
  ["M", 0.8], ["T", 1.0], ["W", 1.3], ["T", 1.35], ["F", 0.8], ["S", 0.6], ["S", 0.7],
  ["M", 0.9], ["T", 1.15], ["W", 1.45], ["T", 1.5], ["F", 0.8], ["S", 0.6], ["S", 0.7],
];

const tile = { border: "1px solid var(--line)", borderRadius: 10, padding: 14 } as const;
const tileLabel = { fontSize: 12, fontWeight: 600, color: "var(--ink-2)" } as const;
const tileValue = { fontSize: 26, fontWeight: 700, marginTop: 4 } as const;
const tileSub = { fontSize: 13, color: "var(--ink-2)", marginTop: 2 } as const;
const btn = { minHeight: 44 } as const;

export function Planner() {
  const [budget, setBudget] = useState(DEFAULT_BUDGET);
  const [mix, setMix] = useState<Mix>(CURRENT_MIX);
  const [sent, setSent] = useState(false);
  const p = plan(budget, mix);
  const gap = 100 - p.totalPct;
  const b = p.blended;

  return (
    <>
      <PageHeader
        title="Budget planner"
        subtitle="What if we moved next month's media budget? Cost per funded rises as a channel gets more spend, so the plan accounts for diminishing returns."
      >
        <button
          type="button"
          className="pill"
          style={{ ...btn, background: "var(--ink)", color: "#fff", borderColor: "var(--ink)" }}
          onClick={() => setMix(SUGGESTED_MIX)}
        >
          Suggested mix
        </button>
        <button
          type="button"
          className="pill"
          style={btn}
          onClick={() => {
            setBudget(DEFAULT_BUDGET);
            setMix(CURRENT_MIX);
          }}
        >
          Reset to current mix
        </button>
      </PageHeader>
      <SampleNote href="/planner" />

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(420px, 1fr))", gap: 16, alignItems: "start" }}>
        <section className="card" aria-labelledby="mix-h">
          <h2 id="mix-h" style={{ marginBottom: 4 }}>Next month&apos;s mix</h2>
          <p className="sub" style={{ margin: "0 0 16px" }}>
            Start point is the last 30 days&apos; spend shares. Each channel 0–60% in 1% steps.
          </p>
          <label style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, fontSize: 14, fontWeight: 600, marginBottom: 12 }}>
            Total media budget (A$)
            <input
              type="number"
              min={0}
              step={1000}
              value={budget}
              onChange={(e) => setBudget(Math.max(0, Number(e.target.value) || 0))}
              style={{ minHeight: 44, width: 160, padding: "0 12px", border: "1px solid var(--line-2)", borderRadius: 8, font: "600 15px Inter, sans-serif" }}
            />
          </label>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {p.rows.map((r) => (
              <label
                key={r.id}
                style={{ display: "grid", gridTemplateColumns: "minmax(110px, 140px) minmax(100px, 1fr) 44px 84px", alignItems: "center", gap: 12, minHeight: 44, fontSize: 14 }}
              >
                <span style={{ fontWeight: 600 }}>{r.name}</span>
                <input
                  type="range"
                  min={0}
                  max={60}
                  step={1}
                  value={r.pct}
                  onChange={(e) => setMix({ ...mix, [r.id]: Number(e.target.value) || 0 })}
                  style={{ width: "100%", accentColor: "var(--blue)" }}
                />
                <span style={{ textAlign: "right", fontWeight: 700 }}>{r.pct}%</span>
                <span style={{ textAlign: "right", color: "var(--ink-2)" }}>{aud0(r.spend)}</span>
              </label>
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", borderTop: "1px solid var(--line)", marginTop: 10, paddingTop: 12, fontSize: 14, fontWeight: 700 }}>
            <span>Mix total</span>
            <span>{p.totalPct}% · {aud0(p.totalSpend)}</span>
          </div>
          {gap !== 0 ? (
            <div role="alert" style={{ marginTop: 12, padding: "12px 14px", borderRadius: 8, background: "#fef3c7", color: "#78350f", fontSize: 13, lineHeight: 1.5 }}>
              <strong>Mix totals {p.totalPct}%, not 100%.</strong>{" "}
              {gap > 0
                ? `${gap}% of the budget (${aud0((budget * gap) / 100)}) is unallocated.`
                : `Spend is ${aud0((budget * -gap) / 100)} over the budget.`}
            </div>
          ) : null}
          <div className="note note-blue" style={{ marginTop: 14, lineHeight: 1.5 }}>
            <strong>AI suggestion:</strong> move 6% out of Google Search (A$125 per funded) into Apple Search
            Ads +3% and Google App +3%. Both are the cheapest channels and still have headroom before costs
            climb.
          </div>
        </section>

        <section className="card" aria-labelledby="res-h">
          <h2 id="res-h" style={{ marginBottom: 4 }}>Projected result</h2>
          <p className="sub" style={{ margin: "0 0 16px" }}>
            Updates as you move the sliders. Compared with keeping the current mix.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
            <div style={tile}>
              <div style={tileLabel}>Funded borrowers</div>
              <div style={tileValue}>{int(p.funded)}</div>
              <div style={tileSub}>{signed(p.fundedDelta)} vs current mix</div>
            </div>
            <div style={tile}>
              <div style={tileLabel}>Blended cost per funded</div>
              <div style={tileValue}>{aud2(b)}</div>
              {b === null ? null : b <= MEDIA_ALLOWANCE ? (
                <span className="badge b-within" style={{ marginTop: 6 }}>Within {aud2(MEDIA_ALLOWANCE)} allowance</span>
              ) : b <= ALL_IN_TARGET ? (
                <span className="badge b-near" style={{ marginTop: 6 }}>Over {aud2(MEDIA_ALLOWANCE)} allowance</span>
              ) : (
                <span className="badge b-over" style={{ marginTop: 6 }}>Over {aud0(ALL_IN_TARGET)} all-in target</span>
              )}
            </div>
            <div style={tile}>
              <div style={tileLabel}>90-day fees</div>
              <div style={tileValue}>{aud0(p.fees90d)}</div>
              <div style={tileSub}>funded × A$50</div>
            </div>
            <div style={tile}>
              <div style={tileLabel}>Payback</div>
              <div style={tileValue}>{p.paybackMonths === null ? "–" : `${dec1(p.paybackMonths)} months`}</div>
              <div style={tileSub}>cost per funded ÷ A$11.67 a month</div>
            </div>
          </div>
          <p className="foot" style={{ marginTop: 14, lineHeight: 1.5 }}>
            Model: cost per funded = last-30-day cost per funded × (new spend ÷ last-30-day spend)
            <sup>0.25</sup>. Doubling a channel raises its cost per funded about 19%. Platform-reported
            conversions; see <a href="/experiments">Experiments</a> for Meta&apos;s incremental figure.
          </p>
          {/* Rule 5: a person approves budget moves elsewhere; this button only acknowledges locally. */}
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, marginTop: 14 }}>
            <button type="button" className="pill" style={btn} onClick={() => setSent(true)}>
              Send for approval (demo: does nothing)
            </button>
            {sent ? (
              <span role="status" style={{ fontSize: 13, color: "var(--ink-2)" }}>
                Demo only: nothing was sent and live spend is unchanged.
              </span>
            ) : null}
          </div>
        </section>
      </div>

      <section className="card" aria-labelledby="tbl-h">
        <h2 id="tbl-h">By channel</h2>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l" style={{ width: "24%" }}>Channel</th>
                <th scope="col" style={{ width: "12%" }}>Share</th>
                <th scope="col" style={{ width: "16%" }}>Spend</th>
                <th scope="col" style={{ width: "16%" }}>Cost per funded</th>
                <th scope="col" style={{ width: "16%" }}>Funded</th>
                <th scope="col" style={{ width: "16%" }}>vs current mix</th>
              </tr>
            </thead>
            <tbody>
              {p.rows.map((r) => (
                <tr key={r.id}>
                  <th scope="row">{r.name}</th>
                  <td>{r.pct}%</td>
                  <td>{aud0(r.spend)}</td>
                  <td style={{ fontWeight: 700 }}>{aud2(r.cpf)}</td>
                  <td>{int(r.funded)}</td>
                  <td>{signed(r.delta)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="l">All channels</th>
                <td>{p.totalPct}%</td>
                <td>{aud0(p.totalSpend)}</td>
                <td>{aud2(b)}</td>
                <td>{int(p.funded)}</td>
                <td>{signed(p.fundedDelta)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="card" aria-labelledby="pace-h">
        <h2 id="pace-h" style={{ marginBottom: 4 }}>Pay-cycle pacing</h2>
        <p className="sub" style={{ margin: "0 0 16px" }}>
          Suggested daily weighting across a fortnight (1.0× = average day, {aud0(budget / 30)} at this budget).
          Demand for advances peaks in the 2–3 days before payday, so spend leans into Wednesday and Thursday,
          most of all in pay week.
        </p>
        <div
          role="img"
          aria-label="Daily spend weighting over 14 days: highest on Wednesday and Thursday of each week, peaking at 1.5 times average on pay-week Thursday; lowest at weekends"
          style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 170, padding: "0 4px" }}
        >
          {PACE.map(([d, w], i) => {
            const peak = w >= 1.3;
            return (
              <div key={i} style={{ display: "contents" }}>
                {i === 7 ? <div style={{ width: 1, alignSelf: "stretch", background: "var(--line-2)" }} /> : null}
                <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end", height: "100%", gap: 4, fontSize: 12, color: peak ? "var(--ink)" : "var(--ink-2)", fontWeight: peak ? 600 : 400 }}>
                  <span>{w}×</span>
                  <div style={{ width: "100%", height: w * 80, background: peak ? "var(--blue)" : "#dbeafe", borderRadius: "4px 4px 0 0" }} />
                  <span>{d}</span>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginTop: 8, fontSize: 12, color: "var(--ink-2)" }}>
          <span>Week 1 · off week</span>
          <span>Week 2 · pay week (fortnightly Thursday/Friday paydays)</span>
        </div>
        <p className="foot" style={{ fontSize: 13, lineHeight: 1.5 }}>
          Most target borrowers (nurses, teachers, public servants) are paid fortnightly on Thursday or Friday.
          Weekly-paid borrowers flatten the off-week dip, so it is kept to 0.8–1.0× rather than switched off.
        </p>
      </section>
    </>
  );
}
