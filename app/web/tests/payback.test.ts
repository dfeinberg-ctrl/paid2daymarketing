// Cohort payback on the fake data: November's payback matches docs/mockup/Payback.dc.html
// (4.8 months on A$56.56 media CAC); August is the mature cohort. Reads target/p2d_local.duckdb.
import { describe, expect, it } from "vitest";
import { paybackView } from "@/lib/queries/payback";

const r2 = (v: number | null | undefined) => (v == null ? null : Math.round(v * 100) / 100);

describe("cohort payback", () => {
  it("headline payback matches the mockup", async () => {
    const v = await paybackView();
    expect(v.latest).toBe("2026-11-01");
    expect(r2(v.paidCac)).toBe(56.56);
    expect(Math.round(v.paybackMonths! * 10) / 10).toBe(4.8);
    const months = Object.fromEntries(v.channels.map((c) => [c.channel, Math.round(c.months * 10) / 10]));
    expect(months).toMatchObject({ apple_search_ads: 2.3, google_app: 3.6, meta: 4.8, tiktok: 5.8, snapchat: 6.1, google_search: 10.7 });
    expect(v.channels[0].channel).toBe("apple_search_ads");
  });

  it("August is old enough for 90 days; November shows dashes", async () => {
    const [aug, nov] = (await paybackView()).cohorts;
    expect([aug.funded, nov.funded]).toEqual([2317, 2299]);
    expect(r2(aug.w90)).toBe(40.8);
    expect(aug.w180).toBeNull();
    expect(r2(aug.second)).toBe(0.51);
    expect([nov.w30, nov.second]).toEqual([null, null]);
  });

  it("net basis is below fees", async () => {
    const [aug] = (await paybackView("net")).cohorts;
    expect(aug.w90!).toBeLessThan(40.8);
  });
});
