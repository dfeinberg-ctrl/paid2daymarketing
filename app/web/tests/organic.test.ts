// SEO & organic on the fake data: the expected figures in docs/looker-studio.md section 5.
import { describe, expect, it } from "vitest";
import { organicView } from "@/lib/queries/organic";
import { toMonth } from "@/lib/period";

const r2 = (v: number | null) => (v === null ? null : Math.round(v * 100) / 100);

describe("organic view", () => {
  it("November headline", async () => {
    const v = await organicView(toMonth("2026-11"));
    expect(r2(v.paidCac)).toBe(56.56);
    expect(r2(v.blendedCac)).toBe(48.69);
    expect(r2(v.seoCostPerFunded)).toBe(71.89);
    expect(v.organicFunded).toBe(424);
    expect(v.days).toHaveLength(30);
  });

  it("November installs by source", async () => {
    const v = await organicView(toMonth("2026-11"));
    const by = Object.fromEntries(v.sources.map((s) => [s.source, Math.round(s.installs)]));
    expect(by).toEqual({
      seo_web: 600, app_store_search: 900, app_store_browse: 350, play_search: 700,
      play_explore: 250, referral: 150, direct: 150,
    });
    expect(Math.round(v.sources.reduce((a, s) => a + s.funded, 0))).toBe(424);
  });

  it("landing pages ranked by funded, all modelled", async () => {
    const v = await organicView(toMonth("2026-11"));
    expect(v.pages[0].landing_page).toBe("/fees");
    expect(v.pages.every((p) => p.is_modelled)).toBe(true);
    const seo = v.sources.find((s) => s.source === "seo_web")!;
    expect(r2(v.pages.reduce((a, p) => a + p.funded, 0))).toBe(r2(seo.funded)); // one month, not two
  });

  it("August has its own organic mix", async () => {
    const v = await organicView(toMonth("2026-08"));
    expect(v.organicFunded).toBe(442);
  });
});
