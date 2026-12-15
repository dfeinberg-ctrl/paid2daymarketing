import { query } from "./db";

export type Month = { key: string; label: string; start: string; end: string };

/** Months that have data, newest first. A month key is "YYYY-MM". */
export async function months(): Promise<Month[]> {
  const rows = await query<{ m: string }>(
    "select distinct strftime(date_day, '%Y-%m') as m from mart_money_view order by m desc",
  );
  return rows.map(({ m }) => toMonth(m));
}

export function toMonth(key: string): Month {
  const [y, mo] = key.split("-").map(Number);
  const end = new Date(Date.UTC(y, mo, 0)).toISOString().slice(0, 10);
  const label = new Date(Date.UTC(y, mo - 1, 1)).toLocaleString("en-AU", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  return { key, label, start: `${key}-01`, end };
}

/** The month a page shows: ?month=YYYY-MM if it has data, else the newest. */
export async function pickMonth(
  param: string | string[] | undefined,
): Promise<{ month: Month; all: Month[] }> {
  const all = await months();
  const want = typeof param === "string" ? param : undefined;
  return { month: all.find((m) => m.key === want) ?? all[0], all };
}
