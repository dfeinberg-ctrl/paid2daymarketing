// Retention on the fake data. Reads target/p2d_local.duckdb.
import { describe, expect, it } from "vitest";
import { retentionView } from "@/lib/queries/retention";

describe("retention", () => {
  it("curve uses month-0 cohort size, even when a channel has no later row", async () => {
    const v = await retentionView();
    const aug = v.curve.filter((p) => p.cohort_month === "2026-08-01");
    expect(aug.map((p) => [p.month_number, p.active, p.size])).toEqual([
      [1, 840, 2317],
      [2, 227, 2317],
      [3, 88, 2317],
    ]);
    expect(v.curve.some((p) => p.cohort_month === "2026-11-01")).toBe(false);
  });

  it("active borrowers in November = new + returning", async () => {
    const v = await retentionView();
    expect(v.activeMonth).toBe("2026-11-01");
    expect([v.active, v.newBorrowers]).toEqual([2299 + 88, 2299]);
  });

  it("loyalty table is the August cohort's seven paid channels", async () => {
    const v = await retentionView();
    expect(v.loyaltyCohort).toBe("2026-08-01");
    expect(v.loyalty).toHaveLength(7);
    expect(v.loyaltyTotal!.funded).toBe(1875);
    expect(Math.round(v.loyaltyTotal!.cac! * 100) / 100).toBe(56.56);
    const meta = v.loyalty.find((r) => r.channel === "meta")!;
    expect(Math.round(meta.cac! * 100) / 100).toBe(55.89);
  });
});
