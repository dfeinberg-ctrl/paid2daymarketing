import { query } from "@/lib/db";
import { MEDIA_ALLOWANCE } from "@/lib/config";

// mart_personas already applies rule 2 (hidden groups carry null figures, including groups hidden
// so none can be worked out by subtraction) and rule 3 (ledger fields only). This file only reads
// it: no totals across groups, nothing recomputed for a hidden group.

export const DIMENSIONS = [
  { key: "anzsco_group", label: "Occupation", note: "ANZSCO unit group, from the loan ledger." },
  { key: "age_band", label: "Age band", note: "Age band at sign-up." },
  { key: "sa4_name", label: "Region", note: "ABS SA4 region of residence." },
  { key: "pay_cycle", label: "Pay cycle", note: "Pay cycle recorded on the loan ledger." },
  { key: "employer_industry", label: "Employer industry", note: "ANZSIC division of the employer." },
] as const;
export type Dimension = (typeof DIMENSIONS)[number]["key"];

// Mockup's "above the 3% limit" for arrears.
export const ARREARS_LIMIT = 0.03;

export type PersonaRow = {
  dimension: Dimension;
  value: string;
  is_hidden: boolean;
  can_recommend: boolean;
  funded: number | null;
  organic_funded: number | null;
  cost_per_funded: number | null;
  fees_90d_per_funded: number | null;
  net_90d_per_funded: number | null;
  arrears_rate: number | null;
  hardship_rate: number | null;
  share_of_funded: number | null;
};

export type PersonaVerdict = "Scale" | "Keep" | "Watch" | "No verdict" | "Hidden";

export function personaVerdict(r: PersonaRow): PersonaVerdict {
  if (r.is_hidden) return "Hidden";
  if (!r.can_recommend) return "No verdict";
  if ((r.arrears_rate ?? 0) > ARREARS_LIMIT) return "Watch";
  return r.cost_per_funded !== null && r.cost_per_funded <= MEDIA_ALLOWANCE ? "Scale" : "Keep";
}

export const pickDimension = (p: string | string[] | undefined): Dimension =>
  DIMENSIONS.find((d) => d.key === p)?.key ?? "anzsco_group";

export async function personaRows(): Promise<PersonaRow[]> {
  return query<PersonaRow>(
    `select dimension, value, is_hidden, can_recommend, funded, organic_funded, cost_per_funded,
        fees_90d_per_funded, net_90d_per_funded, arrears_rate, hardship_rate, share_of_funded
     from mart_personas
     order by dimension, is_hidden, funded desc, value`,
  );
}

export type Highlights = {
  cheapest: PersonaRow | undefined; // lowest cost per funded among recommendable, arrears within limit
  highestFees: PersonaRow | undefined;
  bestNet: PersonaRow | undefined;
  watch: PersonaRow | undefined; // highest arrears among shown groups
};

/** KPI picks across every dimension; only groups that may be recommended (rule 2). */
export function highlights(rows: PersonaRow[]): Highlights {
  const rec = rows.filter((r) => r.can_recommend);
  const best = (xs: PersonaRow[], k: keyof PersonaRow, dir: 1 | -1) =>
    xs
      .filter((r) => r[k] !== null)
      .sort((a, b) => dir * ((a[k] as number) - (b[k] as number)))[0];
  return {
    cheapest: best(rec.filter((r) => (r.arrears_rate ?? 0) <= ARREARS_LIMIT), "cost_per_funded", 1),
    highestFees: best(rec, "fees_90d_per_funded", -1),
    bestNet: best(rec, "net_90d_per_funded", -1),
    watch: best(rows.filter((r) => !r.is_hidden), "arrears_rate", -1),
  };
}
