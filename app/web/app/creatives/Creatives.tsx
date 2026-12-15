"use client";

import { useState } from "react";
import { PageHeader, SampleNote } from "@/components/ui";
import {
  CORRECTED_BEFORE,
  CREATIVES,
  FILTERS,
  KIND_LABEL,
  REVIEW_BELOW,
  TAG_KEYS,
  TAG_VALUES,
  type CreativeStatus,
  type Filter,
} from "./data";
import s from "./creatives.module.css";

const STATUS: Record<CreativeStatus, string> = {
  Live: "badge b-good",
  Paused: "badge b-grey",
  Fatigued: "badge b-bad",
  "In review": "badge b-warn",
};
const TINT = { b: s.tb, a: s.ta, g: s.tg, l: s.tl, tl: s.ttl };
const FAT = [s.fat0, s.fat1, s.fat2];

const needsReview = (tags: [string, string, number][]) => tags.some((t) => t[2] < REVIEW_BELOW);

export function Creatives() {
  const [filter, setFilter] = useState<Filter>("all");
  const [selId, setSelId] = useState<string | null>("c1");
  const [fk, setFk] = useState(TAG_KEYS[0]);
  const [fv, setFv] = useState(TAG_VALUES.Angle[0]);
  const [fix, setFix] = useState<Record<string, string>>({});

  const shown = CREATIVES.filter((c) =>
    filter === "all" ? true : filter === "rev" ? needsReview(c.tags) : c.kind === filter,
  );
  const sel = CREATIVES.find((c) => c.id === selId);
  const revCount = CREATIVES.filter((c) => needsReview(c.tags)).length;

  return (
    <>
      <PageHeader
        title="Creative library"
        subtitle="Every video, image and headline in market, with its AI tags – check and correct tags so the weekly report learns the right lessons"
      >
        <div role="group" aria-label="Filter creatives" className="pills">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" className="pill" aria-current={filter === id ? "true" : undefined} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
        </div>
      </PageHeader>
      <SampleNote href="/creatives" />

      <section aria-labelledby="acc-h" className="card" style={{ padding: "18px 20px", display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}>
        <div style={{ flex: "1 1 260px" }}>
          <h2 id="acc-h" style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "var(--blue-ink)" }}>TAG ACCURACY · LAST WEEK</h2>
          <div style={{ fontSize: 22, fontWeight: 700, marginTop: 6 }}>91% of AI tags accepted</div>
          <div style={{ fontSize: 13, color: "var(--ink-2)", marginTop: 4 }}>
            {CORRECTED_BEFORE + Object.keys(fix).length} corrected by the team · {revCount} creatives need tag
            review · tags below {REVIEW_BELOW}% confidence go to review
          </div>
        </div>
        <div style={{ flex: "2 1 420px", fontSize: 13, color: "var(--ink-2)", lineHeight: 1.6 }}>
          Accepted by tag: Format 99% · Angle 93% · Tone 90% ·{" "}
          <strong style={{ color: "#78350f" }}>Persona 86% · Hook 84%</strong>
        </div>
      </section>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
        <div style={{ flex: "3 1 560px", minWidth: 0 }}>
          <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--ink-2)" }}>
            Showing {shown.length} of {CREATIVES.length} · last 30 days · hook rate = 3-second views ÷ impressions ·
            click a card to open its tags
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
            {shown.map((c) => (
              <button key={c.id} type="button" className={s.card} aria-pressed={selId === c.id} onClick={() => setSelId(c.id)}>
                <span style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                  <span className={`${s.th} ${c.kind === "video" ? s.r916 : s.r11} ${TINT[c.tint]}`}>
                    {c.kind === "video" ? (
                      <svg className={s.play} width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
                        <circle cx="18" cy="18" r="16" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                        <path d="M14 11 L26 18 L14 25 Z" fill="#FFFFFF" />
                      </svg>
                    ) : null}
                    <span>{c.title}</span>
                  </span>
                  <span className={s.blk} style={{ minWidth: 0 }}>
                    <span className={s.blk} style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3 }}>{c.title}</span>
                    <span className={s.sub}>{c.channel}</span>
                    <span className={s.sub}>{c.creator} · {KIND_LABEL[c.kind]}</span>
                    <span className={s.blk} style={{ marginTop: 8 }}>
                      <span className={STATUS[c.status]}>{c.status}</span>
                    </span>
                  </span>
                </span>
                <span className={s.blk}>
                  {c.tags.map(([k, v, pc]) => (
                    <span key={k} className={pc < REVIEW_BELOW ? `${s.chip} ${s.rv}` : s.chip}>
                      {k}: {v} · {pc}%{pc < REVIEW_BELOW ? " · Review" : ""}
                    </span>
                  ))}
                </span>
                <span className={s.mt}>
                  <span><span className={s.ml}>Spend</span><span className={s.mv}>{c.spend}</span></span>
                  <span><span className={s.ml}>Hook rate</span><span className={s.mv}>{c.hookRate}</span></span>
                  <span><span className={s.ml}>Cost per funded</span><span className={s.mv}>{c.cpf}</span></span>
                  <span><span className={s.ml}>Funded</span><span className={s.mv}>{c.funded}</span></span>
                </span>
                <span className={FAT[c.fatigueLevel]} style={{ fontSize: 12 }}>Fatigue: {c.fatigue}</span>
              </button>
            ))}
          </div>
        </div>

        {sel ? (
          <aside
            aria-labelledby="det-h"
            className={`card ${s.aside}`}
            style={{ flex: "1 1 340px", maxWidth: 420, position: "sticky", top: 16, display: "flex", flexDirection: "column", gap: 16 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: "var(--blue-ink)" }}>
                  {KIND_LABEL[sel.kind]} · {sel.creator}
                </div>
                <h2 id="det-h" style={{ margin: "4px 0 6px", fontSize: 18, fontWeight: 700 }}>{sel.title}</h2>
                <span className={STATUS[sel.status]}>{sel.status}</span>
              </div>
              <button type="button" className={`${s.btn} ${s.ghost}`} onClick={() => setSelId(null)} aria-label="Close details">
                Close
              </button>
            </div>

            <div>
              <h3>AI tags</h3>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, fontSize: 13 }}>
                {sel.tags.map(([k, v, pc]) => (
                  <li key={k} style={{ display: "flex", gap: 8, alignItems: "center", padding: "7px 0", borderBottom: "1px solid var(--line)" }}>
                    <strong style={{ width: 64 }}>{k}</strong>
                    <span style={{ flex: 1 }}>{v}</span>
                    <span>{pc}%</span>
                    <span className={pc < REVIEW_BELOW ? "badge b-warn" : "badge b-good"}>
                      {pc < REVIEW_BELOW ? "Review" : "Accepted"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div style={{ background: "#f8fafc", border: "1px solid var(--line)", borderRadius: 10, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
              <h3>Correct tag</h3>
              <label className={s.fld} htmlFor="fix-k">
                Tag
                <select id="fix-k" value={fk} onChange={(e) => setFk(e.target.value)}>
                  {TAG_KEYS.map((k) => <option key={k}>{k}</option>)}
                </select>
              </label>
              <label className={s.fld} htmlFor="fix-v">
                Correct value
                <select id="fix-v" value={fv} onChange={(e) => setFv(e.target.value)}>
                  {Object.entries(TAG_VALUES).map(([g, vs]) => (
                    <optgroup key={g} label={g}>
                      {vs.map((v) => <option key={v}>{v}</option>)}
                    </optgroup>
                  ))}
                </select>
              </label>
              <button type="button" className={s.btn} onClick={() => setFix({ ...fix, [sel.id]: `${fk} → ${fv}` })}>
                Save correction
              </button>
              {fix[sel.id] ? (
                <div role="status" className="note note-blue" style={{ padding: "8px 10px" }}>
                  Saved: {fix[sel.id]}. The tagger learns from corrections every Sunday. (Demo: kept on this page
                  only.)
                </div>
              ) : null}
            </div>

            <Trend trend={sel.trend} />

            <div>
              <h3>First 3 seconds and transcript</h3>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: "#334155" }}>{sel.transcript}</p>
            </div>
          </aside>
        ) : null}
      </div>
    </>
  );
}

function Trend({ trend }: { trend: number[] }) {
  const mx = Math.max(...trend);
  const rg = mx - Math.min(...trend) || 1;
  const pts = trend.map((v, i) => `${20 + i * 73},${(10 + ((mx - v) / rg) * 60).toFixed(1)}`).join(" ");
  const a = (v: number) => `A$${v.toFixed(2)}`;
  return (
    <div>
      <h3>Cost per funded · weeks 4–7</h3>
      <svg
        role="img"
        aria-label={`Cost per funded, weeks 4 to 7: ${a(trend[0])} to ${a(trend[trend.length - 1])}`}
        width="100%"
        height="90"
        viewBox="0 0 260 90"
        preserveAspectRatio="none"
      >
        <line x1="0" y1="80" x2="260" y2="80" stroke="#E5E7EB" strokeWidth="1" />
        <polyline points={pts} fill="none" stroke="#1D4ED8" strokeWidth="2.5" strokeLinejoin="round" />
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--ink-2)" }}>
        {trend.map((v, i) => (
          <span key={i}>
            Wk {4 + i}
            <br />
            <strong style={{ color: "var(--ink)" }}>{a(v)}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}
