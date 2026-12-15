import Link from "next/link";
import {
  ARREARS_LIMIT,
  DIMENSIONS,
  highlights,
  personaRows,
  personaVerdict,
  pickDimension,
  type PersonaRow,
  type PersonaVerdict,
} from "@/lib/queries/personas";
import { MEDIA_ALLOWANCE, PERSONA_MIN_RECOMMEND, PERSONA_MIN_SHOW } from "@/lib/config";
import { aud0, aud2, int, pct } from "@/lib/format";
import { FakeDataNote, Kpi, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const PERIOD = "All funded borrowers to date (August and November 2026 cohorts)";
const HIDDEN = `Hidden: under ${PERSONA_MIN_SHOW} funded borrowers`;

const DASHED = { background: "#f8fafc", color: "var(--ink-2)", border: "1px dashed var(--ink-3)" };
const VERDICT: Record<PersonaVerdict, { cls: string; text: string; style?: React.CSSProperties }> = {
  Scale: { cls: "b-good", text: "Scale" },
  Keep: { cls: "b-grey", text: "Keep" },
  Watch: { cls: "b-warn", text: "Watch" },
  "No verdict": { cls: "", text: `Under ${PERSONA_MIN_RECOMMEND} – no verdict`, style: DASHED },
  Hidden: { cls: "", text: "Hidden", style: DASHED },
};

const name = (r: PersonaRow | undefined) =>
  r ? `${r.value} (${DIMENSIONS.find((d) => d.key === r.dimension)!.label.toLowerCase()})` : "–";

const SAMPLE = <span style={{ color: "var(--rust)" }}>sample</span>;
const tag = (t: string) => (
  <span
    key={t}
    style={{
      display: "inline-block",
      padding: "2px 8px",
      borderRadius: 6,
      background: "#f1f5f9",
      color: "#334155",
      fontSize: 11,
      fontWeight: 500,
      margin: "4px 4px 0 0",
    }}
  >
    {t}
  </span>
);

export default async function PersonasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const dim = pickDimension((await searchParams).dim);
  const d = DIMENSIONS.find((x) => x.key === dim)!;
  const all = await personaRows();
  const rows = all.filter((r) => r.dimension === dim);
  const h = highlights(all);
  const regions = all.filter((r) => r.dimension === "sa4_name");
  const maxRegion = Math.max(1, ...regions.map((r) => r.funded ?? 0));

  return (
    <>
      <PageHeader
        title="Personas"
        subtitle="Which kinds of people become good borrowers – cheap to acquire, repeat, and repay on time"
      >
        <span className="pill" aria-current="true">
          {PERIOD}
        </span>
      </PageHeader>
      <FakeDataNote>
        Aggregates only. Groups under {PERSONA_MIN_SHOW} funded borrowers are hidden and none under{" "}
        {PERSONA_MIN_RECOMMEND} gets a verdict. No credit-reporting or bank data is used.
      </FakeDataNote>

      <div className="kpis">
        <Kpi
          label="CHEAPEST TO ACQUIRE"
          value={<span style={{ fontSize: 18 }}>{name(h.cheapest)}</span>}
          sub={`${aud2(h.cheapest?.cost_per_funded)} per funded · ${int(h.cheapest?.funded)} funded · ${pct(h.cheapest?.arrears_rate)} arrears`}
        />
        <Kpi
          label="HIGHEST FEES"
          value={<span style={{ fontSize: 18 }}>{name(h.highestFees)}</span>}
          sub={`${aud2(h.highestFees?.fees_90d_per_funded)} 90-day fees per borrower`}
        />
        <Kpi
          label="BEST NET VALUE"
          value={<span style={{ fontSize: 18 }}>{name(h.bestNet)}</span>}
          sub={`${aud2(h.bestNet?.net_90d_per_funded)} 90-day net value per borrower`}
        />
        <Kpi
          label="WATCH"
          value={<span style={{ fontSize: 18 }}>{name(h.watch)}</span>}
          sub={`${pct(h.watch?.arrears_rate)} arrears – ${
            (h.watch?.arrears_rate ?? 0) > ARREARS_LIMIT ? "above" : "within"
          } the ${pct(ARREARS_LIMIT, 0)} limit`}
        />
      </div>

      <section className="card" aria-labelledby="dim-h">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            marginBottom: 12,
          }}
        >
          <div>
            <h2 id="dim-h" style={{ margin: "0 0 4px" }}>
              Funded borrowers by {d.label.toLowerCase()}
            </h2>
            <p style={{ margin: 0, fontSize: 13, color: "var(--ink-2)" }}>
              {d.note} Verdicts weigh cost per funded and arrears together.
            </p>
          </div>
          <nav aria-label="Persona dimension" className="pills">
            {DIMENSIONS.map((x) => (
              <Link
                key={x.key}
                className="pill"
                href={`/personas?dim=${x.key}`}
                aria-current={x.key === dim ? "true" : undefined}
                style={{ minHeight: 44 }}
              >
                {x.label}
              </Link>
            ))}
          </nav>
        </div>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Group</th>
                <th scope="col">Funded</th>
                <th scope="col">Share</th>
                <th scope="col">Organic funded</th>
                <th scope="col">Cost per funded</th>
                <th scope="col">90-day fees per borrower</th>
                <th scope="col">90-day net value per borrower</th>
                <th scope="col">Arrears</th>
                <th scope="col">Hardship</th>
                <th scope="col" className="l">Verdict</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const v = VERDICT[personaVerdict(r)];
                const badge = (
                  <span className={`badge ${v.cls}`} style={v.style}>
                    {v.text}
                  </span>
                );
                if (r.is_hidden)
                  return (
                    <tr key={r.value} className="muted">
                      <th scope="row">{r.value}</th>
                      <td colSpan={8} className="l">
                        {HIDDEN}
                      </td>
                      <td className="l">{badge}</td>
                    </tr>
                  );
                const high = (r.arrears_rate ?? 0) > ARREARS_LIMIT;
                return (
                  <tr key={r.value}>
                    <th scope="row">{r.value}</th>
                    <td>{int(r.funded)}</td>
                    <td>{pct(r.share_of_funded)}</td>
                    <td>{int(r.organic_funded, `< ${PERSONA_MIN_SHOW}`)}</td>
                    <td>{aud2(r.cost_per_funded)}</td>
                    <td>{aud0(r.fees_90d_per_funded)}</td>
                    <td>{aud0(r.net_90d_per_funded)}</td>
                    <td style={high ? { color: "var(--rust)", fontWeight: 700 } : undefined}>
                      {pct(r.arrears_rate)}
                    </td>
                    <td>{pct(r.hardship_rate)}</td>
                    <td className="l">{badge}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="foot">
          No &ldquo;all borrowers&rdquo; row, so no hidden group can be worked out by subtraction. Cost
          per funded averages the paid borrowers&apos; channel cost per funded (organic borrowers left
          out). 90-day fees
          and net value cover borrowers at least 90 days past funding. A blank arrears or hardship rate
          means too few borrowers to show. Scale: within the {aud2(MEDIA_ALLOWANCE)} allowance and
          arrears at or under {pct(ARREARS_LIMIT, 0)}; Watch: arrears above it. Funded rate (signed up →
          funded) needs a sign-up count by persona, which the mart doesn&apos;t have yet.
        </p>
      </section>

      <div className="grid2" style={{ alignItems: "start" }}>
        <section
          className="card"
          aria-labelledby="sp-h"
          style={{ borderColor: "var(--blue)", boxShadow: "inset 4px 0 0 var(--blue)" }}
        >
          <div className="eyebrow" style={{ color: "var(--blue-ink)" }}>
            Persona spotlight · {SAMPLE}
          </div>
          <h2 id="sp-h" style={{ margin: "6px 0 2px", fontFamily: "'Space Grotesk', sans-serif", fontSize: 22 }}>
            Nurse · fortnightly · NSW
          </h2>
          <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--ink-2)" }}>
            Sample from the mockup: combined personas (job × pay cycle × state) aren&apos;t in the mart yet.
          </p>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, fontSize: 13, color: "var(--ink-2)" }}>
            {[
              ["Funded", "148"],
              ["Cost per funded", "A$38.10"],
              ["90-day fees", "A$56"],
              ["Payback", "3.3 months"],
              ["2nd advance in 60 days", "84%"],
              ["Arrears", "0.9%"],
            ].map(([k, val]) => (
              <div key={k}>
                {k}
                <div style={{ fontSize: 18, fontWeight: 700, color: "var(--ink)" }}>{val}</div>
              </div>
            ))}
          </div>
          <p style={{ margin: "14px 0 0", fontSize: 13, lineHeight: 1.5 }}>
            Write-a-brief comes with the AI layer; a person approves any copy (rule 5).
          </p>
        </section>

        <section className="card" aria-labelledby="tg-h">
          <h2 id="tg-h" style={{ marginBottom: 4 }}>
            How targeting uses this · {SAMPLE}
          </h2>
          <p style={{ margin: "0 0 12px", fontSize: 13, color: "var(--ink-2)" }}>
            Pushed to ad platforms every Monday as rules, never as lists of people. Not built yet.
          </p>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Job-title interests (Meta, TikTok, Snapchat)</div>
          <div style={{ marginBottom: 12 }}>
            {["Registered nurse", "Aged care worker", "Teacher aide", "Paramedic", "Police officer"].map(tag)}
          </div>
          <div style={{ fontSize: 13, fontWeight: 600 }}>Exclusion list</div>
          <div>
            {[
              "Borrowers in hardship",
              "3+ consecutive advances",
              `Regions with arrears above ${pct(ARREARS_LIMIT, 0)}`,
              "Under 18",
            ].map(tag)}
          </div>
          <p
            style={{
              margin: "14px 0 0",
              padding: "10px 12px",
              borderRadius: 8,
              background: "#f8fafc",
              fontSize: 12,
              color: "var(--ink-2)",
              lineHeight: 1.5,
            }}
          >
            Privacy: aggregates only, no personal data leaves Paytime. Groups under {PERSONA_MIN_SHOW}{" "}
            funded borrowers are hidden.
          </p>
        </section>

        <section className="card" aria-labelledby="rg-h">
          <h2 id="rg-h" style={{ marginBottom: 4 }}>
            Region view
          </h2>
          <p style={{ margin: "0 0 10px", fontSize: 13, color: "var(--ink-2)" }}>
            SA4s by funded borrowers, with cost per funded. SEIFA decile isn&apos;t in the mart yet.
          </p>
          {regions.map((r) => (
            <div
              key={r.value}
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(150px,1.4fr) 2fr 72px",
                gap: 10,
                alignItems: "center",
                fontSize: 13,
                padding: "6px 0",
              }}
            >
              <span>{r.value}</span>
              {r.is_hidden ? (
                <span style={{ color: "var(--ink-2)" }}>{HIDDEN}</span>
              ) : (
                <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ flex: 1, height: 10, background: "var(--blue-bg)", borderRadius: 999 }}>
                    <i
                      style={{
                        display: "block",
                        height: 10,
                        width: `${(100 * (r.funded ?? 0)) / maxRegion}%`,
                        background: "var(--blue)",
                        borderRadius: 999,
                      }}
                    />
                  </span>
                  {int(r.funded)}
                </span>
              )}
              <span style={{ textAlign: "right" }}>{r.is_hidden ? "" : aud2(r.cost_per_funded)}</span>
            </div>
          ))}
        </section>
      </div>
    </>
  );
}
