// Creative engine on the fake data: verdicts, tag cards and the Monday report tables.
import { describe, expect, it } from "vitest";
import { creativeLibrary, latestReport, tagCards } from "@/lib/queries/creatives";

describe("creative library", () => {
  it("scores creatives and tags", async () => {
    const { creatives, tags } = await creativeLibrary();
    const by = (n: string) => creatives.find((c) => c.name === n)!;
    expect(by("Rent's due Thursday, pay's Friday").verdict).toBe("Scale");
    expect(by("Cash in minutes").verdict).toBe("Stop");
    expect(by("Budget like a nurse").verdict).toBe("Not enough data");
    expect(by("Rent's due Thursday, pay's Friday").tags).toHaveLength(6);
    const fixed = creatives.flatMap((c) => c.tags).filter((t) => t.corrected);
    expect(fixed.map((t) => [t.tag, t.aiTag])).toEqual([["relief", "frustration"]]);
    expect(tags.every((t) => t.tag_label)).toBe(true);
  });

  it("tag cards never pick a barred or thin tag as best", async () => {
    const { tags } = await creativeLibrary();
    const { best, angle, worstHook } = tagCards(tags);
    expect(best!.verdict).toBe("Scale");
    expect(angle!.tag).toBe("bills_before_payday");
    expect(worstHook!.verdict).not.toBe("Not enough data");
  });
});

describe("monday report", () => {
  it("has three changes and every draft needs approval", async () => {
    const got = await latestReport();
    expect(got).not.toBeNull();
    expect(got!.report.changes).toHaveLength(3);
    expect(new Set(got!.drafts.map((d) => d.approval_status))).toEqual(new Set(["needs_approval"]));
  });
});
