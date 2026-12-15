// Sample figures copied from docs/mockup/Experiments.dc.html. Step 16 replaces them with the test log.

export type TestStatus = "Ready to ship" | "Complete" | "Running" | "Learning";

export const STATUS_STYLE: Record<TestStatus, React.CSSProperties> = {
  "Ready to ship": { background: "#DBEAFE", color: "#1E3A8A" },
  Complete: { background: "#0F172A", color: "#FFFFFF" },
  Running: { background: "#F1F5F9", color: "#334155" },
  Learning: { background: "#FEF3C7", color: "#78350F" },
};

export const TESTS: {
  name: string;
  type: string;
  metric: string;
  status: TestStatus;
  days: string;
  sample: string;
  result: string;
  range: string;
  decision: string;
  decided: boolean;
}[] = [
  { name: "“Why we need your bank” screen", type: "Onboarding", metric: "Bank-connect rate", status: "Ready to ship", days: "18 of 14", sample: "2,140 / 1,500 sign-ups per arm", result: "+5.4 pts", range: "+3.1 to +7.7", decision: "Ship", decided: true },
  { name: "Meta geo holdout, 2 SA4 regions", type: "Geo holdout lift test", metric: "Incremental funded", status: "Complete", days: "28 of 28", sample: "2 vs 2 regions, 4 weeks", result: "~610 of 797", range: "540 to 680", decision: "Cap Meta", decided: true },
  { name: "“Rent’s due Thursday” vs “Car broke down” hook", type: "A/B creative", metric: "Cost per funded", status: "Running", days: "9 of 14", sample: "41 / 60 funded per arm", result: "−12%", range: "−25% to +2%", decision: "Wait", decided: false },
  { name: "TikTok: Creator 07 vs Creator 12, pain call-out", type: "A/B creative", metric: "Cost per funded", status: "Running", days: "11 of 14", sample: "34 / 60 funded per arm", result: "+8%", range: "−15% to +31%", decision: "Wait", decided: false },
  { name: "Google App: target CPA A$40 vs max conversions", type: "Bid strategy", metric: "Cost per funded", status: "Learning", days: "6 of 21", sample: "58 / 120 funded per arm", result: "Too early", range: "in learning period", decision: "Wait", decided: false },
];

export const NEXT_TESTS: { test: string; hypothesis: string; value: string; time: string; effort: string }[] = [
  { test: "Apple Search Ads +40% budget", hypothesis: "Cost per funded stays under A$35 at higher spend", value: "A$8,400", time: "2 weeks", effort: "Low" },
  { test: "Google Search geo holdout", hypothesis: "Most generic search sign-ups would come anyway via brand search or the app store", value: "A$6,900", time: "4 weeks", effort: "Medium" },
  { test: "Pay-cycle pacing vs even daily spend", hypothesis: "Leaning into Wed–Thu before payday cuts cost per funded 5–8%", value: "A$5,200", time: "2 weeks", effort: "Low" },
  { test: "KYC photo-ID retry prompt", hypothesis: "KYC pass rate rises from 92% to 94%", value: "A$3,100", time: "2 weeks", effort: "Medium" },
  { test: "“Budget like a nurse” re-cut, pain call-out hook", hypothesis: "Snapchat reaches a verdict and lands under A$70 per funded", value: "A$1,400", time: "3 weeks", effort: "Low" },
];

// Cumulative funded per 100k adults, start to week 4 (chart points in the mockup's 640x230 viewBox).
export const GEO_ON = "48,190 168,149.2 288,106.7 408,67.6 528,26.8";
export const GEO_PAUSED = "48,190 168,162.8 288,134.6 408,107.7 528,79.8";
