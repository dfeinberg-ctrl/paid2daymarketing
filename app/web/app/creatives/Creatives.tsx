"use client";

import { useState } from "react";
import { FakeDataNote, PageHeader } from "@/components/ui";
import { aud0, int, pct } from "@/lib/format";
import { GROUP_LABEL, REVIEW_BELOW } from "@/lib/creative-tags";
import type { CreativeRow, CreativeTag, TagRow } from "@/lib/queries/creatives";
import { FILTERS, KIND_LABEL, VERDICT_CLASS, VERDICT_HELP, kindOf, type Filter } from "./data";
import s from "./creatives.module.css";

const TINTS = [s.tb, s.ta, s.tg, s.tl];
const needsReview = (tags: CreativeTag[]) => tags.some((t) => !t.corrected && t.confidence < REVIEW_BELOW);
const pc = (c: number) => Math.round(c * 100);

export function Creatives({ creatives, tags }: { creatives: CreativeRow[]; tags: TagRow[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [selId, setSelId] = useState<string | null>(creatives[0]?.ad_id ?? null);
  const [fk, setFk] = useState<string>("angle");
  const [fv, setFv] = useState<string>("");
  const [fix, setFix] = useState<Record<string, string>>({});

  const shown = creatives.filter((c) =>
    filter === "all" ? true : filter === "rev" ? needsReview(c.tags) : kindOf(c) === filter,
  );
  const sel = creatives.find((c) => c.ad_id === selId);
  const all = creatives.flatMap((c) => c.tags);
  const corrected = all.filter((t) => t.corrected).length;
  const revCount = creatives.filter((c) => needsReview(c.tags)).length;
  const groups = Object.keys(GROUP_LABEL);
  const accepted = (g?: string) => {
    const ts = g ? all.filter((t) => t.group === g) : all;
    return ts.length ? 1 - ts.filter((t) => t.corrected).length / ts.length : null;
  };
  const options = (g: string) => [...new Set(tags.filter((t) => t.tag_group === g).map((t) => t.tag_label))];

  return (
    <>
      <PageHeader
        title="Creative library"
        subtitle="Every ad with its AI tags and what it does to cost per funded, net value and arrears – correct tags so the Monday report learns the right lessons"
      >
        <div role="group" aria-label="Filter creatives" className="pills">
          {FILTERS.map(([id, label]) => (
            <button key={id} type="button" className="pill" aria-current={filter === id ? "true" : undefined} aria-pressed={filter === id} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
        </div>
      </PageHeader>
      <FakeDataNote>
        Tags are fake tagger output; last 90 days of spend. Verdicts compare each ad with its own
        channel and need 30 funded.
      </FakeDataNote>

      <section aria-labelledby="acc-h" className="card" style={{ padding: "18px 20px", display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}>
        <div style={{ flex: "1 1 260px" }}>
          <h2 id="acc-h" style={{ margin: 0, fontSize: 12, fontWeight: 600, color: "var(--blue-ink)" }}>TAG ACCURACY</h2>
          <div style={{ fontSize: 22, fontWeight: 700, marginTop: 6 }}>{pct(accepted(), 0)} of AI tags accepted</div>
          <div style={{ fontSize: 13, color: "var(--ink-2)", marginTop: 4 }}>
            {corrected} corrected by the team · {revCount} creatives need tag review · tags below{" "}
            {pc(REVIEW_BELOW)}% confidence go to review
          </div>
        </div>
        <div style={{ flex: "2 1 420px", fontSize: 13, color: "var(--ink-2)", lineHeight: 1.6 }}>
          Accepted by tag: {groups.map((g) => `${GROUP_LABEL[g]} ${pct(accepted(g), 0)}`).join(" · ")}
        </div>
      </section>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 20, alignItems: "flex-start" }}>
        <div style={{ flex: "3 1 560px", minWidth: 0 }}>
          <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--ink-2)" }}>
            Showing {shown.length} of {creatives.length} · ranked on cost per funded · click a card to open its tags
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
            {shown.map((c, i) => {
              const kind = kindOf(c);
              return (
                <button key={c.ad_id} type="button" className={s.card} aria-pressed={selId === c.ad_id} onClick={() => setSelId(c.ad_id)}>
                  <span style={{ display: "flex", gap: 14, alignItems: "flex-start" }}>
                    <span className={`${s.th} ${kind === "video" ? s.r916 : s.r11} ${TINTS[i % TINTS.length]}`}>
                      {kind === "video" ? (
                        <svg className={s.play} width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
                          <circle cx="18" cy="18" r="16" fill="none" stroke="#FFFFFF" strokeWidth="2" />
                          <path d="M14 11 L26 18 L14 25 Z" fill="#FFFFFF" />
                        </svg>
                      ) : null}
                      <span>{c.name}</span>
                    </span>
                    <span className={s.blk} style={{ minWidth: 0 }}>
                      <span className={s.blk} style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3 }}>{c.name}</span>
                      <span className={s.sub}>{c.channel_name ?? c.channel} · {KIND_LABEL[kind]}</span>
                      <span className={s.blk} style={{ marginTop: 8 }}>
                        <span className={VERDICT_CLASS[c.verdict]} title={VERDICT_HELP[c.verdict]}>{c.verdict}</span>
                      </span>
                    </span>
                  </span>
                  <span className={s.blk}>
                    {c.tags.map((t) => {
                      const rv = !t.corrected && t.confidence < REVIEW_BELOW;
                      return (
                        <span key={t.group} className={rv ? `${s.chip} ${s.rv}` : s.chip}>
                          {GROUP_LABEL[t.group]}: {t.label} · {t.corrected ? "corrected" : `${pc(t.confidence)}%`}
                          {rv ? " · Review" : ""}
                        </span>
                      );
                    })}
                  </span>
                  <span className={s.mt}>
                    <span><span className={s.ml}>Spend</span><span className={s.mv}>{aud0(c.spend)}</span></span>
                    <span><span className={s.ml}>Click rate</span><span className={s.mv}>{pct(c.ctr)}</span></span>
                    <span><span className={s.ml}>Cost per funded</span><span className={s.mv}>{aud0(c.cost_per_funded)}</span></span>
                    <span><span className={s.ml}>Funded</span><span className={s.mv}>{int(c.funded)}</span></span>
                  </span>
                  <span className={c.is_fatigued ? s.fat2 : s.fat0} style={{ fontSize: 12 }}>
                    Fatigue: {c.is_fatigued ? `click rate ${pct(c.ctr_change, 0)} in two weeks` : "none"}
                  </span>
                </button>
              );
            })}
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
                  {KIND_LABEL[kindOf(sel)]} · {sel.channel_name ?? sel.channel}
                </div>
                <h2 id="det-h" style={{ margin: "4px 0 6px", fontSize: 18, fontWeight: 700 }}>{sel.name}</h2>
                <span className={VERDICT_CLASS[sel.verdict]}>{sel.verdict}</span>
                <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--ink-2)" }}>{VERDICT_HELP[sel.verdict]}</p>
              </div>
              <button type="button" className={`${s.btn} ${s.ghost}`} onClick={() => setSelId(null)} aria-label="Close details">
                Close
              </button>
            </div>

            <div>
              <h3>Funnel to fees</h3>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, fontSize: 13, lineHeight: 1.8 }}>
                <li>
                  Cost per funded <strong>{aud0(sel.cost_per_funded)}</strong> (likely {aud0(sel.cpf_low)}–
                  {aud0(sel.cpf_high)}) vs channel {aud0(sel.base_cpf)}
                </li>
                <li>Net value per funded borrower to date: <strong>{aud0(sel.net_value_per_funded)}</strong></li>
                <li>Took a 2nd advance: <strong>{pct(sel.repeat_rate, 0)}</strong></li>
                <li>In arrears: <strong>{pct(sel.arrears_rate)}</strong></li>
              </ul>
            </div>

            <div>
              <h3>AI tags</h3>
              <ul style={{ listStyle: "none", margin: 0, padding: 0, fontSize: 13 }}>
                {sel.tags.map((t) => {
                  const rv = !t.corrected && t.confidence < REVIEW_BELOW;
                  return (
                    <li key={t.group} style={{ display: "flex", gap: 8, alignItems: "center", padding: "7px 0", borderBottom: "1px solid var(--line)" }}>
                      <strong style={{ width: 64 }}>{GROUP_LABEL[t.group]}</strong>
                      <span style={{ flex: 1 }}>{t.label}</span>
                      <span>{t.corrected ? "" : `${pc(t.confidence)}%`}</span>
                      <span className={t.corrected ? "badge b-grey" : rv ? "badge b-warn" : "badge b-good"} title={t.corrected ? `AI said: ${t.aiTag}` : undefined}>
                        {t.corrected ? "Corrected" : rv ? "Review" : "Accepted"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div style={{ background: "#f8fafc", border: "1px solid var(--line)", borderRadius: 10, padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
              <h3>Correct tag</h3>
              <label className={s.fld} htmlFor="fix-k">
                Tag
                <select id="fix-k" value={fk} onChange={(e) => { setFk(e.target.value); setFv(""); }}>
                  {groups.map((g) => <option key={g} value={g}>{GROUP_LABEL[g]}</option>)}
                </select>
              </label>
              <label className={s.fld} htmlFor="fix-v">
                Correct value
                <select id="fix-v" value={fv || options(fk)[0]} onChange={(e) => setFv(e.target.value)}>
                  {options(fk).map((v) => <option key={v}>{v}</option>)}
                </select>
              </label>
              <button type="button" className={s.btn} onClick={() => setFix({ ...fix, [sel.ad_id]: `${GROUP_LABEL[fk]} → ${fv || options(fk)[0]}` })}>
                Save correction
              </button>
              {fix[sel.ad_id] ? (
                <div role="status" className="note note-blue" style={{ padding: "8px 10px" }}>
                  Noted: {fix[sel.ad_id]}. Kept on this page only until the app can write (step 11); add it to
                  the tag corrections table and it overrides the AI tag at the next dbt build.
                </div>
              ) : null}
            </div>

            <div>
              <h3>Script or ad text</h3>
              <p style={{ margin: 0, fontSize: 13, lineHeight: 1.55, color: "#334155" }}>
                {sel.ad_text ?? "No script on file: the tagger used the ad name only."}
              </p>
            </div>
          </aside>
        ) : null}
      </div>

      <section className="card" aria-labelledby="res-h">
        <h2 id="res-h">What resonates</h2>
        <p className="sub">
          Each tag across all channels. Cost per funded is pulled toward the average until a tag has plenty of funded
          borrowers, and shown with its likely range; no verdict under 30 funded or with one creative.
        </p>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Tag</th>
                <th scope="col">Creatives</th>
                <th scope="col">Funded</th>
                <th scope="col">Cost per funded</th>
                <th scope="col">Likely range</th>
                <th scope="col">Net value per funded</th>
                <th scope="col" className="l">Verdict</th>
              </tr>
            </thead>
            <tbody>
              {tags.map((t) => (
                <tr key={`${t.tag_group}-${t.tag}`}>
                  <th scope="row" className="l">{GROUP_LABEL[t.tag_group]}: {t.tag_label}</th>
                  <td>{int(t.n_creatives)}</td>
                  <td>{int(t.funded)}</td>
                  <td>{aud0(t.cpf_shrunk)}</td>
                  <td>{aud0(t.cpf_low)}–{aud0(t.cpf_high)}</td>
                  <td>{aud0(t.net_value_per_funded)}</td>
                  <td className="l"><span className={VERDICT_CLASS[t.verdict]} title={VERDICT_HELP[t.verdict]}>{t.verdict}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
