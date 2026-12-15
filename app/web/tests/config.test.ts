// The app's fixed references must equal the dbt vars, or the screens and marts disagree.
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, it } from "vitest";
import * as cfg from "@/lib/config";

it("matches dbt_project.yml vars", () => {
  const yml = readFileSync(path.resolve(__dirname, "../../../dbt_project.yml"), "utf8");
  const v = (name: string) => Number(yml.match(new RegExp(`${name}:\\s*([0-9.]+)`))![1]);
  expect(cfg.MEDIA_ALLOWANCE).toBe(v("media_cac_allowance"));
  expect(cfg.MONTHLY_FEES_PER_FUNDED).toBe(v("monthly_fees_per_funded"));
  expect(cfg.PERSONA_MIN_SHOW).toBe(v("persona_min_show"));
  expect(cfg.PERSONA_MIN_RECOMMEND).toBe(v("persona_min_recommend"));
});
