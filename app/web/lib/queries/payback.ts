import { query } from "@/lib/db";
import { ALL_IN_TARGET, MEDIA_ALLOWANCE, MONTHLY_FEES_PER_FUNDED } from "@/lib/config";
import { cpfStatus, type Status } from "@/lib/status";

// dbt var fixed_cost_per_funded (A$5.33) is the all-in target less the media allowance.
export const FIXED_COST_PER_FUNDED = ALL_IN_TARGET - MEDIA_ALLOWANCE;

export type Basis = "fees" | "net";
export const WINDOWS = [30, 60, 90, 180] as const;

export type CohortRow = {
  cohort_month: string;
  channel: string | null; // null = all channels
  channel_name: string | null;
  is_paid: boolean | null;
  funded: number;
  all_in: number | null;
  w30: number | null; // cumulative fees (or net value) per funded borrower; null = not old enough
  w60: number | null;
  w90: number | null;
  w180: number | null;
  second: number | null;
  arrears: number | null;
};

export type ChannelPayback = { channel: string; channel_name: string; months: number; status: Status | null };

export type PaybackView = {
  cohorts: CohortRow[]; // all channels, oldest first
  byChannel: CohortRow[]; // cohort x channel
  latest: string;
  paidCac: number | null; // media cost per funded, newest cohort, paid channels
  paybackMonths: number | null;
  channels: ChannelPayback[];
};

// Per-borrower rates are weighted back to totals by funded; a window stays null if any
// channel in the group is too young, so a partial cohort never looks complete.
const weighted = (col: string) =>
  `case when count(${col}) = count(*) then sum(${col} * p.funded) / sum(p.funded) end`;

function cohortSql(basis: Basis, byChannel: boolean) {
  const prefix = basis === "net" ? "net_per_funded" : "fees_per_funded";
  const grp = byChannel ? "p.channel, c.channel_name, c.is_paid" : "null as channel, null as channel_name, null as is_paid";
  return `select p.cohort_month, ${grp}, sum(p.funded) as funded,
      sum(p.all_in_cost_per_funded * p.funded) / sum(p.funded) as all_in,
      ${WINDOWS.map((w) => `${weighted(`${prefix}_${w}d`)} as w${w}`).join(", ")},
      ${weighted("second_advance_60d_rate")} as second,
      sum(p.arrears_rate * p.funded) / sum(p.funded) as arrears
    from mart_cohort_payback p
    left join channels c on c.channel = p.channel
    group by all
    order by p.cohort_month${byChannel ? ", min(c.sort_order)" : ""}`;
}

export async function paybackView(basis: Basis = "fees"): Promise<PaybackView> {
  const cohorts = await query<CohortRow>(cohortSql(basis, false));
  const byChannel = await query<CohortRow>(cohortSql(basis, true));
  const latest = cohorts.at(-1)!.cohort_month;
  const paid = byChannel.filter((r) => r.cohort_month === latest && r.is_paid && r.all_in !== null);
  const paidFunded = paid.reduce((a, r) => a + r.funded, 0);
  const paidCac = paidFunded
    ? paid.reduce((a, r) => a + r.all_in! * r.funded, 0) / paidFunded - FIXED_COST_PER_FUNDED
    : null;
  return {
    cohorts,
    byChannel,
    latest,
    paidCac,
    paybackMonths: paidCac === null ? null : paidCac / MONTHLY_FEES_PER_FUNDED,
    channels: paid
      .map((r) => {
        const cac = r.all_in! - FIXED_COST_PER_FUNDED;
        return { channel: r.channel!, channel_name: r.channel_name!, months: cac / MONTHLY_FEES_PER_FUNDED, status: cpfStatus(cac) };
      })
      .sort((a, b) => a.months - b.months),
  };
}
