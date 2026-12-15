import { query } from "@/lib/db";
import { ratio } from "@/lib/format";
import type { Month } from "@/lib/period";

type Raw = {
  channel: string;
  channel_name: string;
  stage: string;
  stage_order: number;
  stage_label: string;
  people: number;
  previous: number | null;
  low: number | null;
  high: number | null;
};

export type Stage = Omit<Raw, "channel" | "channel_name"> & {
  step: number | null; // conversion from the stage above
  share: number | null; // share of clicks still in the funnel
};

export type ChannelDropoff = {
  channel: string;
  channel_name: string;
  downloadToSignedUp: number | null;
  signedUpToBank: number | null;
  bankToApproved: number | null;
  downloadToFunded: number | null;
};

export type FunnelView = {
  channels: { channel: string; channel_name: string }[];
  stages: Stage[];
  spend: number;
  dropoff: ChannelDropoff[];
};

// Stages the borrower acts on; approved and KYC are our credit decisions, not leaks to fix.
export const USER_STAGES = [
  "sign_up_started",
  "account_created",
  "signed_up",
  "bank_connected",
  "first_advance_funded",
];

/** Sum the per-channel stage rows, then compute rates from the sums. */
function stages(rows: Raw[]): Stage[] {
  const by = new Map<string, Raw>();
  for (const r of rows) {
    const s = by.get(r.stage);
    if (!s) by.set(r.stage, { ...r });
    else {
      s.people += r.people;
      s.previous = r.previous === null ? s.previous : (s.previous ?? 0) + r.previous;
    }
  }
  const list = [...by.values()].sort((a, b) => a.stage_order - b.stage_order);
  const clicks = list.find((s) => s.stage === "clicks")?.people ?? null;
  return list.map(({ channel: _c, channel_name: _n, ...s }) => ({
    ...s,
    step: ratio(s.people, s.previous),
    share: s.stage_order >= 2 ? ratio(s.people, clicks) : null,
  }));
}

export const people = (s: Stage[], stage: string) => s.find((x) => x.stage === stage)?.people ?? 0;

/** The seven paid channels ("organic" has no clicks; "other" is an unmapped partner). */
export async function funnelView(month: Month, channel?: string): Promise<FunnelView> {
  const raw = await query<Raw & { sort_order: number }>(
    `select channel, channel_name, min(sort_order) as sort_order, stage, stage_order, stage_label,
        sum(people) as people, sum(previous_stage_people) as previous,
        benchmark_low as low, benchmark_high as high
     from mart_funnel
     where date_day between $1 and $2 and channel not in ('organic', 'other')
     group by channel, channel_name, stage, stage_order, stage_label, benchmark_low, benchmark_high
     order by sort_order, stage_order`,
    [month.start, month.end],
  );
  const channels = [...new Map(raw.map((r) => [r.channel, r.channel_name])).entries()].map(
    ([c, n]) => ({ channel: c, channel_name: n }),
  );
  const pick = channels.some((c) => c.channel === channel) ? channel : undefined;

  const spendRows = await query<{ channel: string; spend: number }>(
    `select channel, sum(spend) as spend from mart_money_view
     where date_day between $1 and $2 and channel not in ('organic', 'other')
     group by channel`,
    [month.start, month.end],
  );

  const dropoff = channels
    .map(({ channel: c, channel_name }) => {
      const s = stages(raw.filter((r) => r.channel === c));
      const p = (k: string) => people(s, k);
      return {
        channel: c,
        channel_name,
        downloadToSignedUp: ratio(p("signed_up"), p("install")),
        signedUpToBank: ratio(p("bank_connected"), p("signed_up")),
        bankToApproved: ratio(p("approved"), p("bank_connected")),
        downloadToFunded: ratio(p("first_advance_funded"), p("install")),
      };
    })
    .sort((a, b) => (b.downloadToFunded ?? 0) - (a.downloadToFunded ?? 0));

  return {
    channels,
    stages: stages(pick ? raw.filter((r) => r.channel === pick) : raw),
    spend: spendRows.filter((r) => !pick || r.channel === pick).reduce((a, r) => a + r.spend, 0),
    dropoff,
  };
}
