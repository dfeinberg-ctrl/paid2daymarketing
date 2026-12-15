import { PageHeader, SampleNote } from "@/components/ui";
import { Journeys } from "./Journeys";
import s from "./journeys.module.css";

const SWATCH = { display: "inline-block", width: 10, height: 10, borderRadius: 3, marginRight: 6 } as const;
const NOTE = { margin: "8px 0 0", fontSize: 12, color: "var(--ink-2)", lineHeight: 1.5 } as const;

function Bar({ label, det, mod, warn }: { label: string; det: number; mod?: number; warn?: boolean }) {
  return (
    <div className={s.q}>
      <span>{label}</span>
      <span className={s.trk}>
        <i className={s.det} style={{ width: `${det}%` }} />
        {mod ? <b className={s.mod} style={{ width: `${mod}%` }} /> : null}
      </span>
      <span style={{ fontWeight: 700, color: warn ? "#78350f" : undefined }}>{det}%</span>
    </div>
  );
}

export default function JourneysPage() {
  return (
    <>
      <PageHeader
        title="Borrower journeys"
        subtitle="Trace one masked borrower from ad to repeat advances – for debugging attribution, not for marketing to individuals"
      >
        <span className="pill" style={{ color: "var(--ink-2)", cursor: "default" }}>Last 30 days</span>
        <span className="pill" style={{ color: "var(--ink-2)", cursor: "default" }}>All channels</span>
      </PageHeader>
      <SampleNote href="/journeys" />

      <Journeys />

      <section aria-labelledby="aq-h" className="card">
        <h2 id="aq-h" style={{ marginBottom: 4 }}>Attribution quality</h2>
        <p style={{ margin: "0 0 14px", fontSize: 13, color: "var(--ink-2)" }}>
          How each of the 12,017 downloads in the last 30 days was matched to an ad. Deterministic = click or
          token match; modelled = SKAdNetwork postback or statistical model.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 28 }}>
          <div>
            <div style={{ display: "flex", gap: 16, fontSize: 12, color: "var(--ink-2)", marginBottom: 6 }}>
              <span><span aria-hidden style={{ ...SWATCH, background: "var(--blue)" }} />Deterministic</span>
              <span><span aria-hidden style={{ ...SWATCH, background: "var(--amber)" }} />Modelled</span>
            </div>
            <Bar label="All downloads" det={70} mod={30} />
            <Bar label="Android (5,890)" det={94} mod={6} />
            <Bar label="iOS (6,127)" det={46} mod={54} />
            <p style={NOTE}>
              iOS: 35% of users allow tracking (ATT opt-in). Apple Search Ads is always deterministic through
              AdServices tokens, which lifts iOS to 46%.
            </p>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Click-ID capture on web landing pages</div>
            <Bar label="Google (gclid)" det={96} />
            <Bar label="Meta (fbclid)" det={91} />
            <Bar label="TikTok (ttclid)" det={78} warn />
            <p style={NOTE}>
              Blended 92%. TikTok&apos;s in-app browser drops the click ID on redirect – fix queued: pass it
              through the deep link. &ldquo;How did you hear about us?&rdquo; agrees with modelled channel 78%
              of the time.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
