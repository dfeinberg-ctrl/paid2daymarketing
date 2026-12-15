// Personas on the fake data, and rule 2: hidden groups expose no figures, nothing under 50 is
// recommendable, and the highlights only pick recommendable groups.
import { describe, expect, it } from "vitest";
import { highlights, personaRows, personaVerdict } from "@/lib/queries/personas";
import { PERSONA_MIN_RECOMMEND, PERSONA_MIN_SHOW } from "@/lib/config";

const FIGURES = [
  "funded", "organic_funded", "cost_per_funded", "fees_90d_per_funded", "net_90d_per_funded",
  "arrears_rate", "hardship_rate", "share_of_funded",
] as const;

describe("personas", () => {
  it("hides the small occupations with no figures at all", async () => {
    const rows = await personaRows();
    const hidden = rows.filter((r) => r.is_hidden);
    expect(hidden.map((r) => r.value).sort()).toEqual(["Ambulance Officers and Paramedics", "Hairdressers"]);
    for (const r of hidden) {
      for (const k of FIGURES) expect(r[k]).toBeNull();
      expect(r.can_recommend).toBe(false);
      expect(personaVerdict(r)).toBe("Hidden");
    }
  });

  it("shows groups of 30+ and recommends none under 50", async () => {
    const rows = await personaRows();
    for (const r of rows.filter((x) => !x.is_hidden)) expect(r.funded).toBeGreaterThanOrEqual(PERSONA_MIN_SHOW);
    for (const r of rows.filter((x) => x.can_recommend)) expect(r.funded).toBeGreaterThanOrEqual(PERSONA_MIN_RECOMMEND);
    for (const r of rows.filter((x) => !x.can_recommend))
      expect(["Hidden", "No verdict"]).toContain(personaVerdict(r));
    const other = rows.find((r) => r.value === "S Other Services")!;
    expect([other.is_hidden, other.can_recommend, other.funded]).toEqual([false, false, 34]);
  });

  it("highlights pick only recommendable groups", async () => {
    const h = highlights(await personaRows());
    for (const r of [h.cheapest, h.highestFees, h.bestNet]) expect(r?.can_recommend).toBe(true);
    expect(h.watch?.is_hidden).toBe(false);
  });
});
