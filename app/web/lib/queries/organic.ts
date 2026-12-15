import { query } from "@/lib/db";
import { ratio } from "@/lib/format";
import type { Month } from "@/lib/period";

export type SourceRow = {
  source: string;
  installs: number;
  signed_up: number;
  funded: number;
  fees: number;
  installs_modelled: boolean;
};

export type SeoPageRow = {
  landing_page: string;
  query_group: string;
  clicks: number;
  store_clicks: number;
  installs: number;
  funded: number;
  fees: number;
  is_modelled: boolean;
};

export type DayRow = { date_day: string; paid_funded: number; organic_funded: number };

export type OrganicView = {
  paidCac: number | null;
  blendedCac: number | null;
  organicFunded: number;
  organicShare: number | null; // organic funded ÷ all funded
  seoCost: number;
  seoCostPerFunded: number | null;
  sources: SourceRow[];
  pages: SeoPageRow[]; // all months: mart_seo_pages has no date
  days: DayRow[];
};

export const SOURCE_LABEL: Record<string, string> = {
  seo_web: "SEO (web search → site → store)",
  app_store_search: "App Store search",
  app_store_browse: "App Store browse",
  play_search: "Google Play search",
  play_explore: "Google Play explore",
  referral: "Referral",
  direct: "Direct",
};

export async function organicView(month: Month): Promise<OrganicView> {
  const range = [month.start, month.end];
  const days = await query<DayRow & { paid_spend: number; seo_cost: number }>(
    `select date_day, paid_spend, seo_cost, paid_funded, organic_funded
     from mart_blended_cac where date_day between $1 and $2 order by date_day`,
    range,
  );
  const sum = (k: "paid_spend" | "seo_cost" | "paid_funded" | "organic_funded") =>
    days.reduce((a, r) => a + r[k], 0);

  const sources = await query<SourceRow & { cost: number }>(
    `select source, sum(installs) as installs, sum(signed_up) as signed_up, sum(funded) as funded,
        sum(fees) as fees, bool_or(installs_modelled) as installs_modelled, sum(cost) as cost
     from mart_organic_daily where date_day between $1 and $2
     group by source order by installs desc`,
    range,
  );
  const seo = sources.find((s) => s.source === "seo_web");

  const pages = await query<SeoPageRow>(
    `select landing_page, query_group, clicks, store_clicks, installs, funded, fees, is_modelled
     from mart_seo_pages order by funded desc`,
  );

  return {
    paidCac: ratio(sum("paid_spend"), sum("paid_funded")),
    blendedCac: ratio(sum("paid_spend") + sum("seo_cost"), sum("paid_funded") + sum("organic_funded")),
    organicFunded: sum("organic_funded"),
    organicShare: ratio(sum("organic_funded"), sum("paid_funded") + sum("organic_funded")),
    seoCost: seo?.cost ?? 0,
    seoCostPerFunded: ratio(seo?.cost, seo?.funded),
    sources,
    pages,
    days,
  };
}
