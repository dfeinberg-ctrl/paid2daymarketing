// Sample creatives from docs/mockup/Creatives.dc.html. Step 15 replaces them with the tagger's output.

export type Kind = "video" | "image" | "headline";
export type CreativeStatus = "Live" | "Paused" | "Fatigued" | "In review";
export type Tag = [key: string, value: string, confidence: number];
export type Creative = {
  id: string;
  kind: Kind;
  tint: "b" | "a" | "g" | "l" | "tl";
  title: string;
  channel: string;
  creator: string;
  tags: Tag[];
  spend: string;
  hookRate: string;
  cpf: string;
  funded: number;
  fatigue: string;
  fatigueLevel: 0 | 1 | 2;
  status: CreativeStatus;
  trend: number[]; // cost per funded, weeks 4–7
  transcript: string;
};

/** Tags under this confidence go to human review. */
export const REVIEW_BELOW = 70;

const c = (
  id: string, kind: Kind, tint: Creative["tint"], title: string, channel: string, creator: string, tags: Tag[],
  spend: string, hookRate: string, cpf: string, funded: number, fatigue: string, fatigueLevel: 0 | 1 | 2,
  status: CreativeStatus, trend: number[], transcript: string,
): Creative => ({ id, kind, tint, title, channel, creator, tags, spend, hookRate, cpf, funded, fatigue, fatigueLevel, status, trend, transcript });

export const CREATIVES: Creative[] = [
  c("c1", "video", "b", "Rent's due Thursday, pay's Friday", "Meta", "Creator 07", [["Angle", "Bills before payday", 94], ["Persona", "Nurse", 97], ["Hook", "Pain call-out", 91], ["Format", "Talking head · 18s", 99], ["Tone", "Warm, relatable", 88]], "A$6,120", "34%", "A$41.35", 148, "none – freq. 2.1", 0, "Live", [46.2, 43.8, 42.1, 41.35], '0–3s: "Rent\'s due Thursday. Pay\'s Friday." Voice: "Shift done, rent out Thursday, pay lands Friday. A$400 now, fixed 5% fee, repaid on payday."'),
  c("c2", "video", "a", "Car broke down before payday", "Meta", "Creator 03", [["Angle", "Surprise expense", 92], ["Persona", "Aged-care worker", 89], ["Hook", "Story open", 84], ["Format", "Skit · 24s", 98], ["Tone", "Humorous", 76]], "A$5,480", "29%", "A$52.69", 104, "freq. 3.4 rising · CPM +9%", 1, "Live", [49.1, 50.2, 51.4, 52.69], '0–3s: "Car died. Payday is 6 days away." Voice: "Mechanic says A$380 and my shift starts at six."'),
  c("c3", "video", "g", "Skip the overdraft fee", "Meta", "Creator 11", [["Angle", "Cheaper than overdraft", 95], ["Persona", "Police / first responder", 81], ["Hook", "Comparison", 87], ["Format", "Talking head · 15s", 99], ["Tone", "Matter-of-fact", 90]], "A$3,950", "21%", "A$55.63", 71, "hook rate 30% → 21% · CPM +22% · freq. 4.1", 2, "Fatigued", [44.8, 47.9, 51.6, 55.63], '0–3s: "Overdraft fee again?" Voice: "One fixed 5% fee, no interest – cheaper than my bank."'),
  c("c4", "video", "l", "Cash in minutes", "TikTok", "Creator 05", [["Angle", "Speed", 96], ["Persona", "Teacher / aide", 73], ["Hook", "Speed", 98], ["Format", "Green screen · 12s", 99], ["Tone", "Hype", 85]], "A$4,200", "38%", "A$80.77", 52, "paused – clicks, not funded", 0, "Paused", [72.4, 76.1, 79.3, 80.77], '0–3s: "Cash in minutes." Voice: "Tap, connect your bank, get paid early."'),
  c("c5", "video", "b", "Budget like a nurse", "Snapchat", "Creator 09", [["Angle", "Budgeting", 66], ["Persona", "Nurse", 62], ["Hook", "Question", 71], ["Format", "App demo · 30s", 97], ["Tone", "Calm", 69]], "A$2,860", "18%", "A$130.00", 22, "not enough data (22 funded)", 0, "In review", [141, 136.5, 133.2, 130], '0–3s: "How I budget on a nurse\'s pay." Tagger unsure: budgeting or pay advance?'),
  c("c6", "image", "tl", '"Bills before payday" asset group', "Google App · PMax, YouTube", "In-house design", [["Angle", "Bills before payday", 97], ["Persona", "Broad", 90], ["Hook", "Calendar visual", 83], ["Format", "Static 1:1 + 6s bumper", 95], ["Tone", "Plain", 92]], "A$7,800", "41%", "A$39.80", 196, "none – freq. 1.8", 0, "Live", [43.1, 41.7, 40.2, 39.8], 'Headlines: "Bills before payday? Sorted." · "Fixed 5% fee. No interest."'),
  c("c7", "image", "a", "Shift's done, pay's not", "Meta", "Creator 14 (photo)", [["Angle", "Shift work", 88], ["Persona", "Aged-care worker", 58], ["Hook", "Contrast line", 79], ["Format", "Static 1:1", 99], ["Tone", "Warm, relatable", 84]], "A$2,400", "n/a (static)", "A$52.17", 46, "frequency 2.6 · CPM +6%", 0, "Live", [55.3, 54.1, 53, 52.17], 'Image text: "Shift\'s done. Pay\'s not." Tagger unsure: aged-care or hospital uniform?'),
  c("c8", "video", "g", "Teacher aide payday maths", "TikTok", "Creator 12", [["Angle", "Budgeting", 74], ["Persona", "Teacher / aide", 68], ["Hook", "Question", 61], ["Format", "Talking head · 21s", 98], ["Tone", "Humorous", 80]], "A$1,900", "27%", "A$105.56", 18, "new – 6 days live", 0, "In review", [118, 112.4, 108.9, 105.56], '0–3s: "Payday maths, teacher aide edition." Voice: "How I cover the gap without the credit card."'),
  c("c9", "headline", "b", "Pay advance app – fixed 5% fee", "Apple Search Ads", "Agency", [["Angle", "Fee transparency", 93], ["Persona", "Broad", 95], ["Hook", "Price-led", 88], ["Format", "Search headline · 30 char", 99], ["Tone", "Plain", 96]], "A$2,140", "n/a (search)", "A$26.10", 82, "none", 0, "Live", [29.8, 28.1, 26.9, 26.1], 'Headline: "Pay advance app – fixed 5% fee".'),
];

export const KIND_LABEL: Record<Kind, string> = { video: "Video · 9:16", image: "Image · 1:1", headline: "Search headline" };

export const FILTERS = [
  ["all", "All"],
  ["video", "Video"],
  ["image", "Image"],
  ["headline", "Search headlines"],
  ["rev", "Needs tag review"],
] as const;
export type Filter = (typeof FILTERS)[number][0];

export const TAG_KEYS = ["Angle", "Persona", "Hook", "Format / length", "Tone"];
export const TAG_VALUES: Record<string, string[]> = {
  Angle: ["Bills before payday", "Surprise expense", "Cheaper than overdraft", "Budgeting"],
  Persona: ["Nurse", "Aged-care worker", "Teacher / aide", "Police / first responder", "Cleaner"],
  Hook: ["Pain call-out", "Question", "Story open", "Comparison"],
  Tone: ["Warm, relatable", "Humorous"],
};

/** Corrections the team made before this week (mockup's base count). */
export const CORRECTED_BEFORE = 14;
