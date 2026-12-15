// Sample copy from docs/mockup/Insights.dc.html. Step 9 replaces it with the weekly Claude job's output.

export const SUBTITLE =
  "Week 7 of launch · written from last week's funded borrowers, not clicks · 1,842 funded, A$58.10 per funded";

export const ONE_LINE =
  'Nurse-led "bills before payday" videos and Apple Search are carrying the week; speed hooks and generic Google Search are burning money.';

export type Point = { lead: string; text: string };

export const WORKING: Point[] = [
  { lead: 'Nurse persona + "bills before payday":', text: "A$38 per funded vs A$58 average (72 funded, 4 videos, Meta). Range A$31–47." },
  { lead: 'Apple Search "pay advance app":', text: "A$26 per funded, 82 funded. Volume-capped – raise the bid 15%." },
  { lead: "Pain call-out hooks", text: '("Rent\'s due Thursday…") hold 2.1x more viewers past 3 seconds than question hooks.' },
];

export const NOT_WORKING: Point[] = [
  { lead: "Speed hooks", text: '("cash in minutes") win on clicks (+40%) but fund 30% fewer applicants: they pull people who fail eligibility.' },
  { lead: "Google Search generic terms:", text: "A$125 per funded, twice the allowance." },
  { lead: '"loan no credit check":', text: "46 sign-ups, 0 funded, and a compliance risk. Blocked as a negative keyword." },
];

export const CHANGES = [
  "Move A$6,000 from Google Search generic terms to Apple Search Ads and Google App campaigns.",
  "Pause the 2 speed-hook videos on TikTok and Meta; brief replacements below.",
  'Test a "why we need your bank" screen: 2,269 people stalled at bank connection last month.',
];

export const BRIEFS = [
  {
    kicker: "Brief A · tests a new hook on the winning angle",
    persona: "ED nurse on a rotating roster",
    angle: "bills before payday",
    hook: '"Night shift, rego due, pay\'s still four days away."',
  },
  {
    kicker: "Brief B · extends the winning persona",
    persona: "aged care worker, parent of two",
    angle: "surprise expense (school costs)",
    hook: '"Excursion money due tomorrow. Payday\'s Thursday."',
  },
];
export const MUST_SHOW = 'the fee in the same frame as "no interest"';
export const NEVER_SAY = "free money · no credit check · guaranteed approval";

export const NOT_ENOUGH_DATA: [string, string][] = [
  ['Snapchat · "Budget like a nurse"', "22 of 30"],
  ['Google · "emergency money"', "14 of 30"],
  ["Persona: police", "1 creative of 2"],
];

export const GUARDRAILS: [string, string][] = [
  ["Arrears, all cohorts", "1.9% · under 3% limit"],
  ["Hardship requests", "0.4%"],
  ["Ads flagged for stretched borrowers", "None this week"],
];

// Shared by the page and its client component (a "use client" module can't export plain values to the server).
export const BTN = { minHeight: 44, padding: "0 16px", borderRadius: 8, font: "600 14px Inter, sans-serif", cursor: "pointer" } as const;
export const GHOST = { ...BTN, border: "1px solid var(--line-2)", background: "#fff", color: "var(--ink)" } as const;
