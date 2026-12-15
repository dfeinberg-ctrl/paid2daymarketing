// Ads & keywords on the fake data: November matches docs/mockup/Ads.dc.html.
import { describe, expect, it } from "vitest";
import { adsView, isRisky, verdict } from "@/lib/queries/ads";
import { toMonth } from "@/lib/period";

const NOV = toMonth("2026-11");

const r2 = (v: number | null) => (v === null ? null : Math.round(v * 100) / 100);

describe("ads view", () => {
  it("ad leaderboard matches Ads.dc.html", async () => {
    const v = await adsView(NOV);
    const rent = v.ads.find((a) => a.ad_name === "Rent's due Thursday, pay's Friday")!;
    expect([r2(rent.spend), rent.funded, r2(rent.cost_per_funded)]).toEqual([6120, 148, 41.35]);
    expect(rent.channel_name).toBe("Meta");
    expect(rent.verdict).toBe("Scale");
    expect(v.ads.find((a) => a.ad_name === "Cash in minutes")!.verdict).toBe("Stop");
    expect(v.ads[0].cost_per_funded).toBeLessThanOrEqual(v.ads[1].cost_per_funded!); // ranked on CPF
  });

  it("keywords and the risky search term", async () => {
    const v = await adsView(NOV);
    const brand = v.keywords.find((k) => k.keyword === "paid2day" && k.channel_name === "Google Search")!;
    expect([r2(brand.spend), brand.funded, r2(brand.cost_per_funded), brand.is_brand]).toEqual([246, 41, 6, true]);
    const risky = v.keywords.find((k) => k.search_term === "loan no credit check")!;
    expect([r2(risky.spend), risky.signed_up, risky.funded]).toEqual([1150, 46, 0]);
    expect(risky.risky).toBe(true);
    expect(risky.verdict).toBe("Block + compliance");
    expect(v.keywords.find((k) => k.keyword === "cash before payday" && !k.search_term)!.verdict).toBe("Cut bid");
  });

  it("verdict needs 30 funded", () => {
    expect(verdict(29, 10, "Stop")).toBe("Not enough data");
    expect(verdict(30, 10, "Stop")).toBe("Scale");
    expect(isRisky("Loan No Credit Check")).toBe(true);
  });
});
