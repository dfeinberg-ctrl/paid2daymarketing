"use client";

import { useState } from "react";
import { Kpi } from "@/components/ui";
import s from "./compliance.module.css";
import { BANNED, CHECKS, ITEMS, LOG, PRESSURE, STATUS_STYLE, segments, type LogEntry, type ReviewStatus } from "./data";

const mu: React.CSSProperties = { fontSize: 13, color: "var(--ink-2)" };

function Status({ st }: { st: ReviewStatus }) {
  return <span className="badge" style={STATUS_STYLE[st]}>{st}</span>;
}

function Phrases({ list, onRemove }: { list: string[]; onRemove: (p: string) => void }) {
  return (
    <div>
      {list.map((p) => (
        <span key={p} className={s.ph}>
          {p}
          <button type="button" aria-label={`Remove ${p}`} onClick={() => onRemove(p)}>×</button>
        </span>
      ))}
    </div>
  );
}

// Decisions and phrase edits live only in this page's state (CLAUDE.md rule 5: nothing is
// published or saved from a sample screen).
export function Queue() {
  const [selId, setSelId] = useState("i2");
  const [decided, setDecided] = useState<Record<string, ReviewStatus>>({});
  const [log, setLog] = useState<LogEntry[]>(LOG);
  const [banned, setBanned] = useState(BANNED);
  const [pressure, setPressure] = useState(PRESSURE);
  const [phrase, setPhrase] = useState("");

  const rows = ITEMS.map((it) => ({ ...it, status: decided[it.id] ?? it.status }));
  const sel = rows.find((r) => r.id === selId) ?? rows[0];
  const count = (st: ReviewStatus) => rows.filter((r) => r.status === st).length;
  const nFails = (r: (typeof rows)[number]) => Object.keys(r.fails).length;

  const act = (st: ReviewStatus, verb: string) => () => {
    setDecided({ ...decided, [sel.id]: st });
    setLog([{ who: "You", what: `${verb} ${sel.name} (${sel.type})`, when: "Just now" }, ...log]);
  };

  const add = () => {
    const p = phrase.trim().toLowerCase();
    if (p && !banned.includes(p)) setBanned([...banned, p]);
    setPhrase("");
  };

  return (
    <>
      <div className="kpis">
        <Kpi label="Awaiting review" value={count("Awaiting review")} />
        <Kpi label="Changes requested" value={count("Changes requested")} />
        <Kpi label="Approved (last 14 days)" value={count("Approved")} />
        <Kpi label="Blocked" value={count("Blocked")} />
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
        <div style={{ flex: "3 1 640px", minWidth: 0, display: "flex", flexDirection: "column", gap: 20 }}>
          <section aria-labelledby="q-h" className="card">
            <h2 id="q-h">Queue</h2>
            <p className="sub">Automated checks run on upload. Nothing goes live until a reviewer approves it. Select an item to review.</p>
            <div className="tablewrap">
              <table className="t">
                <thead>
                  <tr>
                    <th scope="col" className="l">Item</th>
                    <th scope="col" className="l">Type</th>
                    <th scope="col" className="l">Source</th>
                    <th scope="col" className="l">Submitted</th>
                    <th scope="col" className="l">Automated checks</th>
                    <th scope="col" className="l">Reviewer</th>
                    <th scope="col" className="l">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const nf = nFails(r);
                    return (
                      <tr key={r.id} className={r.id === sel.id ? s.sel : undefined}>
                        <th scope="row" style={{ paddingTop: 2, paddingBottom: 2 }}>
                          <button type="button" className={s.lnk} aria-pressed={r.id === sel.id} onClick={() => setSelId(r.id)}>
                            {r.name}
                          </button>
                        </th>
                        <td className="l">{r.type}</td>
                        <td className="l">{r.src}</td>
                        <td className="l">{r.when}</td>
                        <td className="l">
                          <span className={nf ? s.ckBad : s.ckOk}>{nf ? `${nf} of 5 failed` : "5 of 5 passed"}</span>
                        </td>
                        <td className="l">{r.rev}</td>
                        <td className="l"><Status st={r.status} /></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="r-h" className="card" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--blue-ink)" }}>
                  REVIEW · {sel.type} · {sel.src}
                </div>
                <h2 id="r-h" style={{ margin: "4px 0 0", fontSize: 18, fontWeight: 700 }}>{sel.name}</h2>
              </div>
              <div role="status" style={mu}>Status: <Status st={sel.status} /></div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 20 }}>
              <div style={{ flex: "1 1 320px" }}>
                <h3 style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 600 }}>Script / headline text</h3>
                <p style={{ margin: 0, padding: 14, background: "#F8FAFC", border: "1px solid var(--line)", borderRadius: 10, fontSize: 14, lineHeight: 1.7 }}>
                  {segments(sel.text, sel.flags).map((g, i) => (
                    <span key={i} className={g.hit ? s.hl : undefined}>{g.x}</span>
                  ))}
                </p>
                <p style={{ margin: "8px 0 0", fontSize: 12, color: "var(--ink-2)" }}>
                  Highlighted: phrases flagged by the automated checks (
                  {sel.flags.length ? `${sel.flags.length} phrase${sel.flags.length > 1 ? "s" : ""}` : "none"}).
                </p>
              </div>
              <div style={{ flex: "1 1 300px" }}>
                <h3 style={{ margin: "0 0 8px", fontSize: 14, fontWeight: 600 }}>Automated checks</h3>
                <ul style={{ listStyle: "none", margin: 0, padding: 0, fontSize: 13 }}>
                  {CHECKS.map((name, i) => (
                    <li key={name} style={{ display: "flex", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                      <span className={sel.fails[i] ? s.ckBad : s.ckOk} style={{ width: 36, flex: "none" }}>
                        {sel.fails[i] ? "Fail" : "Pass"}
                      </span>
                      <span>
                        <strong style={{ fontWeight: 600 }}>{name}</strong>
                        <br />
                        <span style={{ color: "var(--ink-2)" }}>{sel.fails[i] ?? "Passed"}</span>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
              <button type="button" className={`${s.btn} ${s.btnOk}`} onClick={act("Approved", "approved")}>Approve</button>
              <button type="button" className={s.btn} onClick={act("Changes requested", "requested changes on")}>Request changes</button>
              <button type="button" className={`${s.btn} ${s.btnBad}`} onClick={act("Blocked", "blocked")}>Block</button>
              <span role="note" className="note" style={{ padding: "6px 10px" }}>
                Demo: decisions aren&apos;t saved and nothing is published.
              </span>
            </div>
          </section>
        </div>

        <aside aria-label="Rules and sign-off" style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: 20 }}>
          <section aria-labelledby="sla-h" className="card">
            <h2 id="sla-h" className={s.kl}>REVIEW SLA</h2>
            <div className={s.kv}>Avg 6h to review</div>
            <div style={{ ...mu, marginTop: 4 }}>Target 24h · 0 items over SLA · oldest waiting 18h (Google Search headline)</div>
          </section>
          <section aria-labelledby="bp-h" className="card">
            <h2 id="bp-h" style={{ marginBottom: 4 }}>Banned phrases</h2>
            <p style={{ ...mu, margin: 0 }}>Block on sight in scripts, captions, headlines and briefs.</p>
            <Phrases list={banned} onRemove={(p) => setBanned(banned.filter((x) => x !== p))} />
            <p style={{ ...mu, margin: "14px 0 0" }}>Urgency / pressure (flag for review)</p>
            <Phrases list={pressure} onRemove={(p) => setPressure(pressure.filter((x) => x !== p))} />
            <p style={{ ...mu, margin: "14px 0 0" }}>Required: &ldquo;no interest&rdquo; must sit with &ldquo;fixed 5% fee&rdquo;.</p>
            <form
              style={{ display: "flex", gap: 8, marginTop: 12, alignItems: "flex-end" }}
              onSubmit={(e) => {
                e.preventDefault();
                add();
              }}
            >
              <label htmlFor="bp-add" style={{ flex: 1, fontSize: 12, fontWeight: 600, color: "var(--ink-2)" }}>
                Add phrase
                <input id="bp-add" type="text" placeholder="e.g. last chance" className={s.input} value={phrase} onChange={(e) => setPhrase(e.target.value)} />
              </label>
              <button type="submit" className={s.btn}>Add</button>
            </form>
            <p className="foot">Demo: phrase edits last until you leave the page.</p>
          </section>
          <section aria-labelledby="log-h" className="card">
            <h2 id="log-h" style={{ marginBottom: 8 }}>Sign-off log</h2>
            <ul style={{ listStyle: "none", margin: 0, padding: 0, fontSize: 13 }}>
              {log.map((l, i) => (
                <li key={i} style={{ padding: "8px 0", borderBottom: "1px solid var(--line)" }}>
                  <strong style={{ fontWeight: 600 }}>{l.who}</strong> {l.what}
                  <br />
                  <span style={{ color: "var(--ink-2)" }}>{l.when}</span>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>
    </>
  );
}
