// Sample inputs and the planner's arithmetic, ported from docs/mockup/Planner.dc.html.
import { MONTHLY_FEES_PER_FUNDED } from "@/lib/config";

// Pure: the client component and tests/planner.test.ts both call plan().

export type Channel = { id: string; name: string; spend: number; cpf: number };
export type Mix = Record<string, number>;

/** Last 30 days per channel: spend (A$) and cost per funded (A$). Mockup sample figures. */
export const CHANNELS: Channel[] = [
  { id: "meta", name: "Meta", spend: 44541, cpf: 55.88 },
  { id: "gapp", name: "Google App", spend: 15907, cpf: 41.69 },
  { id: "gsearch", name: "Google Search", spend: 15907, cpf: 125.06 },
  { id: "tiktok", name: "TikTok", spend: 8484, cpf: 67.98 },
  { id: "snap", name: "Snapchat", spend: 8484, cpf: 71.12 },
  { id: "asa", name: "Apple Search Ads", spend: 7423, cpf: 26.91 },
  { id: "aff", name: "Affiliates", spend: 5302, cpf: 107.75 },
];

export const DEFAULT_BUDGET = 106048;
export const CURRENT_MIX: Mix = { meta: 42, gapp: 15, gsearch: 15, tiktok: 8, snap: 8, asa: 7, aff: 5 };
export const SUGGESTED_MIX: Mix = { meta: 42, gapp: 18, gsearch: 9, tiktok: 8, snap: 8, asa: 10, aff: 5 };

export const FEES_90D_PER_FUNDED = 50; // mockup sample assumption
// Diminishing returns: doubling a channel's spend raises its cost per funded by 2^0.25 ≈ 19%.
const ELASTICITY = 0.25;

export function plan(budget: number, mix: Mix, channels: Channel[] = CHANNELS) {
  const rows = channels.map((c) => {
    const pct = mix[c.id] ?? 0;
    const spend = (budget * pct) / 100;
    const cpf = spend > 0 ? c.cpf * Math.pow(spend / c.spend, ELASTICITY) : null;
    const funded = cpf ? spend / cpf : 0;
    // "vs current mix" compares with last 30 days as they actually ran, as the mockup does.
    const base = c.spend / c.cpf;
    return { id: c.id, name: c.name, pct, spend, cpf, funded, delta: funded - base, base };
  });
  const sum = (k: "pct" | "spend" | "funded" | "base") => rows.reduce((a, r) => a + r[k], 0);
  const totalSpend = sum("spend");
  const funded = sum("funded");
  const blended = funded > 0 ? totalSpend / funded : null;
  return {
    rows,
    totalPct: sum("pct"),
    totalSpend,
    funded,
    fundedDelta: funded - sum("base"),
    blended,
    fees90d: funded * FEES_90D_PER_FUNDED,
    paybackMonths: blended === null ? null : blended / MONTHLY_FEES_PER_FUNDED,
  };
}
