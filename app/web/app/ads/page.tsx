import { adsView, VERDICT_MIN_FUNDED, type Verdict } from "@/lib/queries/ads";
import { creativeLibrary, GROUP_LABEL, tagCards } from "@/lib/queries/creatives";
import { MEDIA_ALLOWANCE } from "@/lib/config";
import { aud0, aud2, int, pct } from "@/lib/format";
import { FakeDataNote, PageHeader } from "@/components/ui";
import { pickMonth } from "@/lib/period";

export const dynamic = "force-dynamic";

const DASHED = { background: "#f8fafc", color: "var(--ink-2)", border: "1px dashed var(--ink-3)" };
const VERDICT_STYLE: Record<Verdict, { cls: string; style?: React.CSSProperties }> = {
  Scale: { cls: "b-good" },
  Keep: { cls: "b-grey" },
  Stop: { cls: "b-bad" },
  "Cut bid": { cls: "b-bad" },
  "Not enough data": { cls: "", style: DASHED },
  "Block + compliance": { cls: "", style: { background: "var(--ink)", color: "#fff" } },
};

function VerdictBadge({ v }: { v: Verdict }) {
  const s = VERDICT_STYLE[v];
  return (
    <span className={`badge ${s.cls}`} style={s.style}>
      {v}
    </span>
  );
}

export default async function AdsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { month, all } = await pickMonth((await searchParams).month);
  const v = await adsView(month);
  // Tag cards: the creative engine's last 90 days, not the picked month (lib/queries/creatives.ts).
  const { best, angle, worstHook } = tagCards((await creativeLibrary()).tags);
  const cards = [
    { label: "BEST TAG", t: best },
    { label: "BEST ANGLE", t: angle },
    { label: "WORST HOOK", t: worstHook },
  ];
  const over = (cpf: number | null) => cpf !== null && cpf > MEDIA_ALLOWANCE * 1.25;

  return (
    <>
      <PageHeader
        title="Ads & keywords"
        subtitle={`Which ads, words and creators produce funded borrowers – ranked on cost per funded, not clicks – ${month.label}`}
        href="/ads"
        month={month}
        months={all}
      />
      <FakeDataNote>
        Spend and conversions fall in the month they happened; fees and net value come from the
        borrowers first funded that month.
      </FakeDataNote>

      <div className="kpis">
        {cards.map(({ label, t }) => (
          <div className="kpi" key={label}>
            <div className="kpi-label" style={{ fontWeight: 600, color: "var(--blue-ink)" }}>
              {label} · last 90 days
            </div>
            <div style={{ fontSize: 18, fontWeight: 700, marginTop: 6 }}>
              {t ? `${GROUP_LABEL[t.tag_group]}: ${t.tag_label}` : "Not enough data yet"}
            </div>
            <div className="kpi-sub">
              {t
                ? `${aud0(t.cpf_shrunk)} per funded (likely ${aud0(t.cpf_low)}–${aud0(t.cpf_high)}) · ${int(t.funded)} funded · ${t.n_creatives} creatives`
                : "Needs 30 funded across 2+ creatives"}
            </div>
          </div>
        ))}
      </div>

      <section className="card" aria-labelledby="ads-h">
        <h2 id="ads-h">Ads</h2>
        <p className="sub">
          Ranked on cost per funded. A verdict appears only after {VERDICT_MIN_FUNDED} funded borrowers.
          Tags and what resonates: Creative library.
        </p>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Ad</th>
                <th scope="col" className="l">Channel</th>
                <th scope="col">Spend</th>
                <th scope="col">CTR</th>
                <th scope="col">Cost per download</th>
                <th scope="col">Funded</th>
                <th scope="col">Cost per funded</th>
                <th scope="col">90-day net return per A$1</th>
                <th scope="col" className="l">Verdict</th>
              </tr>
            </thead>
            <tbody>
              {v.ads.map((r) => (
                <tr key={r.ad_id}>
                  <th scope="row" style={{ whiteSpace: "normal" }}>{r.ad_name}</th>
                  <td className="l">{r.channel_name}</td>
                  <td>{aud0(r.spend)}</td>
                  <td>{pct(r.ctr, 2)}</td>
                  <td>{aud2(r.cost_per_download)}</td>
                  <td>{int(r.funded)}</td>
                  <td style={{ fontWeight: 700, color: over(r.cost_per_funded) ? "var(--rust)" : undefined }}>
                    {aud2(r.cost_per_funded)}
                  </td>
                  <td>{r.net_return_90d_per_aud === null ? "not yet" : aud2(r.net_return_90d_per_aud)}</td>
                  <td className="l">
                    <VerdictBadge v={r.verdict} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="foot">
          Verdict: Scale at or under {aud2(MEDIA_ALLOWANCE * 0.75)} per funded (75% of the{" "}
          {aud2(MEDIA_ALLOWANCE)} media allowance), Keep up to 25% over the allowance, Stop beyond. 90-day
          return uses net value (fees minus credit loss, funding and payment costs) on spend at least 90
          days old.
        </p>
      </section>

      <section className="card" aria-labelledby="kw-h">
        <h2 id="kw-h">Search keywords and search terms</h2>
        <p className="sub">
          Google Search and Apple Search Ads, joined to funded borrowers. Risky phrases are flagged for
          compliance.
        </p>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l">Keyword</th>
                <th scope="col" className="l">Theme</th>
                <th scope="col" className="l">Platform</th>
                <th scope="col">Spend</th>
                <th scope="col">Signed up</th>
                <th scope="col">Funded</th>
                <th scope="col">Cost per funded</th>
                <th scope="col" className="l">Action</th>
              </tr>
            </thead>
            <tbody>
              {v.keywords.map((r) => (
                <tr key={`${r.channel_name}|${r.keyword}|${r.search_term ?? ""}`}>
                  <th scope="row">
                    {r.search_term ?? r.keyword}
                    {r.search_term ? (
                      <div style={{ fontSize: 12, fontWeight: 400, color: "var(--ink-2)" }}>
                        search term under &ldquo;{r.keyword}&rdquo;
                      </div>
                    ) : null}
                  </th>
                  <td className="l">
                    {r.risky ? "Risky" : r.is_brand ? "Brand" : "Non-brand"} ·{" "}
                    {r.search_term ? "search term" : "keyword"}
                  </td>
                  <td className="l">{r.channel_name}</td>
                  <td>{aud0(r.spend)}</td>
                  <td>{int(r.signed_up)}</td>
                  <td>{int(r.funded)}</td>
                  <td
                    style={{
                      fontWeight: 700,
                      color: r.risky || over(r.cost_per_funded) ? "var(--rust)" : undefined,
                    }}
                  >
                    {aud2(r.cost_per_funded)}
                  </td>
                  <td className="l">
                    <VerdictBadge v={r.verdict} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="foot">
          Apple Search Ads gives no search term to Singular, so its terms carry no sign-ups or funded and
          only keywords are listed. Match type isn&apos;t in the marts yet. Brand = contains
          &ldquo;paid2day&rdquo;, &ldquo;paid 2 day&rdquo; or &ldquo;paytime&rdquo;.
        </p>
      </section>
    </>
  );
}
