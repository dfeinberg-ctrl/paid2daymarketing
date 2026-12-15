# Build order: prompts to paste into Claude Code

Paste one prompt at a time. Each one asks for a plan first: read it, reply "go" (or correct it), then let it build. Tick the box when the step's tests pass and `docs/CHANGELOG.md` is updated.

Steps 0–3 need **no API access**, so you can start today while the Google, Meta, TikTok, Snapchat and Apple approvals come through. They build the whole data model on fake data, so the real connectors just plug into it later.

## Start today (no accounts needed)

- [x] **0. Set up the repo**
  > Read CLAUDE.md and everything in docs/. Then set up the repo: the folder layout in CLAUDE.md, a Python 3.12 project for connectors (uv), dbt-core with the BigQuery adapter, pre-commit with secret scanning, a .gitignore that covers .env, and docs/CHANGELOG.md. Plan first, then build. Don't connect to anything.

- [x] **1. Fake data that matches the mockup**
  > Create fixtures/ with fake but realistic data for one month that reproduces the mockup's Base case: 7 paid channels with the spend, downloads, sign-ups and funded numbers in docs/mockup/Main.dc.html and Ads.dc.html; the funnel counts in Funnel.dc.html; a loan ledger of 1,875 funded borrowers with repeat advances, fees and arrears; masked borrower IDs; persona fields (age band, SA4 region, ANZSCO occupation group, employer industry, pay cycle); and organic sources from docs/03-seo-organic.md (Search Console queries, GA4 sessions, App Store and Play installs by source). No real people. Plan the tables and columns first.

- [x] **2. The data model (dbt)**
  > Build the dbt models on the fixtures: staging per source, then marts for the Money view, Funnel, Cohort payback, Ads & keywords, Retention, Personas (with the under-30 hiding rule) and the three organic marts in docs/03-seo-organic.md. Value each funded borrower by expected net revenue (CLAUDE.md rule 8). Add dbt tests: totals reconcile to the fixtures, no personal fields in any mart, persona cells under 30 hidden. Plan first.

- [ ] **3. First screens on fake data**
  > Plan how to show the Money view, Funnel and the new SEO & organic screen (docs/03-seo-organic.md) from the marts. Use Looker Studio if it fits; otherwise propose a minimal alternative. I want to see these three working on fake data before we add real connectors.

## Phase 1: real data (as access arrives)

Do these in any order as each approval comes through. Start the slow ones first: Google Ads developer token and Meta app review.

- [ ] **4. Google Cloud for real**
  > Plan the production setup: BigQuery datasets in australia-southeast1, service accounts with least privilege, Secret Manager for keys, partition expiry, a billing alert. Give me the exact clicks or commands I need to run myself; don't run anything that creates cloud resources without my go-ahead.

- [ ] **5. Organic sources (fast, mostly native exports)**
  > Wire up the real organic sources from docs/03-seo-organic.md: walk me through turning on Search Console bulk export and the GA4 BigQuery export, then build the App Store Connect Analytics Reports and Google Play reports connectors. Point the staging models at the real tables and show the reconciliation against the fixtures' shape.

- [ ] **6. Loan ledger and Singular**
  > Plan the read-only link to the loan ledger (a read-only replica or a daily export, never the live lending database) and the Singular installs/events pull. Join installs → borrower ID → advances. Mask borrower IDs at the staging layer.

- [ ] **7. Ad platforms** (one subagent per platform, in parallel)
  > Using docs/02-build-scope.md, build the v1 connectors: Google Ads (BigQuery transfer), Meta, TikTok, Snapchat (Fivetran free tier if it covers the fields, else Python) and Apple Search Ads (Python). One subagent per platform. Each gets a test on fixtures and a dry-run mode.

- [ ] **8. Send "funded" back to the platforms**
  > Plan the server-side send-backs of funded events with expected-net-revenue values: Meta Conversions API (within its 7-day window), Google's conversion upload, TikTok Events API, Snap Conversions API, and Singular postbacks. Follow CLAUDE.md rule 1 exactly. Dry-run mode first; I approve before anything is sent live.

- [ ] **9. Monday AI report and creative tagging** (built on fake data 2026-12-15; real tags once the ad connectors land)
  > Build the weekly job in ai/: tag every live ad and search headline (angle, persona, hook, format, tone) with confidence, and write the Monday report as in docs/mockup/Insights.dc.html, with an organic section. It suggests; it never changes spend or publishes copy.

- [ ] **10. Persona layer**
  > Build the persona layer from docs/02-build-scope.md: ABS SA2/SA4 + SEIFA from postcode, ANZSCO from job title, ANZSIC from employer. Respect the data-use limits in CLAUDE.md rules 2–3.

## Phase 2: operations (months 3–4)
- [ ] **11.** Web app shell: Next.js, Google sign-in, roles (admin, editor, approver, agency read-only), audit log, hosted in Australia.
- [ ] **12.** Compliance queue (docs/mockup/Compliance.dc.html).
- [ ] **13.** Alerts & data health and fraud signals (Health.dc.html).
- [ ] **14.** Retention and HubSpot lifecycle results (Retention.dc.html).

## Phase 3: optimisation (months 4–5)
- [ ] **15.** Creative library with tag corrections (Creatives.dc.html). (Built on fake data 2026-12-15; in-app correction saving waits for step 11.)
- [ ] **16.** Experiments: geo holdouts and A/B readouts (Experiments.dc.html).
- [ ] **17.** Borrower journeys (Journeys.dc.html).
- [ ] **18.** Budget planner, only after 2–3 months of real data per channel (Planner.dc.html).
- [ ] **19.** Settings (Settings.dc.html).

For each Phase 2–3 step, paste: *"Build step N from PROMPTS.md to match the mockup file named there. Plan first."*
