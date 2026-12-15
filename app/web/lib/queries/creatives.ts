import { query } from "@/lib/db";
import { GROUP_LABEL } from "@/lib/creative-tags";

// Creative engine (steps 9/15): mart_creative_performance, mart_creative_tags, mart_tag_performance
// and the Monday report's ai_* tables. Verdicts are computed in dbt (macros/creative_verdict.sql).

export type EngineVerdict = "Scale" | "Keep" | "Stop" | "Barred" | "Not enough data";

export type CreativeTag = { group: string; tag: string; label: string; confidence: number; corrected: boolean; aiTag: string };

export type CreativeRow = {
  ad_id: string;
  channel: string;
  channel_name: string;
  name: string;
  ad_text: string | null;
  spend: number;
  ctr: number | null;
  funded: number;
  cost_per_funded: number | null;
  cpf_low: number | null;
  cpf_high: number | null;
  base_cpf: number | null;
  net_value_per_funded: number | null;
  repeat_rate: number | null;
  arrears_rate: number | null;
  verdict: EngineVerdict;
  is_fatigued: boolean;
  ctr_change: number | null;
  tags: CreativeTag[];
};

export type TagRow = {
  tag_group: string;
  tag: string;
  tag_label: string;
  n_creatives: number;
  funded: number;
  cost_per_funded: number | null;
  cpf_shrunk: number | null;
  cpf_low: number | null;
  cpf_high: number | null;
  base_cpf: number | null;
  net_value_per_funded: number | null;
  verdict: EngineVerdict;
};

export { GROUP_LABEL, REVIEW_BELOW } from "@/lib/creative-tags";
const GROUPS = Object.keys(GROUP_LABEL);

const NAMES = `(select distinct channel, channel_name from mart_money_view)`;

export async function creativeLibrary(): Promise<{ creatives: CreativeRow[]; tags: TagRow[] }> {
  const ads = await query<Omit<CreativeRow, "tags">>(
    `select p.ad_id, p.channel, n.channel_name,
        coalesce(p.ad_name, 'Asset group ' || right(p.ad_id, 4)) as name, p.ad_text, p.spend, p.ctr,
        p.funded, p.cost_per_funded, p.cpf_low, p.cpf_high, p.base_cpf, p.net_value_per_funded,
        p.repeat_rate, p.arrears_rate, p.verdict, coalesce(p.is_fatigued, false) as is_fatigued,
        p.ctr_change
     from mart_creative_performance as p left join ${NAMES} as n using (channel)
     order by p.cost_per_funded nulls last`,
  );
  const tagRows = await query<{ ad_id: string; tag_group: string; tag: string; tag_label: string; ai_tag: string; confidence: number; is_corrected: boolean }>(
    `select ad_id, tag_group, tag, tag_label, ai_tag, confidence, is_corrected from mart_creative_tags`,
  );
  const byAd = new Map<string, CreativeTag[]>();
  for (const t of tagRows) {
    const list = byAd.get(t.ad_id) ?? [];
    list.push({ group: t.tag_group, tag: t.tag, label: t.tag_label, confidence: t.confidence, corrected: t.is_corrected, aiTag: t.ai_tag });
    byAd.set(t.ad_id, list);
  }
  const order = (g: string) => GROUPS.indexOf(g);
  const creatives = ads.map((a) => ({ ...a, tags: (byAd.get(a.ad_id) ?? []).sort((x, y) => order(x.group) - order(y.group)) }));
  const tags = await query<TagRow>(
    `select tag_group, tag, tag_label, n_creatives, funded, cost_per_funded, cpf_shrunk, cpf_low,
        cpf_high, base_cpf, net_value_per_funded, verdict
     from mart_tag_performance where channel = 'all' order by cpf_shrunk nulls last`,
  );
  return { creatives, tags };
}

/** Ads page cards: best tag and best angle (never a Barred one), and the worst-costing hook. */
export function tagCards(tags: TagRow[]) {
  const judged = tags.filter((t) => t.verdict !== "Not enough data" && t.verdict !== "Barred" && t.tag !== "none");
  const best = judged.find((t) => t.verdict === "Scale") ?? null;
  const angle = judged.find((t) => t.tag_group === "angle") ?? null;
  const hooks = tags.filter((t) => t.tag_group === "hook" && t.verdict !== "Not enough data");
  const worstHook = hooks.length ? hooks[hooks.length - 1] : null;
  return { best, angle, worstHook };
}

export type Point = { lead: string; text: string };
export type Draft = {
  draft_id: string;
  kind: "change" | "brief" | "headline";
  text: string;
  compliance_status: "passed" | "blocked";
  compliance_issues: string;
  approval_status: string;
  approver_role: string;
};
export type MondayReport = {
  week_of: string;
  subtitle: string;
  one_line: string;
  working: Point[];
  not_working: Point[];
  fatigued: Point[];
  changes: string[];
  briefs: { kicker: string; persona: string; angle: string; hook: string }[];
  headlines: string[];
  not_enough_data: [string, string][];
  guardrails: [string, string][];
  must_show: string;
  never_say: string;
  model: string;
  generated_at: string;
  compliance: { checked: number; blocked: number };
};

/** The latest Monday report, or null until `python -m ai.monday_report` has run. */
export async function latestReport(): Promise<{ report: MondayReport; drafts: Draft[] } | null> {
  const [has] = await query<{ n: number }>(
    `select count(*) as n from information_schema.tables where table_name in ('ai_monday_report', 'ai_drafts')`,
  );
  if (has.n < 2) return null;
  const [row] = await query<{ week_of: string; report_json: string }>(
    `select week_of, report_json from ai_monday_report order by week_of desc limit 1`,
  );
  if (!row) return null;
  const drafts = await query<Draft>(
    `select draft_id, kind, text, compliance_status, compliance_issues, approval_status, approver_role
     from ai_drafts where week_of = $1 order by draft_id`,
    [row.week_of],
  );
  return { report: JSON.parse(row.report_json) as MondayReport, drafts };
}
