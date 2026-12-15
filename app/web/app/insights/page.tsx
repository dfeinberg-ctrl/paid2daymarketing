import { FakeDataNote, PageHeader } from "@/components/ui";
import { latestReport, type Draft, type Point } from "@/lib/queries/creatives";
import { Changes } from "./Changes";
import { BTN, GHOST } from "./data";

export const dynamic = "force-dynamic";

const K = { fontSize: 12, fontWeight: 600, letterSpacing: "0.05em", textTransform: "uppercase" } as const;
const COL = { display: "flex", flexDirection: "column", gap: 12 } as const;
const GRID = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 } as const;
const P = { margin: 0, fontSize: 14, lineHeight: 1.55 } as const;
const H2 = { margin: 0, fontSize: 17, fontWeight: 600 } as const;
const SUB = { margin: 0, fontSize: 13, color: "var(--ink-2)" } as const;
const LINE = { display: "flex", justifyContent: "space-between", gap: 16, fontSize: 14 } as const;
const DEMO = "Not built yet";

function Points({ items }: { items: Point[] }) {
  if (!items.length) return <p style={SUB}>Nothing this week.</p>;
  return items.map((p) => (
    <p key={p.lead} style={P}>
      <strong>{p.lead}</strong> {p.text}
    </p>
  ));
}

function Rows({ rows }: { rows: [string, string][] }) {
  if (!rows.length) return <p style={SUB}>Nothing this week.</p>;
  return rows.map(([l, v], i) => (
    <div key={l} style={i === 0 ? { ...LINE, paddingTop: 6 } : LINE}>
      <span>{l}</span>
      <span style={{ fontWeight: 600, textAlign: "right" }}>{v}</span>
    </div>
  ));
}

function Status({ d }: { d: Draft }) {
  return d.compliance_status === "blocked" ? (
    <span className="badge b-bad" title={d.compliance_issues}>Blocked: {d.compliance_issues}</span>
  ) : (
    <span className="badge b-warn">Needs approval · {d.approver_role}</span>
  );
}

export default async function InsightsPage() {
  const got = await latestReport();
  if (!got) {
    return (
      <>
        <PageHeader title="Monday AI insights" subtitle="No report yet" />
        <div role="note" className="note">
          Run <code>uv run python -m ai.monday_report --no-llm</code> after <code>dbt build</code> (or without{" "}
          <code>--no-llm</code> to have Claude word it), then reload.
        </div>
      </>
    );
  }
  const { report: r, drafts } = got;
  const headlines = drafts.filter((d) => d.kind === "headline");
  const blocked = r.compliance.blocked;

  return (
    <>
      <PageHeader title="Monday AI insights" subtitle={`Week of ${r.week_of} · ${r.subtitle}`}>
        <span className={`badge ${blocked ? "b-bad" : "b-good"}`} style={{ padding: "6px 12px", fontSize: 13, alignSelf: "center" }}>
          Compliance check: {r.compliance.checked} drafts · {blocked} blocked
        </span>
        <button type="button" style={GHOST} disabled title={DEMO}>
          Email to team (not built)
        </button>
      </PageHeader>
      <FakeDataNote>
        Written {r.model === "template" ? "from templates (no AI call)" : `by ${r.model}`} on{" "}
        {r.generated_at.slice(0, 10)}. Every figure and verdict comes from dbt; the AI only words them.
      </FakeDataNote>

      <section aria-labelledby="sum-h" className="card card-dark" style={{ padding: 22 }}>
        <div style={{ ...K, color: "#93c5fd" }}>The week in one line</div>
        <h2 id="sum-h" style={{ margin: "8px 0 0", fontSize: 21, fontWeight: 600, lineHeight: 1.4 }}>
          {r.one_line}
        </h2>
      </section>

      <div style={GRID}>
        <section aria-labelledby="w-h" className="card" style={COL}>
          <h2 id="w-h" style={{ ...K, margin: 0, color: "var(--blue-ink)" }}>What&apos;s working</h2>
          <Points items={r.working} />
        </section>
        <section aria-labelledby="n-h" className="card" style={COL}>
          <h2 id="n-h" style={{ ...K, margin: 0, color: "#7c2d12" }}>What isn&apos;t</h2>
          <Points items={[...r.not_working, ...r.fatigued]} />
        </section>
      </div>

      <section aria-labelledby="ch-h" className="card" style={COL}>
        <h2 id="ch-h" style={H2}>Three changes for this week</h2>
        <p style={SUB}>Nothing changes until a person approves it, and approving here changes nothing yet.</p>
        <Changes changes={r.changes} />
      </section>

      <section aria-labelledby="b-h" style={COL}>
        <h2 id="b-h" style={H2}>New creator briefs</h2>
        <div style={GRID}>
          {r.briefs.map((b, i) => {
            const d = drafts.filter((x) => x.kind === "brief")[i];
            return (
              <article key={b.kicker} className="card" style={{ ...COL, gap: 8, fontSize: 14, lineHeight: 1.5 }}>
                <div style={{ ...K, color: "var(--ink-2)" }}>{b.kicker}</div>
                <div><strong>Persona:</strong> {b.persona}</div>
                <div><strong>Angle:</strong> {b.angle}</div>
                <div><strong>Hook line:</strong> {b.hook}</div>
                <div><strong>Must show:</strong> {r.must_show}</div>
                <div style={{ color: "#7c2d12" }}><strong>Never say:</strong> {r.never_say}</div>
                {d ? <div><Status d={d} /></div> : null}
              </article>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="hl-h" className="card" style={COL}>
        <h2 id="hl-h" style={H2}>Draft headlines</h2>
        <p style={SUB}>Checked against the copy rules; none goes live without approval.</p>
        {headlines.map((d) => (
          <div key={d.draft_id} style={{ ...LINE, alignItems: "center", flexWrap: "wrap" }}>
            <span>{d.text}</span>
            <Status d={d} />
          </div>
        ))}
        <button type="button" disabled title={DEMO} style={{ ...BTN, alignSelf: "flex-start", border: "none", background: "var(--ink)", color: "#fff", opacity: 0.7 }}>
          Send to compliance sign-off (not built)
        </button>
      </section>

      <div style={GRID}>
        <section aria-labelledby="nd-h" className="card" style={{ ...COL, gap: 8 }}>
          <h2 id="nd-h" style={H2}>Not enough data yet</h2>
          <p style={SUB}>No verdict until 30 funded borrowers across 2+ creatives</p>
          <Rows rows={r.not_enough_data} />
        </section>
        <section aria-labelledby="g-h" className="card" style={{ ...COL, gap: 8 }}>
          <h2 id="g-h" style={H2}>Responsible lending guardrails</h2>
          <p style={SUB}>An ad can&apos;t rank as a winner if its borrowers look stretched</p>
          <Rows rows={r.guardrails} />
        </section>
      </div>
    </>
  );
}
