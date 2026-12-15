import Link from "next/link";
import { funnelView, people, USER_STAGES } from "@/lib/queries/funnel";
import { pickMonth } from "@/lib/period";
import { aud0, aud2, dec1, int, pct, ratio } from "@/lib/format";
import { FakeDataNote, Kpi, PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

const ROW: React.CSSProperties = {
  display: "grid",
  gridTemplateColumns: "200px minmax(0,1fr) 80px 70px 150px",
  alignItems: "center",
  gap: 12,
  fontSize: 13,
  padding: "6px 0",
  borderBottom: "1px solid #F1F5F9",
};
const LEAK = "#7C2D12";
const range = (lo: number | null, hi: number | null) =>
  lo === null || hi === null ? "" : `${dec1(lo * 100).replace(".0", "")}–${dec1(hi * 100).replace(".0", "")}%`;

export default async function FunnelPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const { month, all } = await pickMonth(sp.month);
  const channel = typeof sp.channel === "string" ? sp.channel : undefined;
  const v = await funnelView(month, channel);
  const picked = v.channels.find((c) => c.channel === channel);
  const href = (m: string, c?: string) => `/funnel?month=${m}${c ? `&channel=${c}` : ""}`;

  const s = v.stages;
  const p = (k: string) => people(s, k);
  const [impr, clicks, dl, funded] = [p("impressions"), p("clicks"), p("install"), p("first_advance_funded")];
  const dlToFunded = ratio(funded, dl);

  // The two lowest steps after downloads are shaded, as on the mockup.
  const lowest = s
    .filter((x) => x.stage_order > 3 && x.step !== null)
    .sort((a, b) => a.step! - b.step!)
    .slice(0, 2)
    .map((x) => x.stage);
  const leak = s
    .filter((x) => USER_STAGES.includes(x.stage) && x.step !== null)
    .sort((a, b) => a.step! - b.step!)[0];
  const cpf = ratio(v.spend, funded);
  // Cost per funded if the leak step converted 5 points better, everything else equal.
  const save5 = leak && cpf !== null ? cpf - (cpf * leak.step!) / (leak.step! + 0.05) : null;
  const minOf = (k: "downloadToSignedUp" | "bankToApproved" | "downloadToFunded") =>
    Math.min(...v.dropoff.map((r) => r[k] ?? Infinity));
  const worst = v.dropoff.at(-1);

  return (
    <>
      <PageHeader
        title="Funnel"
        subtitle={`Where we're losing people – impressions to first advance funded, ${month.label}, ${picked?.channel_name ?? "all paid channels"}`}
      >
        {all.map((m) => (
          <Link key={m.key} className="pill" href={href(m.key, picked?.channel)} aria-current={m.key === month.key ? "true" : undefined}>
            {m.label}
          </Link>
        ))}
      </PageHeader>
      <nav className="pills" aria-label="Channel">
        <Link className="pill" href={href(month.key)} aria-current={picked ? undefined : "true"}>
          All paid channels
        </Link>
        {v.channels.map((c) => (
          <Link key={c.channel} className="pill" href={href(month.key, c.channel)} aria-current={c.channel === picked?.channel ? "true" : undefined}>
            {c.channel_name}
          </Link>
        ))}
      </nav>
      <FakeDataNote />

      <div className="kpis">
        <Kpi label="Impressions" value={int(impr)} sub={`${pct(ratio(clicks, impr), 2)} click through`} />
        <Kpi label="Click → download" value={pct(ratio(dl, clicks))} sub={`${aud2(ratio(v.spend, dl))} per download`} />
        <Kpi
          label="Download → funded"
          value={pct(dlToFunded)}
          sub={dlToFunded ? `1 in ${dec1(1 / dlToFunded)} downloads` : undefined}
        />
        <Kpi label="Click → funded" value={pct(ratio(funded, clicks))} sub="Click Click assumed 2–5%" />
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "flex-start" }}>
        <section className="card" aria-labelledby="f-h" style={{ flex: "3 1 620px" }}>
          <h2 id="f-h" style={{ marginBottom: 4 }}>Clicks to funded</h2>
          <p className="sub" style={{ margin: "0 0 12px" }}>
            Bar = share of clicks still in the funnel. Step = conversion from the step above.
          </p>
          <div style={{ overflowX: "auto" }}>
            <div style={{ ...ROW, fontSize: 12, fontWeight: 600, color: "var(--ink-2)", minWidth: 600 }}>
              <span>Stage</span>
              <span>Share of clicks</span>
              <span style={{ textAlign: "right" }}>People</span>
              <span style={{ textAlign: "right" }}>Step</span>
              <span>Normal range</span>
            </div>
            {s
              .filter((x) => x.stage !== "impressions")
              .map((x) => {
                const hot = lowest.includes(x.stage);
                const last = x.stage === "first_advance_funded";
                return (
                  <div key={x.stage} style={{ ...ROW, minWidth: 600, background: hot ? "#FFF7ED" : undefined, borderBottom: last ? "none" : ROW.borderBottom }}>
                    <span style={{ fontWeight: last ? 700 : hot ? 600 : undefined, color: hot ? LEAK : undefined }}>
                      {x.stage_label}
                    </span>
                    <div>
                      <div
                        style={{
                          width: `${Math.min(100, (x.share ?? 0) * 100)}%`,
                          height: 16,
                          borderRadius: 4,
                          background: last ? "var(--ink)" : hot ? "var(--amber)" : "var(--blue)",
                        }}
                      />
                    </div>
                    <span style={{ textAlign: "right", fontWeight: last ? 700 : 600 }}>{int(x.people)}</span>
                    <span style={{ textAlign: "right", fontWeight: hot ? 700 : undefined, color: hot ? LEAK : undefined }}>
                      {x.stage === "clicks" ? "–" : pct(x.step)}
                    </span>
                    <span style={{ color: hot ? LEAK : "var(--ink-2)" }}>
                      {x.stage === "clicks" ? `CTR ${range(x.low, x.high)} by channel` : range(x.low, x.high)}
                      {x.stage === leak?.stage ? " · biggest leak" : ""}
                    </span>
                  </div>
                );
              })}
          </div>
          <p className="foot">
            App-store page views (between clicks and downloads on the mockup) aren&apos;t in the data
            yet, so the download step is from clicks.
          </p>
        </section>

        <aside style={{ flex: "1 1 280px", display: "flex", flexDirection: "column", gap: 16 }}>
          {leak ? (
            <section aria-labelledby="leak-h" className="card" style={{ background: "#FFF7ED", borderColor: "#FED7AA" }}>
              <h2 id="leak-h" style={{ marginBottom: 8, color: LEAK }}>
                Biggest leak: {leak.stage_label.toLowerCase()}
              </h2>
              <p style={{ margin: "0 0 10px", fontSize: 14, lineHeight: 1.55 }}>
                {int(leak.previous! - leak.people)} people reached the step before but didn&apos;t get
                to {leak.stage_label.toLowerCase()} in {month.label} ({pct(1 - leak.step!, 0)}).
                {save5 !== null ? ` Each 5 points recovered takes about ${aud0(save5)} off cost per funded.` : ""}
              </p>
              <p style={{ margin: 0, fontSize: 13, color: LEAK, lineHeight: 1.55 }}>
                Next (sample suggestion): test a &ldquo;why we need this&rdquo; screen with bank logos and
                the read-only promise.
              </p>
            </section>
          ) : null}
          <section aria-labelledby="nudge-h" className="card" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <h2 id="nudge-h" style={{ margin: 0 }}>Stalled users to nudge</h2>
            <p className="sub" style={{ margin: 0 }}>
              Gap between stages in {month.label}. Sending them to HubSpot for opted-in reminders isn&apos;t
              built yet.
            </p>
            {[
              ["Downloaded, no sign-up", dl - p("sign_up_started")],
              ["Signed up, no bank", p("signed_up") - p("bank_connected")],
              ["KYC passed, no first advance", p("kyc_passed") - funded],
            ].map(([label, n], i) => (
              <div
                key={label}
                style={{ display: "flex", justifyContent: "space-between", fontSize: 14, padding: "8px 0", borderBottom: i < 2 ? "1px solid #F1F5F9" : undefined }}
              >
                <span>{label}</span>
                <span style={{ fontWeight: 600 }}>{int(n as number)}</span>
              </div>
            ))}
            <button
              type="button"
              disabled
              style={{ minHeight: 44, borderRadius: 8, border: "none", background: "var(--ink-3)", color: "#fff", font: "600 14px Inter, sans-serif" }}
            >
              Review nudges in HubSpot (not connected)
            </button>
          </section>
        </aside>
      </div>

      <section className="card" aria-labelledby="c-h">
        <h2 id="c-h">Drop-off by channel</h2>
        <div className="tablewrap">
          <table className="t">
            <thead>
              <tr>
                <th scope="col" className="l" style={{ width: "28%" }}>Channel</th>
                <th scope="col" style={{ width: "18%" }}>Download → signed up</th>
                <th scope="col" style={{ width: "18%" }}>Signed up → bank</th>
                <th scope="col" style={{ width: "18%" }}>Bank → approved</th>
                <th scope="col" style={{ width: "18%" }}>Download → funded</th>
              </tr>
            </thead>
            <tbody>
              {v.dropoff.map((r) => {
                const bad = (k: "downloadToSignedUp" | "bankToApproved" | "downloadToFunded") =>
                  r[k] === minOf(k) ? { color: LEAK, fontWeight: 600 } : undefined;
                return (
                  <tr key={r.channel}>
                    <th scope="row">{r.channel_name}</th>
                    <td style={bad("downloadToSignedUp")}>{pct(r.downloadToSignedUp)}</td>
                    <td>{pct(r.signedUpToBank)}</td>
                    <td style={bad("bankToApproved")}>{pct(r.bankToApproved)}</td>
                    <td style={{ fontWeight: 700, ...bad("downloadToFunded") }}>{pct(r.downloadToFunded)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {worst ? (
          <p className="foot" style={{ fontSize: 13 }}>
            {worst.channel_name} converts downloads to funded borrowers worst ({pct(worst.downloadToFunded)}).
            All paid channels, {month.label}; the channel pills above don&apos;t filter this table.
          </p>
        ) : null}
      </section>
    </>
  );
}
