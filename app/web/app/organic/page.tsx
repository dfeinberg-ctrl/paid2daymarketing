import { organicView, SOURCE_LABEL, type DayRow } from "@/lib/queries/organic";
import { pickMonth } from "@/lib/period";
import { MEDIA_ALLOWANCE } from "@/lib/config";
import { aud0, aud2, int, pct } from "@/lib/format";
import { BarChart, FakeDataNote, Kpi, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

/** Paid vs organic funded by day: two lines, no axes beyond first/last day and the peak. */
function DailyLines({ days }: { days: DayRow[] }) {
  const W = 600;
  const H = 160;
  const max = Math.max(1, ...days.map((d) => Math.max(d.paid_funded, d.organic_funded)));
  const pts = (k: "paid_funded" | "organic_funded") =>
    days
      .map((d, i) => `${(i * W) / Math.max(1, days.length - 1)},${H - (H * d[k]) / max}`)
      .join(" ");
  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        height={H}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Funded borrowers per day, paid and organic, ${days[0]?.date_day} to ${days.at(-1)?.date_day}; peak ${int(max)} a day`}
      >
        <polyline points={pts("paid_funded")} fill="none" stroke="var(--blue)" strokeWidth={2} />
        <polyline points={pts("organic_funded")} fill="none" stroke="var(--amber)" strokeWidth={2} />
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, color: "var(--ink-2)" }}>
        <span>{days[0]?.date_day}</span>
        <span>
          <span style={{ color: "var(--blue)", fontWeight: 700 }}>━</span> Paid funded ·{" "}
          <span style={{ color: "var(--amber)", fontWeight: 700 }}>━</span> Organic funded · peak{" "}
          {int(max)}/day
        </span>
        <span>{days.at(-1)?.date_day}</span>
      </div>
    </div>
  );
}

export default async function OrganicPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { month, all } = await pickMonth((await searchParams).month);
  const v = await organicView(month);
  const funded = v.sources.reduce((a, s) => a + s.funded, 0);
  const installs = v.sources.reduce((a, s) => a + s.installs, 0);

  return (
    <>
      <PageHeader
        title="SEO & organic"
        subtitle={`Organic traced to funded borrowers, with the same cost per funded as paid – ${month.label}`}
        href="/organic"
        month={month}
        months={all}
      />
      <FakeDataNote>
        Organic funded by source is a modelled split (organic funded × each source&apos;s share of
        organic installs).
      </FakeDataNote>

      <div className="kpis">
        <Kpi label="Paid CAC" value={aud2(v.paidCac)} sub="paid spend ÷ paid funded" />
        <Kpi
          hero
          label="Blended CAC"
          value={aud2(v.blendedCac)}
          sub="paid + SEO cost ÷ paid + organic funded"
        />
        <Kpi
          label="Organic funded"
          value={int(v.organicFunded)}
          sub={`${pct(v.organicShare)} of all funded borrowers`}
        />
        <Kpi
          label="SEO cost per funded"
          value={aud2(v.seoCostPerFunded)}
          sub={`${aud0(v.seoCost)} content, agency and tools · allowance ${aud2(MEDIA_ALLOWANCE)}`}
        />
      </div>

      <div className="grid2">
        <section className="card" aria-labelledby="src-h">
          <h2 id="src-h">Organic installs and funded by source</h2>
          <p className="sub">App Store search excludes Apple Search Ads; web excludes Google Search and affiliates</p>
          <div className="tablewrap">
            <table className="t">
              <thead>
                <tr>
                  <th scope="col" className="l">Source</th>
                  <th scope="col">Installs</th>
                  <th scope="col">Signed up</th>
                  <th scope="col">Funded</th>
                  <th scope="col">Fees to date</th>
                </tr>
              </thead>
              <tbody>
                {v.sources.map((s) => (
                  <tr key={s.source}>
                    <th scope="row">
                      {SOURCE_LABEL[s.source] ?? s.source}
                      {s.installs_modelled ? (
                        <span className="badge b-grey" style={{ marginLeft: 8 }}>
                          installs modelled
                        </span>
                      ) : null}
                    </th>
                    <td>{int(s.installs)}</td>
                    <td>{int(s.signed_up)}</td>
                    <td>{int(s.funded)}</td>
                    <td>{aud0(s.fees)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <th scope="row" className="l">All organic</th>
                  <td>{int(installs)}</td>
                  <td>{int(v.sources.reduce((a, s) => a + s.signed_up, 0))}</td>
                  <td>{int(funded)}</td>
                  <td>{aud0(v.sources.reduce((a, s) => a + s.fees, 0))}</td>
                </tr>
              </tfoot>
            </table>
          </div>
          <p className="foot">Sign-ups, funded and fees per source are modelled; whole numbers are rounded.</p>
        </section>

        <section className="card" aria-labelledby="bar-h">
          <h2 id="bar-h">Organic funded by source</h2>
          <p className="sub">Modelled split of {int(funded)} organic funded borrowers</p>
          <BarChart
            label="Organic funded borrowers by source"
            format={(n) => int(n)}
            rows={v.sources.map((s) => ({
              label: (SOURCE_LABEL[s.source] ?? s.source).replace(" (web search → site → store)", ""),
              value: s.funded,
              title: `${SOURCE_LABEL[s.source]}: ${int(s.installs)} installs, ${int(s.funded)} funded`,
            }))}
          />
        </section>
      </div>

      <section className="card" aria-labelledby="pg-h">
        <h2 id="pg-h">SEO landing pages, ranked by funded borrowers</h2>
        <p className="sub">
          All months in the data (August and November 2026): the landing-page mart has no date yet.
          Installs, funded and fees are the SEO totals split by store-badge clicks, so every row is
          modelled.
        </p>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Landing page</th>
                <th scope="col" className="l">Query group</th>
                <th scope="col">Clicks</th>
                <th scope="col">Store clicks</th>
                <th scope="col">Installs</th>
                <th scope="col">Funded</th>
                <th scope="col">Fees to date</th>
                <th scope="col" className="l">Basis</th>
              </tr>
            </thead>
            <tbody>
              {v.pages.map((p) => (
                <tr key={`${p.landing_page}|${p.query_group}`}>
                  <th scope="row">{p.landing_page}</th>
                  <td className="l">{p.query_group.replace("_", "-")}</td>
                  <td>{int(p.clicks)}</td>
                  <td>{int(p.store_clicks)}</td>
                  <td>{int(p.installs)}</td>
                  <td>{int(p.funded)}</td>
                  <td>{aud0(p.fees)}</td>
                  <td className="l">{p.is_modelled ? <span className="badge b-grey">modelled</span> : "measured"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="foot">
          Anonymised = queries Search Console withholds. Persona = queries naming a kind of worker (e.g.
          &ldquo;pay advance for nurses&rdquo;).
        </p>
      </section>

      <div className="grid2">
        <section className="card" aria-labelledby="day-h">
          <h2 id="day-h">Paid vs organic funded by day</h2>
          <p className="sub">{month.label}</p>
          <DailyLines days={v.days} />
        </section>
        <section className="card" aria-labelledby="brand-h">
          <h2 id="brand-h">Brand search trend vs paid spend</h2>
          <p className="sub">Not built yet</p>
          <p style={{ fontSize: 14, color: "var(--ink-2)", margin: 0, lineHeight: 1.5 }}>
            Needs Search Console brand queries by day (step 5). It will show how much &ldquo;organic&rdquo;
            demand paid media drives. No figures are shown until that data exists.
          </p>
        </section>
      </div>
    </>
  );
}
