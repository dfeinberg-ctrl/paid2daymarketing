// Sample figures copied from docs/mockup/Health.dc.html. Step 13 replaces them with real checks.

export type Severity = "Critical" | "Warning" | "Info";

export const SEVERITY_CLASS: Record<Severity, string> = {
  Critical: "b-bad",
  Warning: "b-warn",
  Info: "b-good",
};

// `href` is set where the action opens another screen; actions that would change spend or a
// connection have none, because those need a person to approve them (CLAUDE.md rule 5).
export const ALERTS: { sev: Severity; title: string; detail: string; action: string; href?: string }[] = [
  { sev: "Critical", title: "Meta cost per funded up 32% in 3 days (CPM spike)", detail: "A$55.88 → A$73.76 · CPM up 41% across nurse and aged-care ad sets · 2 hours ago", action: "Review Meta ad sets", href: "/ads" },
  { sev: "Critical", title: "Snapchat 'funded' events not received for 26 hours", detail: "Send-back token expired – Snapchat is optimising on sign-ups only · 4 hours ago", action: "Reconnect Snapchat", href: "/settings" },
  { sev: "Warning", title: "Possible install fraud: affiliate source X – 140 installs, 0 sign-ups, same device model", detail: "All installs from one device model in a 6-hour window · 9 hours ago", action: "Pause source X" },
  { sev: "Warning", title: "Creative fatigue: 'Car broke down before payday' frequency 4.1", detail: "Click rate down 28% this week · cost per funded drifting up · yesterday", action: "Brief new variant", href: "/creatives" },
  { sev: "Warning", title: "Budget pacing: Google App 18% over plan", detail: "A$15,907 spent vs A$13,480 planned to date · yesterday", action: "Open budget planner", href: "/planner" },
  { sev: "Info", title: "Arrears in Month-1 cohort 2.1% (limit 3%)", detail: "Within limit; blended arrears 1.9% · 2 days ago", action: "View cohort", href: "/payback" },
];

export const CONNECTORS: {
  source: string;
  method: string;
  lastSync: string;
  rows: string;
  stale?: string;
  ui: string;
  store: string;
  diff: string;
  flagged?: boolean;
}[] = [
  { source: "Meta", method: "Fivetran", lastSync: "5:42am", rows: "48,210", ui: "A$44,712", store: "A$44,541", diff: "−0.4%" },
  { source: "Google Ads", method: "Google BigQuery transfer", lastSync: "4:10am", rows: "91,436", ui: "A$31,902", store: "A$31,814", diff: "−0.3%" },
  { source: "TikTok", method: "Fivetran", lastSync: "5:38am", rows: "12,904", ui: "A$8,520", store: "A$8,484", diff: "−0.4%" },
  { source: "Snapchat", method: "Fivetran", lastSync: "5:40am", rows: "10,388", ui: "A$8,511", store: "A$8,484", diff: "−0.3%" },
  { source: "Apple Search Ads", method: "API", lastSync: "5:15am", rows: "6,742", ui: "A$7,423", store: "A$7,423", diff: "0.0%" },
  { source: "Affiliates", method: "CSV upload", lastSync: "12 Dec", rows: "418", stale: "Stale · 2 days", ui: "A$5,610", store: "A$5,302", diff: "−5.5%", flagged: true },
  { source: "Singular attribution", method: "API", lastSync: "5:50am", rows: "154,880", ui: "–", store: "–", diff: "–" },
  { source: "Loan ledger", method: "Server events", lastSync: "Live", rows: "23,617", ui: "–", store: "–", diff: "–" },
  { source: "HubSpot", method: "API", lastSync: "3:00am", rows: "8,103", ui: "–", store: "–", diff: "–" },
];

export const SENDBACKS: { platform: string; sent: string; accepted: string; match: string; error: string; status: "Healthy" | "Failing" | "Not supported" }[] = [
  { platform: "Meta (Conversions API)", sent: "1,875", accepted: "1,861", match: "Event match 7.8/10", error: "None in 7 days", status: "Healthy" },
  { platform: "Google Ads (offline conversions)", sent: "1,875", accepted: "1,706", match: "Match rate 91%", error: "12 Dec · 14 events with expired click ID", status: "Healthy" },
  { platform: "TikTok (Events API)", sent: "1,875", accepted: "1,792", match: "Match rate 6.9/10", error: "None in 7 days", status: "Healthy" },
  { platform: "Snapchat (Conversions API)", sent: "1,748", accepted: "1,748", match: "Match rate 6.1/10", error: "13 Dec 4:12am · 401 access token expired · 127 events queued", status: "Failing" },
  { platform: "Apple Search Ads", sent: "–", accepted: "–", match: "–", error: "No send-back; attribution via AdServices", status: "Not supported" },
];

export const SENDBACK_CLASS = { Healthy: "b-good", Failing: "b-bad", "Not supported": "b-grey" } as const;
