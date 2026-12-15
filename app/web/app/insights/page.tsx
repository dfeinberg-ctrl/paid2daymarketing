import { PageHeader, SampleNote } from "@/components/ui";
import { Changes } from "./Changes";
import {
  BRIEFS,
  BTN,
  GHOST,
  GUARDRAILS,
  MUST_SHOW,
  NEVER_SAY,
  NOT_ENOUGH_DATA,
  NOT_WORKING,
  ONE_LINE,
  SUBTITLE,
  WORKING,
  type Point,
} from "./data";

const K = { fontSize: 12, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase" } as const;
const COL = { display: "flex", flexDirection: "column", gap: 12 } as const;
const GRID = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 } as const;
const P = { margin: 0, fontSize: 14, lineHeight: 1.55 } as const;
const H2 = { margin: 0, fontSize: 17, fontWeight: 600 } as const;
const SUB = { margin: 0, fontSize: 13, color: "var(--ink-2)" } as const;
const LINE = { display: "flex", justifyContent: "space-between", fontSize: 14 } as const;
const DEMO = "Demo: does nothing";

function Points({ items }: { items: Point[] }) {
  return items.map((p) => (
    <p key={p.lead} style={P}>
      <strong>{p.lead}</strong> {p.text}
    </p>
  ));
}

function Rows({ rows }: { rows: [string, string][] }) {
  return rows.map(([l, v], i) => (
    <div key={l} style={i === 0 ? { ...LINE, paddingTop: 6 } : LINE}>
      <span>{l}</span>
      <span style={{ fontWeight: 600 }}>{v}</span>
    </div>
  ));
}

export default function InsightsPage() {
  return (
    <>
      <PageHeader title="Monday AI insights" subtitle={SUBTITLE}>
        <span className="badge b-good" style={{ padding: "6px 12px", fontSize: 13, alignSelf: "center" }}>
          Compliance check passed · 0 blocked phrases
        </span>
        <button type="button" style={GHOST} disabled title={DEMO}>
          Email to team (demo)
        </button>
      </PageHeader>
      <SampleNote href="/insights" />

      <section aria-labelledby="sum-h" className="card card-dark" style={{ padding: 22 }}>
        <div style={{ ...K, color: "#93c5fd" }}>The week in one line</div>
        <h2 id="sum-h" style={{ margin: "8px 0 0", fontSize: 21, fontWeight: 600, lineHeight: 1.4 }}>
          {ONE_LINE}
        </h2>
      </section>

      <div style={GRID}>
        <section aria-labelledby="w-h" className="card" style={COL}>
          <h2 id="w-h" style={{ ...K, margin: 0, color: "var(--blue-ink)" }}>What&apos;s working</h2>
          <Points items={WORKING} />
        </section>
        <section aria-labelledby="n-h" className="card" style={COL}>
          <h2 id="n-h" style={{ ...K, margin: 0, color: "#7c2d12" }}>What isn&apos;t</h2>
          <Points items={NOT_WORKING} />
        </section>
      </div>

      <section aria-labelledby="ch-h" className="card" style={COL}>
        <h2 id="ch-h" style={H2}>Three changes for this week</h2>
        <p style={SUB}>Nothing changes until a person approves it.</p>
        <Changes />
      </section>

      <section aria-labelledby="b-h" style={COL}>
        <h2 id="b-h" style={H2}>New creator briefs for Influee</h2>
        <div style={GRID}>
          {BRIEFS.map((b) => (
            <article key={b.kicker} className="card" style={{ ...COL, gap: 8, fontSize: 14, lineHeight: 1.5 }}>
              <div style={{ ...K, color: "var(--ink-2)" }}>{b.kicker}</div>
              <div><strong>Persona:</strong> {b.persona}</div>
              <div><strong>Angle:</strong> {b.angle}</div>
              <div><strong>Hook line:</strong> {b.hook}</div>
              <div><strong>Must show:</strong> {MUST_SHOW}</div>
              <div style={{ color: "#7c2d12" }}><strong>Never say:</strong> {NEVER_SAY}</div>
              <button
                type="button"
                disabled
                title={DEMO}
                style={{ ...BTN, alignSelf: "flex-start", border: "none", background: "var(--ink)", color: "#fff", marginTop: 6, opacity: 0.7 }}
              >
                Send to compliance sign-off (demo)
              </button>
            </article>
          ))}
        </div>
      </section>

      <div style={GRID}>
        <section aria-labelledby="nd-h" className="card" style={{ ...COL, gap: 8 }}>
          <h2 id="nd-h" style={H2}>Not enough data yet</h2>
          <p style={SUB}>No verdict until 30 funded borrowers across 2+ creatives</p>
          <Rows rows={NOT_ENOUGH_DATA} />
        </section>
        <section aria-labelledby="g-h" className="card" style={{ ...COL, gap: 8 }}>
          <h2 id="g-h" style={H2}>Responsible lending guardrails</h2>
          <p style={SUB}>An ad can&apos;t rank as a winner if its borrowers look stretched</p>
          <Rows rows={GUARDRAILS} />
        </section>
      </div>
    </>
  );
}
