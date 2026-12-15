// Funnel figures on the fake data match docs/mockup/Funnel.dc.html (November, seven paid
// channels). Needs `dbt build` first: reads target/p2d_local.duckdb.
import { describe, expect, it } from "vitest";
import { funnelView, people } from "@/lib/queries/funnel";
import { toMonth } from "@/lib/period";

const r1 = (v: number | null) => (v === null ? null : Math.round(v * 1000) / 10);

describe("funnel", () => {
  it("November totals match the mockup", async () => {
    const v = await funnelView(toMonth("2026-11"));
    expect(v.stages.map((s) => [s.stage, s.people])).toEqual([
      ["impressions", 4943986],
      ["clicks", 53358],
      ["install", 12017],
      ["sign_up_started", 9533],
      ["account_created", 8103],
      ["signed_up", 6482],
      ["bank_connected", 4213],
      ["approved", 2398],
      ["kyc_passed", 2206],
      ["first_advance_funded", 1875],
    ]);
    const step = (k: string) => r1(v.stages.find((s) => s.stage === k)!.step);
    expect([step("bank_connected"), step("approved"), step("first_advance_funded")]).toEqual([65, 56.9, 85]);
    expect(Math.round((v.spend / people(v.stages, "install")) * 100) / 100).toBe(8.82);
    expect(v.channels).toHaveLength(7);
  });

  it("drop-off by channel matches the mockup and sorts best first", async () => {
    const v = await funnelView(toMonth("2026-11"));
    expect(v.dropoff[0].channel).toBe("affiliates");
    const ga = v.dropoff.at(-1)!;
    expect(ga.channel).toBe("google_app");
    expect([r1(ga.downloadToSignedUp), r1(ga.bankToApproved), r1(ga.downloadToFunded)]).toEqual([44.8, 46.5, 10.6]);
  });

  it("a channel filter narrows the funnel; an unknown one falls back to all paid", async () => {
    const m = toMonth("2026-11");
    expect(people((await funnelView(m, "meta")).stages, "install")).toBe(4521);
    expect(people((await funnelView(m, "nope")).stages, "install")).toBe(12017);
  });
});
