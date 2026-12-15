import { query } from "@/lib/db";
import { ratio } from "@/lib/format";
import { FIXED_COST_PER_FUNDED } from "@/lib/queries/payback";

export type CurvePoint = { cohort_month: string; month_number: number; size: number; active: number; share: number };

export type Loyalty = {
  channel: string;
  channel_name: string;
  funded: number;
  cac: number | null; // media cost per funded
  repeat: number | null; // 2nd advance within 60 days
  fees90: number | null; // fees per borrower, first 90 days
  valueToCost: number | null;
};

export type RetentionView = {
  curve: CurvePoint[]; // month_number >= 1, per cohort
  cohorts: { cohort_month: string; size: number; arrears: number | null }[];
  activeMonth: string; // newest calendar month with advances
  active: number;
  newBorrowers: number;
  loyaltyCohort: string | null; // newest cohort old enough for a 60-day repeat rate
  loyalty: Loyalty[];
  loyaltyTotal: Loyalty | null;
};

export async function retentionView(): Promise<RetentionView> {
  // Cohort size from month 0: a channel with nobody active in a later month has no row then.
  const rows = await query<CurvePoint & { active_month: string }>(
    `with sizes as (
       select cohort_month, sum(cohort_size) as size from mart_retention where month_number = 0 group by 1
     )
     select r.cohort_month, r.month_number, s.size, sum(r.active_borrowers) as active,
        sum(r.active_borrowers) / s.size as share,
        cast(r.cohort_month + to_months(cast(r.month_number as integer)) as date) as active_month
     from mart_retention r join sizes s using (cohort_month)
     group by r.cohort_month, r.month_number, s.size order by 1, 2`,
  );
  const activeMonth = rows.reduce((m, r) => (r.active_month > m ? r.active_month : m), "");
  const inMonth = rows.filter((r) => r.active_month === activeMonth);

  const cohorts = await query<{ cohort_month: string; size: number; arrears: number | null }>(
    `select cohort_month, sum(funded) as size, sum(arrears_rate * funded) / sum(funded) as arrears
     from mart_cohort_payback group by 1 order by 1`,
  );

  const loyaltyRaw = await query<Omit<Loyalty, "valueToCost" | "cac"> & { cohort_month: string; all_in: number | null }>(
    `select p.cohort_month, p.channel, c.channel_name, p.funded, p.all_in_cost_per_funded as all_in,
        p.second_advance_60d_rate as repeat, p.fees_per_funded_90d as fees90
     from mart_cohort_payback p join channels c using (channel)
     where c.is_paid and p.cohort_month = (
       select max(cohort_month) from mart_cohort_payback where second_advance_60d_rate is not null)`,
  );
  const withRatio = (r: Omit<Loyalty, "valueToCost">): Loyalty => ({ ...r, valueToCost: ratio(r.fees90, r.cac) });
  const loyalty = loyaltyRaw
    .map(({ cohort_month: _m, all_in, ...r }) =>
      withRatio({ ...r, cac: all_in === null ? null : all_in - FIXED_COST_PER_FUNDED }),
    )
    .sort((a, b) => (b.valueToCost ?? 0) - (a.valueToCost ?? 0));

  // Paid total: per-borrower figures weighted back to totals by funded.
  const funded = loyalty.reduce((a, r) => a + r.funded, 0);
  const w = (k: "cac" | "repeat" | "fees90") =>
    loyalty.every((r) => r[k] !== null) ? ratio(loyalty.reduce((a, r) => a + r[k]! * r.funded, 0), funded) : null;
  const loyaltyTotal = funded
    ? withRatio({ channel: "paid", channel_name: "All paid channels", funded, cac: w("cac"), repeat: w("repeat"), fees90: w("fees90") })
    : null;

  return {
    curve: rows.filter((r) => r.month_number >= 1).map(({ active_month: _a, ...r }) => r),
    cohorts,
    activeMonth,
    active: inMonth.reduce((a, r) => a + r.active, 0),
    newBorrowers: inMonth.filter((r) => r.month_number === 0).reduce((a, r) => a + r.active, 0),
    loyaltyCohort: loyaltyRaw[0]?.cohort_month ?? null,
    loyalty,
    loyaltyTotal,
  };
}
