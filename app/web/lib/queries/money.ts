import { query } from "@/lib/db";
import { MONTHLY_FEES_PER_FUNDED } from "@/lib/config";
import { ratio } from "@/lib/format";
import { cpfStatus, type Status } from "@/lib/status";
import type { Month } from "@/lib/period";

type Totals = {
  spend: number;
  downloads: number;
  signed_up: number;
  funded: number;
  fees: number;
  net_value_90d: number | null;
  spend_mature: number;
};

type Derived = {
  costPerFunded: number | null;
  return90d: number | null; // net value per A$1 of spend, mature days only; null = "not yet"
  paybackMonths: number | null;
  status: Status | null;
};

export type ChannelRow = Totals & Derived & { channel: string; channel_name: string; is_paid: boolean };

export type MoneyView = {
  channels: ChannelRow[];
  paid: Totals & Derived;
  paidChannels: number;
  blendedCac: number | null;
};

// "other" (an unmapped ad partner) has installs but no spend: it shows in the table and is left
// out of the paid headline, as on the Looker page.
const inPaidTotal = (r: { is_paid: boolean; channel: string }) => r.is_paid && r.channel !== "other";

function derive<T extends Totals>(r: T): T & Derived {
  const costPerFunded = r.funded > 0 && r.spend > 0 ? r.spend / r.funded : null;
  return {
    ...r,
    costPerFunded,
    return90d: r.spend_mature > 0 ? ratio(r.net_value_90d, r.spend_mature) : null,
    paybackMonths: costPerFunded === null ? null : costPerFunded / MONTHLY_FEES_PER_FUNDED,
    status: cpfStatus(costPerFunded),
  };
}

export async function moneyView(month: Month): Promise<MoneyView> {
  const raw = await query<Totals & { channel: string; channel_name: string; is_paid: boolean }>(
    `select channel, channel_name, bool_or(is_paid) as is_paid,
        sum(spend) as spend, sum(downloads) as downloads, sum(signed_up) as signed_up,
        sum(funded) as funded, sum(fees) as fees,
        sum(net_value_90d) as net_value_90d,
        coalesce(sum(case when is_90d_mature then spend end), 0) as spend_mature
     from mart_money_view
     where date_day between $1 and $2
     group by channel, channel_name
     order by min(sort_order)`,
    [month.start, month.end],
  );
  const channels = raw.map(derive);
  const paidRows = channels.filter(inPaidTotal);
  const sum = (k: "spend" | "downloads" | "signed_up" | "funded" | "fees" | "spend_mature") =>
    paidRows.reduce((a, r) => a + r[k], 0);
  const anyNv = paidRows.some((r) => r.net_value_90d !== null);
  const paid = derive({
    spend: sum("spend"),
    downloads: sum("downloads"),
    signed_up: sum("signed_up"),
    funded: sum("funded"),
    fees: sum("fees"),
    net_value_90d: anyNv ? paidRows.reduce((a, r) => a + (r.net_value_90d ?? 0), 0) : null,
    spend_mature: sum("spend_mature"),
  });

  const [b] = await query<{ cac: number | null }>(
    `select (sum(paid_spend) + sum(seo_cost)) / nullif(sum(paid_funded) + sum(organic_funded), 0) as cac
     from mart_blended_cac where date_day between $1 and $2`,
    [month.start, month.end],
  );
  return {
    channels,
    paid,
    paidChannels: paidRows.filter((r) => r.spend > 0).length,
    blendedCac: b?.cac ?? null,
  };
}
