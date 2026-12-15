// Sample queue copied from docs/mockup/Compliance.dc.html. Step 12 replaces it with real submissions.

export type ReviewStatus = "Awaiting review" | "Changes requested" | "Approved" | "Blocked";

export const STATUS_STYLE: Record<ReviewStatus, React.CSSProperties> = {
  "Awaiting review": { background: "#FEF3C7", color: "#78350F" },
  "Changes requested": { background: "#FFEDD5", color: "#7C2D12" },
  Approved: { background: "#DBEAFE", color: "#1E3A8A" },
  Blocked: { background: "#0F172A", color: "#FFFFFF" },
};

export const CHECKS = [
  'Fee wording: "fixed 5% fee" with any "no interest"',
  "No banned phrases",
  "No urgency or pressure language",
  "Age 18+ targeting only",
  "Claims match the target market",
];

export type Item = {
  id: string;
  name: string;
  type: string;
  src: string;
  when: string;
  rev: string;
  status: ReviewStatus;
  text: string;
  flags: string[];
  /** Failed check index (into CHECKS) → reason. */
  fails: Record<number, string>;
};

export const ITEMS: Item[] = [
  { id: "i1", name: "“Rent’s due Thursday” v2 cut", type: "UGC video", src: "Influee · Creator 07", when: "14 Dec 9:10am", rev: "A. Ng", status: "Awaiting review", text: "Rent's due Thursday. Pay's Friday. Shift done, rent out Thursday, pay lands Friday. A$400 of my earned pay now, a fixed 5% fee, no interest, repaid on payday.", flags: [], fails: {} },
  { id: "i2", name: "Aged-care night-shift brief", type: "AI brief", src: "AI draft", when: "14 Dec 7:45am", rev: "A. Ng", status: "Awaiting review", text: "Hook: \"Car's dead and payday is a week away.\" Show the worker leaving a night shift. Line: \"Don't wait – get cash before it's too late.\" End card: no interest, download the app. Audience: 18–54, aged-care job titles.", flags: ["Don't wait", "before it's too late", "no interest"], fails: { 0: '"No interest" shown without "fixed 5% fee"', 2: 'Pressure: "Don\'t wait", "before it\'s too late"' } },
  { id: "i3", name: "“Instant approval, cash today”", type: "Search headline", src: "Agency", when: "13 Dec 4:20pm", rev: "M. Rossi", status: "Awaiting review", text: "Instant approval, cash today | No credit check pay advance | Apply in 2 minutes", flags: ["Instant approval", "No credit check"], fails: { 0: "No fee wording in any headline", 1: 'Banned: "instant approval", "no credit check"' } },
  { id: "i4", name: "“Cash in minutes” v3", type: "UGC video", src: "Influee · Creator 05", when: "12 Dec 11:05am", rev: "A. Ng", status: "Changes requested", text: "Cash in minutes. Need money right now? Tap, connect your bank, and it's yours. No interest, ever.", flags: ["right now", "No interest"], fails: { 0: '"No interest" shown without "fixed 5% fee"', 2: 'Pressure: "right now"' } },
  { id: "i5", name: "“Shift’s done, pay’s not”", type: "Image", src: "Agency", when: "11 Dec 2:30pm", rev: "M. Rossi", status: "Approved", text: "Shift's done. Pay's not. Get part of your earned pay now – fixed 5% fee, repaid on payday.", flags: [], fails: {} },
  { id: "i6", name: "“Get paid before payday”", type: "Search headline", src: "AI draft", when: "2 Dec 10:12am", rev: "A. Ng", status: "Approved", text: "Get paid before payday | Fixed 5% fee. No interest. | Up to A$400 of earned pay", flags: [], fails: {} },
  { id: "i7", name: "“Payday maths, teacher aide edition”", type: "UGC video", src: "Influee · Creator 12", when: "13 Dec 6:40pm", rev: "Unassigned", status: "Awaiting review", text: "Payday maths, teacher aide edition. Between Centrelink and uni fees every dollar counts – a fixed 5% fee beats my credit card.", flags: ["Centrelink", "uni fees"], fails: { 4: "Mentions benefits and study – outside the target market" } },
  { id: "i8", name: "“Free money before payday”", type: "AI brief", src: "AI draft", when: "10 Dec 3:00pm", rev: "M. Rossi", status: "Blocked", text: 'Hook: "Free money before payday!" Targeting: ages 16–24, TikTok. CTA: "Guaranteed approval – grab it now."', flags: ["Free money", "16–24", "Guaranteed approval", "grab it now"], fails: { 0: "No fee wording", 1: 'Banned: "free money", "guaranteed approval"', 2: 'Pressure: "grab it now"', 3: "Targets ages 16–24 – includes under-18s" } },
];

export type LogEntry = { who: string; what: string; when: string };

export const LOG: LogEntry[] = [
  { who: "M. Rossi", what: "approved “Shift’s done, pay’s not” (image)", when: "11 Dec, 4:02pm" },
  { who: "A. Ng", what: "requested changes on “Cash in minutes” v3", when: "12 Dec, 3:40pm" },
  { who: "M. Rossi", what: "blocked “Free money before payday” (AI brief)", when: "10 Dec, 3:22pm" },
  { who: "A. Ng", what: "approved “Get paid before payday” (headline)", when: "2 Dec, 1:05pm" },
];

export const BANNED = ["free money", "no credit check", "guaranteed approval", "instant approval"];
export const PRESSURE = ["act now", "don't wait", "before it's too late", "right now"];

/** Split text into plain and flagged segments, matching flags case-insensitively. */
export function segments(text: string, flags: string[]): { x: string; hit: boolean }[] {
  if (!flags.length) return [{ x: text, hit: false }];
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const lower = flags.map((f) => f.toLowerCase());
  return text
    .split(new RegExp(`(${flags.map(esc).join("|")})`, "i"))
    .filter(Boolean)
    .map((x) => ({ x, hit: lower.includes(x.toLowerCase()) }));
}
