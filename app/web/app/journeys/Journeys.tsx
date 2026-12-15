"use client";

import { useState } from "react";
import { PEOPLE, type Status } from "./data";
import s from "./journeys.module.css";

const SC: Record<Status, string> = {
  Funded: s.sf,
  "Repeat x3": s.sr,
  "Stalled at bank": s.ss,
  Declined: s.sd,
};

const tile = { background: "#f8fafc", borderRadius: 8, padding: "10px 12px" } as const;
const tileVal = { fontSize: 15, fontWeight: 700, color: "var(--ink)", marginTop: 2 } as const;

export function Journeys() {
  const [sel, setSel] = useState(PEOPLE[0].id);
  const [q, setQ] = useState("");
  const needle = q.trim().toLowerCase();
  const shown = PEOPLE.filter((p) =>
    [p.id, p.region, p.occ].some((f) => f.toLowerCase().includes(needle)),
  );
  const cur = PEOPLE.find((p) => p.id === sel) ?? PEOPLE[0];

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-start" }}>
      <section aria-labelledby="ls-h" className="card" style={{ flex: "1 1 300px", display: "flex", flexDirection: "column", gap: 10 }}>
        <h2 id="ls-h" style={{ marginBottom: 4 }}>Borrowers</h2>
        <label htmlFor="jq" style={{ fontSize: 13, fontWeight: 600 }}>
          Search by masked ID, region or occupation
        </label>
        <input
          id="jq"
          type="search"
          placeholder="e.g. P2D-48213 or nurse"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ minHeight: 44, padding: "0 12px", border: "1px solid var(--line-2)", borderRadius: 8, font: "400 14px Inter, sans-serif", width: "100%" }}
        />
        {shown.map((p) => (
          <button key={p.id} type="button" className={s.row} aria-pressed={p.id === cur.id} onClick={() => setSel(p.id)}>
            <span style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "center" }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>{p.id}</span>
              <span className={`${s.v} ${SC[p.status]}`}>{p.status}</span>
            </span>
            <span style={{ display: "block", marginTop: 4, color: "var(--ink-2)" }}>
              {p.age} · {p.region} · {p.occ} · {p.channel}
            </span>
          </button>
        ))}
        {shown.length === 0 ? <p style={{ margin: 0, fontSize: 13 }}>No borrower matches &ldquo;{q}&rdquo;.</p> : null}
        <p style={{ margin: "4px 0 0", fontSize: 12, color: "var(--ink-2)", lineHeight: 1.5 }}>
          Masked IDs, age band and suburb only. Names, dates of birth, addresses and contact details never
          appear here.
        </p>
      </section>

      <section aria-labelledby="jd-h" className="card" style={{ flex: "2 1 520px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: "var(--blue-ink)" }}>SELECTED JOURNEY</div>
            <h2 id="jd-h" style={{ margin: "4px 0 2px", fontFamily: "'Space Grotesk', sans-serif", fontSize: 24 }}>
              {cur.id}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--ink-2)" }}>
              {cur.age} · {cur.region} · {cur.occ} · {cur.device}
            </p>
          </div>
          <span className={`${s.v} ${SC[cur.status]}`} style={{ fontSize: 13 }}>{cur.status}</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12, margin: "16px 0 20px", fontSize: 12, color: "var(--ink-2)" }}>
          <div style={tile}>First touch<div style={tileVal}>{cur.channel}</div></div>
          <div style={tile}>Attribution<div style={tileVal}>{cur.attr}</div></div>
          <div style={tile}>Ad to first advance<div style={tileVal}>{cur.ttf}</div></div>
          <div style={tile}>Fees to date<div style={tileVal}>{cur.fees}</div></div>
        </div>
        <ol aria-label="Journey timeline" style={{ listStyle: "none", margin: 0, padding: 0 }}>
          {cur.steps.map(([when, el, title, detail, tone], i) => (
            <li key={i} className={s.st}>
              <div style={{ fontSize: 12, color: "var(--ink-2)", lineHeight: 1.4 }}>
                {when}
                <div style={{ fontWeight: 600, color: "var(--ink)" }}>{el}</div>
              </div>
              <div aria-hidden>
                <div className={`${s.d} ${s[tone]}`} />
                <div className={s.ln} />
              </div>
              <div>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{title}</div>
                <div style={{ fontSize: 13, color: "var(--ink-2)", marginTop: 2, lineHeight: 1.45 }}>{detail}</div>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
