// The Money view's figures on the fake data match docs/mockup/Main.dc.html (November) and the
// mature August month. Needs `dbt build` first: reads target/p2d_local.duckdb.
import { describe, expect, it } from "vitest";
import { moneyView } from "@/lib/queries/money";
import { months, toMonth } from "@/lib/period";

const r2 = (v: number | null) => (v === null ? null : Math.round(v * 100) / 100);

describe("money view", () => {
  it("lists both fake months, newest first", async () => {
    expect((await months()).map((m) => m.key)).toEqual(["2026-11", "2026-08"]);
  });

  it("November matches the mockup headline", async () => {
    const v = await moneyView(toMonth("2026-11"));
    expect(r2(v.paid.spend)).toBe(106048);
    expect(v.paid.funded).toBe(1875);
    expect(v.paid.downloads).toBe(12017); // the 3 unmapped-partner installs stay out
    expect(r2(v.paid.fees)).toBe(48750);
    expect(r2(v.paid.costPerFunded)).toBe(56.56);
    expect(Math.round(v.paid.paybackMonths! * 10) / 10).toBe(4.8);
    expect(r2(v.blendedCac)).toBe(48.69);
    expect(v.paid.return90d).toBeNull(); // no November borrower is 90 days old
    expect(v.paidChannels).toBe(7);
  });

  it("November channel rows match Main.dc.html", async () => {
    const v = await moneyView(toMonth("2026-11"));
    const meta = v.channels.find((c) => c.channel === "meta")!;
    expect([r2(meta.spend), meta.downloads, meta.signed_up, meta.funded, r2(meta.fees)]).toEqual([
      44541, 4521, 2613, 797, 20722,
    ]);
    expect(v.channels.find((c) => c.channel === "google_search")!.status).toBe("Over");
    expect(v.channels.find((c) => c.channel === "tiktok")!.status).toBe("Up to 25% over");
    expect(v.channels.map((c) => c.channel)).toContain("other");
  });

  it("August is mature, so it has a 90-day return", async () => {
    const v = await moneyView(toMonth("2026-08"));
    expect(r2(v.paid.spend)).toBe(106048);
    expect(r2(v.paid.return90d)).toBe(0.35);
  });
});
