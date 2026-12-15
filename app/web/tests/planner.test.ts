// The planner's arithmetic reproduces docs/mockup/Planner.dc.html's sample totals.
import { describe, expect, it } from "vitest";
import { CHANNELS, CURRENT_MIX, DEFAULT_BUDGET, SUGGESTED_MIX, plan } from "@/app/planner/model";

describe("budget planner", () => {
  it("default budget is the last 30 days' spend", () => {
    expect(DEFAULT_BUDGET).toBe(106048);
    expect(CHANNELS.reduce((a, c) => a + c.spend, 0)).toBe(DEFAULT_BUDGET);
  });

  it("current mix reproduces the mockup's totals", () => {
    const p = plan(DEFAULT_BUDGET, CURRENT_MIX);
    expect(p.totalPct).toBe(100);
    expect(Math.round(p.totalSpend)).toBe(106048);
    expect(Math.round(p.funded)).toBe(1875);
    expect(Math.round(p.fundedDelta)).toBe(0);
    expect(p.blended!.toFixed(2)).toBe("56.56");
  });

  it("suggested mix funds more borrowers for less each", () => {
    const p = plan(DEFAULT_BUDGET, SUGGESTED_MIX);
    expect(p.totalPct).toBe(100);
    expect(Math.round(p.fundedDelta)).toBe(100);
    expect(p.blended!.toFixed(2)).toBe("53.69");
  });

  it("a channel at 0% has no cost per funded and no borrowers", () => {
    const p = plan(DEFAULT_BUDGET, { ...CURRENT_MIX, aff: 0 });
    const aff = p.rows.find((r) => r.id === "aff")!;
    expect(aff.cpf).toBeNull();
    expect(aff.funded).toBe(0);
    expect(p.totalPct).toBe(95);
  });
});
