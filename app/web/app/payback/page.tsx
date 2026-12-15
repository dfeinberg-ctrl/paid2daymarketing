import Link from "next/link";
import { paybackView, WINDOWS, type Basis, type CohortRow } from "@/lib/queries/payback";
import { toMonth } from "@/lib/period";
import { MONTHLY_FEES_PER_FUNDED } from "@/lib/config";
import { aud0, aud2, dec1, int, pct } from "@/lib/format";
import { BarChart, FakeDataNote, Kpi, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const ARREARS_LIMIT = 0.03; // guardrail: alert if any cohort passes 3%
const BAR_COLOR = { Within: "var(--blue)", "Up to 25% over": "var(--amber)", Over: "var(--rust)" };
const DASH = { color: "#64748B" };
const label = (d: string) => toMonth(d.slice(0, 7)).label;
const newest = (rows: CohortRow[], k: keyof CohortRow) => rows.filter((r) => r[k] !== null).at(-1);

export default async function PaybackPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const basis: Basis = sp.basis === "net" ? "net" : "fees";
  const by = sp.by === "channel";
  const v = await paybackView(basis);
  const href = (b: Basis, ch: boolean) => `/payback?basis=${b}${ch ? "&by=channel" : ""}`;
  const word = basis === "net" ? "Net value" : "Fees";

  const k90 = newest(v.cohorts, "w90");
  const k2nd = newest(v.cohorts, "second");
  const kArr = v.cohorts.at(-1)!;
  const overLimit = v.cohorts.filter((r) => (r.arrears ?? 0) > ARREARS_LIMIT);
  const rows = by ? v.byChannel : v.cohorts;

  return (
    <>
      <PageHeader
        title="Cohort payback"
        subtitle="When does a borrower pay back what we spent to get them? Borrowers grouped by the month they were first funded."
      >
        <Link className="pill" href={href(basis, false)} aria-current={by ? undefined : "true"}>All channels</Link>
        <Link className="pill" href={href(basis, true)} aria-current={by ? "true" : undefined}>By channel</Link>
        <Link className="pill" href={href("fees", by)} aria-current={basis === "fees" ? "true" : undefined}>Fees</Link>
        <Link className="pill" href={href("net", by)} aria-current={basis === "net" ? "true" : undefined}>Fees net of losses</Link>
      </PageHeader>
      <FakeDataNote>Ledger as of the latest advance in the data.</FakeDataNote>

      <div className="kpis">
        <Kpi
          label={`${word} per borrower, first 90 days`}
          value={aud0(k90?.w90)}
          sub={k90 ? `${label(k90.cohort_month)} cohort, all channels` : "no cohort is 90 days old yet"}
        />
        <Kpi
          hero
          label="Payback, steady state"
          value={`${dec1(v.paybackMonths)} months`}
          sub={`${aud2(v.paidCac)} media CAC ÷ ${aud2(MONTHLY_FEES_PER_FUNDED)} fees a month · ${label(v.latest)}, paid channels`}
        />
        <Kpi
          label="Took a 2nd advance"
          value={pct(k2nd?.second, 0)}
          sub={k2nd ? `within 60 days of the first · ${label(k2nd.cohort_month)} cohort` : "no cohort is 60 days old yet"}
        />
        <Kpi
          label="In arrears (guardrail)"
          value={pct(kArr.arrears)}
          sub={
            overLimit.length
              ? `${label(kArr.cohort_month)} cohort · over 3%: ${overLimit.map((r) => `${label(r.cohort_month)} ${pct(r.arrears)}`).join(", ")}`
              : `${label(kArr.cohort_month)} cohort · alert if any cohort passes 3%`
          }
        />
      </div>

      <section className="card" aria-labelledby="co-h">
        <h2 id="co-h" style={{ marginBottom: 4 }}>Cumulative {word.toLowerCase()} per funded borrower, by cohort</h2>
        <p className="sub" style={{ margin: "0 0 14px" }}>
          Blue = paid back its all-in cost. Dash = cohort not old enough yet.
          {basis === "net" ? " Net value = fees minus expected credit loss, funding cost and payment fees." : ""}
        </p>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Cohort</th>
                {by ? <th scope="col" className="l">Channel</th> : null}
                <th scope="col">Funded</th>
                <th scope="col">All-in cost each</th>
                {WINDOWS.map((w) => <th key={w} scope="col">{w} days</th>)}
                <th scope="col">2nd advance</th>
                <th scope="col">In arrears</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={`${r.cohort_month}-${r.channel}`}>
                  <th scope="row">{label(r.cohort_month)}</th>
                  {by ? <td className="l">{r.channel_name ?? r.channel}</td> : null}
                  <td>{int(r.funded)}</td>
                  <td>{aud2(r.all_in)}</td>
                  {WINDOWS.map((w) => {
                    const val = r[`w${w}`];
                    const back = val !== null && r.all_in !== null && val >= r.all_in;
                    return (
                      <td key={w} style={val === null ? DASH : back ? { background: "#DBEAFE", color: "var(--blue-ink)", fontWeight: 700 } : undefined}>
                        {aud0(val)}
                      </td>
                    );
                  })}
                  <td style={r.second === null ? DASH : undefined}>{pct(r.second, 0)}</td>
                  <td style={(r.arrears ?? 0) > ARREARS_LIMIT ? { color: "#7C2D12", fontWeight: 700 } : undefined}>
                    {pct(r.arrears)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="foot">
          All-in cost = media (or, for organic, SEO) spend per funded borrower plus fixed costs. In
          arrears over 3% is shown in rust.
        </p>
      </section>

      <section className="card" aria-labelledby="pb-h">
        <h2 id="pb-h" style={{ marginBottom: 4 }}>Months to pay back, by channel</h2>
        <p className="sub" style={{ margin: "0 0 16px" }}>
          Media cost per funded borrower ÷ average fees a month ({aud2(MONTHLY_FEES_PER_FUNDED)}) ·{" "}
          {label(v.latest)} cohort
        </p>
        <div style={{ maxWidth: 760 }}>
          <BarChart
            label="Months to pay back by paid channel"
            format={(n) => `${dec1(n)} mo`}
            rows={v.channels.map((c) => ({
              label: c.channel_name.replace(" / PMax / YouTube", "").replace(" & comparison", ""),
              value: c.months,
              color: c.status ? BAR_COLOR[c.status] : undefined,
              title: `${c.channel_name}: ${dec1(c.months)} months, ${c.status}`,
            }))}
          />
        </div>
      </section>
    </>
  );
}
