// Sample settings copied from docs/mockup/Settings.dc.html. Step 19 makes them editable and stored.

export const TABS = [
  ["targets", "Targets"],
  ["rules", "Rules"],
  ["platforms", "Platforms"],
  ["privacy", "Privacy"],
  ["users", "Users"],
  ["ai", "AI"],
] as const;

export type Tab = (typeof TABS)[number][0];

export const PLATFORMS: { id: string; name: string; note: string }[] = [
  { id: "meta", name: "Meta", note: "Fivetran sync · Conversions API send-back" },
  { id: "google", name: "Google Ads", note: "BigQuery transfer · offline conversions" },
  { id: "tiktok", name: "TikTok", note: "Fivetran sync · Events API send-back" },
  { id: "snap", name: "Snapchat", note: "Fivetran sync · Conversions API send-back" },
  { id: "asa", name: "Apple Search Ads", note: "API sync · AdServices attribution" },
  { id: "singular", name: "Singular", note: "Attribution · raw export API" },
  { id: "hubspot", name: "HubSpot", note: "Sign-up and lifecycle records · API" },
];

export const USERS: { user: string; role: "Admin" | "Editor" | "Read-only" | "Approver"; access: string; last: string }[] = [
  { user: "David Feinberg", role: "Admin", access: "Everything, incl. settings and users", last: "Today" },
  { user: "Steven", role: "Admin", access: "Everything, incl. settings and users", last: "Yesterday" },
  { user: "Growth marketer", role: "Editor", access: "All screens; can propose budget changes", last: "Today" },
  { user: "Agency (TDMC)", role: "Read-only", access: "Funded data only – no persona or borrower detail", last: "2 days ago" },
  { user: "Compliance reviewer", role: "Approver", access: "Compliance queue; approves copy and budget changes", last: "Today" },
];

export const ROLE_CLASS = { Admin: "b-good", Editor: "b-grey", "Read-only": "b-grey", Approver: "b-warn" } as const;
