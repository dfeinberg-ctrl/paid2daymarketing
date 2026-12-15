import { query } from "@/lib/db";
import { MEDIA_ALLOWANCE } from "@/lib/config";
import type { Month } from "@/lib/period";

export type Verdict = "Scale" | "Keep" | "Stop" | "Cut bid" | "Not enough data" | "Block + compliance";

export type AdRow = {
  channel: string;
  channel_name: string;
  ad_id: string;
  ad_name: string;
  spend: number;
  ctr: number | null;
  cost_per_download: number | null;
  funded: number | null;
  cost_per_funded: number | null;
  net_return_90d_per_aud: number | null;
  verdict: Verdict;
};

export type KeywordRow = {
  channel_name: string;
  keyword: string;
  search_term: string | null; // set on search-term rows that differ from their keyword
  is_brand: boolean;
  spend: number;
  signed_up: number | null;
  funded: number | null;
  cost_per_funded: number | null;
  risky: boolean;
  verdict: Verdict;
};

// Phrases that promise lending without checks: a responsible-lending problem, so the term goes to
// compliance whatever it costs. shortcut: a fixed list; move it to a reviewed table at step 12.
const RISKY = ["no credit check", "guaranteed approval", "bad credit"];
export const isRisky = (term: string) => RISKY.some((p) => term.toLowerCase().includes(p));

// Ads.dc.html: "A verdict appears only after 30 funded borrowers". Scale = within 75% of the allowance.
export const VERDICT_MIN_FUNDED = 30;

export function verdict(funded: number | null, cpf: number | null, over: "Stop" | "Cut bid"): Verdict {
  if (!funded || funded < VERDICT_MIN_FUNDED || cpf === null) return "Not enough data";
  if (cpf <= MEDIA_ALLOWANCE * 0.75) return "Scale";
  if (cpf <= MEDIA_ALLOWANCE * 1.25) return "Keep";
  return over;
}

const NAMES = `(select distinct channel, channel_name from mart_money_view)`;

export async function adsView(month: Month): Promise<{ ads: AdRow[]; keywords: KeywordRow[] }> {
  const ads = await query<Omit<AdRow, "verdict">>(
    `select a.channel, n.channel_name, a.ad_id, a.ad_name, a.spend, a.ctr, a.cost_per_download,
        a.funded, a.cost_per_funded, a.net_return_90d_per_aud
     from mart_ads as a left join ${NAMES} as n using (channel)
     where a.month_start = $1
     order by a.cost_per_funded nulls last, a.spend desc`,
    [month.start],
  );

  // Keywords, then the Google search terms behind them that aren't the keyword itself.
  const kw = await query<Omit<KeywordRow, "risky" | "verdict">>(
    `select n.channel_name, k.keyword, null as search_term, k.is_brand, k.spend, k.signed_up,
        k.funded, k.cost_per_funded
     from mart_keywords as k left join ${NAMES} as n using (channel)
     where k.month_start = $1
     union all
     select n.channel_name, s.keyword, s.search_term, s.is_brand, s.spend, s.signed_up, s.funded,
        s.cost_per_funded
     from mart_search_terms as s left join ${NAMES} as n using (channel)
     where s.search_term <> s.keyword and s.month_start = $1
     order by cost_per_funded nulls last, spend desc`,
    [month.start],
  );

  return {
    ads: ads.map((r) => ({ ...r, verdict: verdict(r.funded, r.cost_per_funded, "Stop") })),
    keywords: kw.map((r) => {
      const risky = isRisky(r.search_term ?? r.keyword);
      return {
        ...r,
        risky,
        verdict: risky ? "Block + compliance" : verdict(r.funded, r.cost_per_funded, "Cut bid"),
      };
    }),
  };
}
