// Sample journeys from docs/mockup/Journeys.dc.html. Rule 4: masked ID, age band, suburb-level
// region and occupation only; no name, DOB, address, phone or email may be added here.

export type Tone = "ok" | "warn" | "bad" | "mu";
export type Status = "Funded" | "Repeat x3" | "Stalled at bank" | "Declined";
export type Step = [when: string, elapsed: string, title: string, detail: string, tone: Tone];
export type Borrower = {
  id: string;
  age: string;
  region: string;
  occ: string;
  channel: string;
  status: Status;
  device: string;
  attr: string;
  ttf: string;
  fees: string;
  steps: Step[];
};

export const PEOPLE: Borrower[] = [
  { id: "P2D-48213", age: "25–34", region: "Parramatta NSW", occ: "Registered nurse", channel: "Meta", status: "Repeat x3", device: "Android", attr: "Deterministic", ttf: "31 min", fees: "A$80", steps: [
    ["27 Oct 20:41", "Start", "Ad seen", 'Meta · Instagram Reels · Campaign "Nurses – NSW – fortnightly" · Ad "Rent\'s due Thursday, pay\'s Friday" (Creator 07)', "ok"],
    ["27 Oct 20:42", "+1 min", "Click", "Click ID (fbclid) captured", "ok"],
    ["27 Oct 20:42", "+1 min", "Google Play listing", "Store page viewed", "ok"],
    ["27 Oct 20:44", "+3 min", "Download", "Attribution: deterministic – Play Install Referrer matched the fbclid", "ok"],
    ["27 Oct 20:58", "+17 min", "Sign-up", "Started 20:46 · account created 20:51 · employer and fortnightly pay cycle confirmed 20:58", "ok"],
    ["27 Oct 21:03", "+22 min", "Bank connected", "Open Banking (CDR) consent, 90 days of transactions", "ok"],
    ["27 Oct 21:04", "+23 min", "Approved", "Limit A$400 · salary every second Thursday", "ok"],
    ["27 Oct 21:09", "+28 min", "KYC passed", "ID document and liveness check", "ok"],
    ["27 Oct 21:12", "+31 min", "First advance", "A$400 · fee A$20 · repaid 6 Nov on payday", "ok"],
    ["10 Nov 19:30", "+14 days", "Repeat advance 2", "A$400 · fee A$20 · repaid 20 Nov", "ok"],
    ["24 Nov 07:15", "+28 days", "Repeat advance 3", "A$400 · fee A$20 · repaid 4 Dec", "ok"],
    ["8 Dec 21:02", "+42 days", "Repeat advance 4", "A$400 · fee A$20 · due 18 Dec", "ok"]] },
  { id: "P2D-61907", age: "35–44", region: "Ipswich QLD", occ: "Teacher aide", channel: "Google Search", status: "Stalled at bank", device: "Android", attr: "Deterministic", ttf: "Not funded yet", fees: "A$0", steps: [
    ["12 Dec 07:58", "Start", "Search ad seen", 'Google Search · Campaign "Generic – pay advance" · Ad "Bills before payday" · Keyword: pay advance app (phrase)', "ok"],
    ["12 Dec 07:58", "+0 min", "Click", "Click ID (gclid) captured", "ok"],
    ["12 Dec 07:59", "+1 min", "Website", "paid2day.com.au/pay-advance · app banner tapped", "ok"],
    ["12 Dec 08:01", "+3 min", "Download", "Attribution: deterministic – gclid passed through Play Install Referrer", "ok"],
    ["12 Dec 08:15", "+17 min", "Sign-up", "Account created 08:09 · signed up 08:15", "ok"],
    ["12 Dec 08:16", "+18 min", "Bank connection started", "Consent screen opened, left at the bank login step", "warn"],
    ["12 Dec 08:19", "2 days ago", "Stalled at bank connection", "No activity since", "bad"],
    ["13 Dec 09:00", "+1 day", "HubSpot nudge sent", 'Email and push: "Finish connecting your bank – about 2 minutes" · opened 12:14, not yet returned', "warn"],
    ["15 Dec 09:00", "Scheduled", "Second nudge", "Push with a short help article on bank login", "mu"]] },
  { id: "P2D-30558", age: "25–34", region: "Brunswick VIC", occ: "Early-childhood educator", channel: "TikTok (modelled)", status: "Funded", device: "iOS", attr: "Modelled", ttf: "13 hours", fees: "A$20", steps: [
    ["28 Nov 19:06", "Start", "Ad seen", 'TikTok · Campaign "Educators – VIC" · Ad "Cash in minutes" · opened in TikTok\'s in-app browser', "ok"],
    ["28 Nov 19:07", "+1 min", "Click", "No click ID – iOS user did not allow tracking (ATT)", "warn"],
    ["28 Nov 19:07", "+1 min", "App Store page", "Store page viewed", "ok"],
    ["28 Nov 19:09", "+3 min", "Download", "Attribution: modelled – SKAdNetwork postback (arrived 30 Nov) credited to TikTok with 0.62 confidence", "warn"],
    ["28 Nov 19:24", "+18 min", "Sign-up", 'Account created 19:16 · signed up 19:24 · "How did you hear about us?" answered TikTok', "ok"],
    ["28 Nov 19:31", "+25 min", "Bank connected", "Open Banking (CDR) consent", "ok"],
    ["28 Nov 19:32", "+26 min", "Approved", "Limit A$400 · weekly pay", "ok"],
    ["29 Nov 08:10", "+13 hours", "KYC passed", "Licence photo re-taken after a blurry first upload", "ok"],
    ["29 Nov 08:14", "+13 hours", "First advance", "A$400 · fee A$20 · repaid 4 Dec", "ok"]] },
  { id: "P2D-52764", age: "45–54", region: "Charlestown NSW", occ: "Aged-care worker", channel: "Meta", status: "Funded", device: "Android", attr: "Deterministic", ttf: "32 min", fees: "A$20", steps: [
    ["5 Dec 18:20", "Start", "Ad seen", 'Meta · Facebook feed · Ad "Car broke down before payday"', "ok"],
    ["5 Dec 18:24", "+4 min", "Download", "Attribution: deterministic – Play Install Referrer", "ok"],
    ["5 Dec 18:41", "+21 min", "Signed up, bank connected, approved", "KYC passed 18:49", "ok"],
    ["5 Dec 18:52", "+32 min", "First advance", "A$400 · fee A$20 · repaid 12 Dec", "ok"]] },
  { id: "P2D-19340", age: "18–24", region: "Penrith NSW", occ: "Retail casual", channel: "TikTok", status: "Declined", device: "iOS", attr: "Modelled", ttf: "–", fees: "A$0", steps: [
    ["9 Dec 22:10", "Start", "Ad seen", 'TikTok · Ad "Cash in minutes"', "ok"],
    ["9 Dec 22:13", "+3 min", "Download", "Attribution: modelled – SKAdNetwork", "warn"],
    ["9 Dec 22:30", "+20 min", "Signed up, bank connected", "Salary credits irregular over 90 days", "ok"],
    ["9 Dec 22:31", "+21 min", "Declined", "Irregular income – excluded persona. Ad spend counted as waste for this ad.", "bad"]] },
  { id: "P2D-77125", age: "35–44", region: "Joondalup WA", occ: "Police officer", channel: "Apple Search Ads", status: "Funded", device: "iOS", attr: "Deterministic", ttf: "28 min", fees: "A$20", steps: [
    ["30 Nov 06:40", "Start", "Search ad seen", "Apple Search Ads · Keyword: pay advance app", "ok"],
    ["30 Nov 06:42", "+2 min", "Download", "Attribution: deterministic – Apple AdServices token", "ok"],
    ["30 Nov 07:05", "+25 min", "Signed up, bank connected, approved", "KYC passed 07:06", "ok"],
    ["30 Nov 07:08", "+28 min", "First advance", "A$400 · fee A$20 · repaid 11 Dec", "ok"]] },
  { id: "P2D-44610", age: "25–34", region: "Geelong VIC", occ: "Bus driver", channel: "Snapchat", status: "Stalled at bank", device: "iOS", attr: "Modelled", ttf: "Not funded yet", fees: "A$0", steps: [
    ["11 Dec 17:50", "Start", "Ad seen", 'Snapchat · Ad "Budget like a nurse"', "ok"],
    ["11 Dec 17:53", "+3 min", "Download", "Attribution: modelled – iOS user did not allow tracking", "warn"],
    ["11 Dec 18:04", "+14 min", "Signed up", "Pay cycle: weekly", "ok"],
    ["11 Dec 18:05", "3 days ago", "Stalled at bank connection", "Bank not yet on Open Banking – statement upload offered, HubSpot nudge sent 12 Dec", "bad"]] },
  { id: "P2D-85092", age: "55–64", region: "Sandy Bay TAS", occ: "Public servant", channel: "Google App", status: "Repeat x3", device: "Android", attr: "Deterministic", ttf: "28 min", fees: "A$80", steps: [
    ["29 Oct 12:30", "Start", "Ad seen", 'Google App campaign · YouTube · Asset group "Bills before payday"', "ok"],
    ["29 Oct 12:33", "+3 min", "Download", "Attribution: deterministic – Play Install Referrer", "ok"],
    ["29 Oct 12:58", "+28 min", "First advance", "A$400 · fee A$20 · repaid on payday", "ok"],
    ["12 Nov – 10 Dec", "+6 weeks", "Repeat advances 2–4", "3 × A$400 · fees A$60 · all repaid on time", "ok"]] },
];
