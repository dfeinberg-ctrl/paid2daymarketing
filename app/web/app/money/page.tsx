import Link from "next/link";
import { moneyView } from "@/lib/queries/money";
import { pickMonth } from "@/lib/period";
import { MEDIA_ALLOWANCE } from "@/lib/config";
import { aud0, aud2, dec1, int } from "@/lib/format";
import { BarChart, FakeDataNote, Kpi, PageHeader, StatusBadge } from "@/components/ui";

export const dynamic = "force-dynamic";

const BAR_COLOR = { Within: "var(--blue)", "Up to 25% over": "var(--amber)", Over: "var(--rust)" };

export default async function MoneyPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { month, all } = await pickMonth((await searchParams).month);
  const v = await moneyView(month);
  const p = v.paid;
  const notYet = (r: { return90d: number | null }) =>
    r.return90d === null ? "not yet" : aud2(r.return90d);

  return (
    <>
      <PageHeader
        title="Money view"
        subtitle={`Which channels are making us money – ${month.label}, all paid channels`}
        href="/money"
        month={month}
        months={all}
      />
      <FakeDataNote />

      <div className="kpis">
        <Kpi label="Media spend" value={aud0(p.spend)} sub={`${v.paidChannels} channels`} />
        <Kpi label="Funded borrowers" value={int(p.funded)} sub={`from ${int(p.downloads)} downloads`} />
        <Kpi
          hero
          label="Cost per funded borrower"
          value={aud2(p.costPerFunded)}
          sub={`Allowance ${aud2(MEDIA_ALLOWANCE)} · ${p.status === "Within" ? "within" : "over"}`}
        />
        <Kpi
          label="Fees to date"
          value={aud0(p.fees)}
          sub="from borrowers funded this month; grows as they borrow again"
        />
        <Kpi
          label="Payback"
          value={`${dec1(p.paybackMonths)} months`}
          sub={
            p.return90d === null
              ? "90-day return: not yet (borrowers under 90 days)"
              : `${aud2(p.return90d)} back per A$1 in 90 days`
          }
        />
        <Kpi label="Blended CAC" value={aud2(v.blendedCac)} sub="paid + SEO cost ÷ paid + organic funded" />
      </div>

      <section className="card" aria-labelledby="ch-h">
        <h2 id="ch-h">By channel</h2>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Channel</th>
                <th scope="col">Spend</th>
                <th scope="col">Downloads</th>
                <th scope="col">Signed up</th>
                <th scope="col">Funded</th>
                <th scope="col">Cost per funded</th>
                <th scope="col">Fees to date</th>
                <th scope="col">90-day return per A$1</th>
                <th scope="col">Payback</th>
                <th scope="col" className="l">Status</th>
              </tr>
            </thead>
            <tbody>
              {v.channels.map((r) => {
                const paid = r.is_paid && r.channel !== "other";
                return (
                  <tr key={r.channel} className={paid ? undefined : "muted"}>
                    <th scope="row">{r.channel_name}</th>
                    <td>{aud0(r.spend)}</td>
                    <td>{int(r.downloads)}</td>
                    <td>{int(r.signed_up)}</td>
                    <td>{int(r.funded)}</td>
                    <td style={{ fontWeight: 700 }}>{aud2(r.costPerFunded)}</td>
                    <td>{aud0(r.fees)}</td>
                    <td>{paid ? notYet(r) : "–"}</td>
                    <td>{r.paybackMonths === null ? "–" : `${dec1(r.paybackMonths)} mo`}</td>
                    <td className="l">{paid ? <StatusBadge status={r.status} /> : "–"}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row" className="l">All paid channels</th>
                <td>{aud0(p.spend)}</td>
                <td>{int(p.downloads)}</td>
                <td>{int(p.signed_up)}</td>
                <td>{int(p.funded)}</td>
                <td>{aud2(p.costPerFunded)}</td>
                <td>{aud0(p.fees)}</td>
                <td>{notYet(p)}</td>
                <td>{dec1(p.paybackMonths)} mo</td>
                <td className="l">{p.status}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="foot">
          Organic&apos;s spend is the SEO and content cost. Other (unmapped partner) holds installs from
          an ad network the channel mapping doesn&apos;t know yet. 90-day return uses net value (fees
          minus credit loss, funding cost and payment fees) and reads &ldquo;not yet&rdquo; until
          borrowers are 90 days past funding.
        </p>
      </section>

      <div className="grid2">
        <section className="card" aria-labelledby="bar-h">
          <h2 id="bar-h">Cost per funded borrower vs allowance</h2>
          <p className="sub">
            Dashed line = {aud2(MEDIA_ALLOWANCE)} media allowance (A$65 target less fixed costs)
          </p>
          <BarChart
            label="Cost per funded borrower by paid channel against the media allowance"
            format={(n) => aud0(n)}
            reference={{ value: MEDIA_ALLOWANCE, label: `Allowance ${aud0(MEDIA_ALLOWANCE)}` }}
            rows={v.channels
              .filter((r) => r.is_paid && r.costPerFunded !== null)
              .map((r) => ({
                label: r.channel_name.replace(" / PMax / YouTube", "").replace(" & comparison", ""),
                value: r.costPerFunded!,
                color: r.status ? BAR_COLOR[r.status] : undefined,
                title: `${r.channel_name}: ${aud2(r.costPerFunded)} per funded, ${r.status}`,
              }))}
          />
        </section>
        <section
          className="card card-dark"
          aria-labelledby="next-h"
          style={{ display: "flex", flexDirection: "column", gap: 12 }}
        >
          <div className="eyebrow">From this week&apos;s AI insights · sample</div>
          <h2 id="next-h" style={{ margin: 0 }}>
            Where the next A$10,000 should go
          </h2>
          <ol style={{ margin: 0, paddingLeft: 20, fontSize: 14, lineHeight: 1.6 }}>
            <li>
              Move A$6,000 from Google Search generic terms to Apple Search Ads and Google App
              campaigns.
            </li>
            <li>Keep Snapchat as a capped test with 21+ employed targeting until 30 funded borrowers.</li>
            <li>Brief 3 new nurse-persona videos on the &ldquo;bills before payday&rdquo; angle.</li>
          </ol>
          <Link
            href="/insights"
            style={{
              alignSelf: "flex-start",
              minHeight: 44,
              display: "inline-flex",
              alignItems: "center",
              padding: "0 16px",
              borderRadius: 8,
              background: "#fff",
              color: "var(--ink)",
              fontWeight: 600,
              fontSize: 14,
              textDecoration: "none",
            }}
          >
            Open Monday insights
          </Link>
        </section>
      </div>
    </>
  );
}
