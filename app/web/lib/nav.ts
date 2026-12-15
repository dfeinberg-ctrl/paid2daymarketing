// The 14 mockup screens plus SEO & organic, in the mockup's order. `live` screens read the dbt
// marts; the rest show the mockup's sample figures until their PROMPTS.md step is built.
export type Screen = { href: string; label: string; live: boolean; mockup: string; step?: string };

export const SECTIONS: { title: string; screens: Screen[] }[] = [
  {
    title: "Performance",
    screens: [
      { href: "/money", label: "Money view", live: true, mockup: "Main.dc.html" },
      { href: "/funnel", label: "Funnel", live: true, mockup: "Funnel.dc.html" },
      { href: "/payback", label: "Cohort payback", live: true, mockup: "Payback.dc.html" },
      { href: "/retention", label: "Retention", live: true, mockup: "Retention.dc.html" },
      { href: "/organic", label: "SEO & organic", live: true, mockup: "docs/03-seo-organic.md" },
    ],
  },
  {
    title: "Creative",
    screens: [
      { href: "/ads", label: "Ads & keywords", live: true, mockup: "Ads.dc.html" },
      { href: "/creatives", label: "Creative library", live: false, mockup: "Creatives.dc.html", step: "15" },
      { href: "/insights", label: "Monday AI insights", live: false, mockup: "Insights.dc.html", step: "9" },
    ],
  },
  {
    title: "Audience",
    screens: [
      { href: "/personas", label: "Personas", live: true, mockup: "Personas.dc.html" },
      { href: "/journeys", label: "Borrower journeys", live: false, mockup: "Journeys.dc.html", step: "17" },
    ],
  },
  {
    title: "Plan",
    screens: [
      { href: "/planner", label: "Budget planner", live: false, mockup: "Planner.dc.html", step: "18" },
      { href: "/experiments", label: "Experiments", live: false, mockup: "Experiments.dc.html", step: "16" },
    ],
  },
  {
    title: "Operations",
    screens: [
      { href: "/health", label: "Alerts & data health", live: false, mockup: "Health.dc.html", step: "13" },
      { href: "/compliance", label: "Compliance queue", live: false, mockup: "Compliance.dc.html", step: "12" },
      { href: "/settings", label: "Settings", live: false, mockup: "Settings.dc.html", step: "19" },
    ],
  },
];

export const SCREENS = SECTIONS.flatMap((s) => s.screens);
export const screen = (href: string) => SCREENS.find((s) => s.href === href)!;
