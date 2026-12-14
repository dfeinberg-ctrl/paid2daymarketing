# Build scope: platform integrations and the persona layer

Dec 14, 2026 · @David Feinberg

Each integration is a modest build, and the borrower persona layer is the most valuable part. Version 1 covers all five platforms (Google, Meta, TikTok, Snapchat and Apple Search Ads) on a shared foundation, plus the persona layer and the weekly AI report: about **60–92 engineer-days, roughly 6–9 weeks for two engineers or 4–6 weeks for three**. Most of the effort goes into sending 'funded' back to the platforms and pulling creative files for the AI. Engineer-day figures are estimates from the research, not vendor quotes.

The full 14-screen product adds about 44–70 days, for **\~125–190 engineer-days** in total (see Full product: the 14-screen build, below).

## Effort by integration

| Integration | What v1 includes | Hardest part (1–5) | v1 engineer-days | Full build |
| --- | --- | --- | --- | --- |
| Foundation | Attribution tool with the Paytime user ID, click IDs, server events, data store, screens | 3 | 12–18 | 12–18 |
| Google Ads | Free BigQuery transfer, assets and search terms, 'funded' sent back | 4 | 11–18 | 13–21 |
| Meta | Reporting, 'funded' sent back, ad copy and images | 4 | 8–11 | 11–17 |
| TikTok | Reporting, video files, 'funded' sent back | 3 | 6–9 | 7–11 |
| Snapchat | Reporting, creative files, 'funded' sent back | 3 | 6–9 | 8–11 |
| Apple Search Ads | Reporting, search terms, attribution join | 2 | 4.5–9 | 4.5–9 |
| Persona layer | Age, region, occupation, industry, tenure, pay cycle | 3 | 8–10 | 18–25 |
| Weekly AI report | Tagging, Monday report, creator briefs | 3 | 5–8 | 5–8 |
| **Total** |  |  | **\~61–92** | **\~79–120** |

'Full build' adds audiences and lookalikes, video tagging on Meta and Google, and the later persona dimensions. The foundation and weekly AI report estimates are mine; the per-platform figures come from the agents' reading of each platform's docs.

## Full product: the 14-screen build

The full mockup adds about **44–70 engineer-days** on top of the platform work, for a total of **about 125–190 engineer-days**. That is roughly 3–5 months with 2 engineers, or 2.5–3.5 months with 3. The main change is a small custom web app: Looker Studio can show the read-only screens but cannot do sliders, approvals or tag corrections.

| Piece | Screen | Difficulty (1–5) | Engineer-days | What drives the effort |
| --- | --- | --- | --- | --- |
| Web app shell (login, roles, hosting, audit log) | All interactive screens, Settings | 3 | 8–12 | Google sign-in, roles (admin, editor, approver, agency read-only), Australian hosting, a log of who viewed or changed what |
| Compliance queue | Compliance queue | 3 | 6–10 | Approval workflow, AI check for banned phrases and missing fee wording, sign-off log; creative cannot go live without approval |
| Creative library | Creative library | 3 | 5–8 | Pulling video, image and headline assets and thumbnails from 5 platforms; storing AI tags and human corrections |
| Budget planner | Budget planner | 4 | 5–8 | Fitting a spend-vs-funded curve per channel; needs 2–3 months of data before the curves can be trusted |
| Alerts and data health | Alerts & data health | 2 | 4–6 | Freshness and spend reconciliation checks, failed send-back monitoring, alerts to Slack or email |
| Experiments | Experiments | 3 | 4–6 | Geo holdout setup (matched regions) and readouts with ranges; running the tests is a marketing task |
| Retention | Retention | 2 | 3–5 | Queries on the loan ledger: repeat rate, lapsed borrowers, lifetime value by channel |
| Borrower journeys | Borrower journeys | 3 | 3–5 | Joining ad, app and loan events into one timeline per masked borrower ID |
| HubSpot lifecycle results | Retention | 2 | 3–5 | Reading campaign audiences and conversions back from HubSpot |
| Fraud signals | Alerts & data health | 3 | 3–5 | Attribution tool fraud data (may be a paid add-on) plus our own duplicate-device and flagged-IP checks |
| **Total, extra pieces** |  |  | **44–70** |  |
| Platform integrations, persona layer, AI report (full build, above) | Money view, Funnel, Payback, Ads, Insights, Personas |  | 79–120 |  |
| **Total, full product** |  |  | **\~125–190** |  |

These extra-piece estimates are judgement, not engineer quotes. Approval waits for Google and Meta API access (days to a few weeks) are on top and should start first.

## Phasing the full product

Build in three phases. Each phase is useful on its own, and the planner waits until there is enough data to fit its curves.

1. **Weeks 0–9: v1 (61–92 days).** All five platforms, the loan ledger link, the five original screens and the Monday AI report. Answers where the real return per funded borrower comes from.
2. **Months 3–4: operations (about 27–43 days).** Web app shell, Compliance queue, Alerts & data health, Fraud signals, Retention, HubSpot results. Until then, compliance sign-off runs in a shared sheet.
3. **Months 4–5: optimisation (about 35–55 days).** Creative library, Experiments, Borrower journeys, Budget planner, plus each platform's 'later' items and the rest of the persona layer. Gate: at least 2–3 months of spend and funded data per channel before the planner's suggestions are used.

## Meta (Facebook and Instagram)

Meta is about 11–17 engineer-days in total, 8–11 for v1, and the hardest part is sending 'funded' back (4/5). It carries the largest share of the media plan, so get the send-back right first.

| Piece | What we get | Effort | Difficulty (1–5) | Watch out for |
| --- | --- | --- | --- | --- |
| Reporting (Fivetran) | Spend, impressions, clicks, conversions; split by age, gender, state, placement and device | 2–3 days | 2 | Breakdowns can't all be combined, so several reports; attribution now 1, 7 or 28-day click and 1-day view ([breakdowns](https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns)) |
| Creative for the AI | Ad copy, headlines, image and video links, including flexible-format assets | 3–5 days | 3 | Video links change and expire: download to our storage each sync. Per-asset reports carry spend and clicks but no cost per funded of their own |
| 'Funded' sent back | Conversions API app event with the fee as value | 4–6 days | 4 | Events over 7 days old reject the batch; one sender only (Singular or our server) to avoid duplicates; neutral event names, because Meta blocks conversions that signal financial status ([CAPI app events](https://developers.facebook.com/documentation/ads-commerce/conversions-api/app-events.md)) |
| Audiences | Hashed customer lists and lookalikes | 2–3 days | 2 | Opting into the financial Special Ad Category (optional in Australia) removes lookalikes, gender and postcode targeting |

Access: standard ads permissions are enough to read our own accounts, but new apps start on a heavily throttled tier; reaching Full access takes 500 API calls in 15 days and usually 1–3 weeks with business verification ([authorisation](https://developers.facebook.com/documentation/ads-commerce/marketing-api/get-started/authorization)).

**v1:** reporting, the 'funded' event, and ad copy and images for the AI. **Later:** video tagging, audiences and lookalikes.

## Google Ads (Search, Performance Max, App campaigns, YouTube)

Google is about 13–21 engineer-days, 11–18 for v1, and its reporting is the cheapest to wire up: Google's own BigQuery transfer for Google Ads is now free (we pay only storage and queries) and includes Performance Max tables ([BigQuery transfer](https://docs.cloud.google.com/bigquery/docs/google-ads-transfer)).

| Piece | What we get | Effort | Difficulty (1–5) | Watch out for |
| --- | --- | --- | --- | --- |
| Reporting (Google's free BigQuery transfer) | Campaign, ad group, keyword, ad and asset performance; search terms; age, gender and location down to postcode | 2–4 days | 2 | Refreshes daily at most; costs come in millionths of a dollar; re-pull 30 days each run as conversions are revised |
| Creative and search terms for the AI | Headline and description text, image links, YouTube video IDs, Performance Max asset labels and search terms ([PMax assets](https://developers.google.com/google-ads/api/performance-max/asset-reporting)) | 4–6 days | 3 | Videos pulled from YouTube by ID; low-volume search terms hidden; Performance Max gives a label per asset, not a clean ranking |
| 'Funded' sent back | Web: Data Manager API with click IDs and the fee as value. App: our backend → Singular → Google | 5–8 days | 4 | New advertisers must use the Data Manager API since June 2026 ([Google](https://developers.google.com/ads/blog/posts/2026/05/changes-to-offline-click-conversion)); save gclid, gbraid and wbraid at sign-up; switch imported app conversions from observation to primary |
| Audiences | Customer Match | 2–3 days | 2 (code), 5 (policy) | Needs 90 days of history and over US$50k spend to target; if Google calls Paid2Day 'negative financial status', no own-data audiences at all. Safe now: existing borrowers as an exclusion list |

Access moved to Google Cloud Console in September 2026; the Explorer or Basic tier (approved in minutes) is enough for an internal tool ([access levels](https://developers.google.com/google-ads/api/docs/api-policy/access-levels)).

**Bidding:** value-based bidding needs volume (Search 15 conversions in 30 days; App 300), so launch on a cost-per-funded target and move to value bidding later ([tROAS](https://support.google.com/google-ads/answer/6268637?hl=en-AU)).

**v1:** BigQuery transfer, asset and search-term tables, click IDs stored at sign-up, 'funded' sent back, borrower exclusion list. **Later:** YouTube video analysis, value bidding, values net of credit losses.

## TikTok

TikTok is about 7–11 engineer-days in total, 6–9 for v1. Its video metrics (2- and 6-second views, watch time, completion) make it the best source for the AI layer's hook analysis.

The build, piece by piece:

| Piece | What we get | Effort | Difficulty (1–5) | Watch out for |
| --- | --- | --- | --- | --- |
| Reporting (Fivetran) | Spend, 2s and 6s views, watch time, completion; age, gender, state and placement via custom reports | 2–3 days | 2 | Audience splits can't be combined with video-watch metrics in one report |
| Video files for the AI | Ad text, video IDs, Spark Ads post IDs, preview links | 2 days | 2 | Preview links expire: download each sync |
| 'Funded' sent back | Singular mapped to TikTok standard events with revenue; Events API for web | 2–4 days | 3 | 7-day click window maximum, so late funding falls outside |
| Audiences | Hashed customer lists; lookalikes need 1,000+ seed | 1–2 days | 2 | – |

**v1:** reporting, video files and 'funded' sent back. **Later:** audiences, plus Fivetran's TikTok Organic connector for the brand account and creator Spark Ads.

## Snapchat

Snapchat is about 8–11 engineer-days in total, 6–9 for v1. Its audience skews young, so set 18+ and watch its borrowers' approval and arrears in the persona layer.

| Piece | What we get | Effort | Difficulty (1–5) | Watch out for |
| --- | --- | --- | --- | --- |
| Reporting (Fivetran) | Impressions, swipe-ups, spend, video completion (25/50/75%), installs; split by age, gender and region. Refreshes every \~15 minutes, final after 48 hours | 2 days | 2 | No Spotlight vs Stories split in reporting |
| Creative files for the AI | Video and image previews | 2–3 days | 3 | Links expire, so copy files to our own storage straight away |
| 'Funded' sent back | Conversions API with value and currency; duplicates removed within 48 hours | 2–4 days | 3 | Singular's built-in Snap forwarding covers web only, so send from our backend |
| Audiences | Hashed customer lists; lookalikes (country required, kept up to 180 days) | 2 days | 2 | Set 18+ ourselves; privacy consent for uploads |

Access is quick: an admin creates an OAuth app in Snap Business Manager, with no review process documented, and the rate limits are ample. **v1:** reporting, creative files and 'funded' sent back. **Later:** audiences. Sources: [Snap measurement API](https://developers.snap.com/api/marketing-api/Ads-API/measurement), [Snap Conversions API](https://developers.snap.com/api/marketing-api/Conversions-API/UsingTheAPI), [Fivetran Snapchat connector](https://fivetran.com/docs/connectors/applications/snapchat-ads).

## Apple Search Ads and the app-store listing

Apple Search Ads is the easiest integration (2/5, about 4.5–9 engineer-days). It brings the highest-intent installs, but Apple can't learn from funded results, so we judge its return in our own data.

**The integration**

| Piece | What we get | Effort | Watch out for |
| --- | --- | --- | --- |
| Reporting | Campaign, ad group, keyword, search term and ad reports | 1–1.5 days via Fivetran, or 3–4 days custom | Apple's old API shuts down 26 January 2027; confirm Fivetran has moved to the new Apple Ads Platform API ([ppc.land](https://ppc.land/apple-ads-platform-api-debuts-as-old-api-faces-2027-shutdown/)) |
| Search terms | Terms that triggered ads | 0.5–1 day | Low-volume terms are hidden or grouped |
| Age, gender, region | Splits at campaign and ad-group level only | 0.5 day (custom) | Fivetran's connector doesn't pull them |
| Attribution join | Singular passes campaign, ad group, keyword and ad for each download | 1.5–2 days | Ad groups targeted by age or gender return no attribution, so don't target that way |
| 'Funded' sent back | Not possible | – | Apple can't optimise to funded; we judge return ourselves |

**v1:** reporting, search terms and the attribution join. **Later:** age, gender and region splits, and ranking custom product page variants.

## Persona layer: what the borrower data can tell us

The persona layer is about 8–10 engineer-days for v1 and the most valuable part of the tool: it shows which kinds of people become good borrowers. Keep it inside Paytime: persona insights decide which jobs, regions and messages we target, but the personal data itself never goes to an ad platform.

| Dimension | Derived from | How | Effort |
| --- | --- | --- | --- |
| Age band (18–24, 25–34 …) | Date of birth | Bucketed | Under a day |
| Region and area advantage | Address → postcode | Postcode to ABS statistical area (SA2/SA4) and its SEIFA socio-economic decile ([ABS correspondences](https://www.abs.gov.au/statistics/standards/australian-statistical-geography-standard-asgs/edition-4-july-2026-june-2031/access-and-downloads/correspondences), [SEIFA](https://www.abs.gov.au/statistics/people/people-and-communities/socio-economic-indexes-areas-seifa-australia/latest-release)) | 1–2 days |
| Occupation | Job title | Mapped to ABS ANZSCO groups (nurse, teacher, police …) by rules, then an AI pass for the rest | 2–3 days |
| Industry | Employer | ABN Lookup gives the legal name but not the industry, so map the top \~200–300 employers by hand and AI-tag the rest | 2–3 days |
| Tenure, pay cycle, employment type | Onboarding answers | Bucketed; pay cycle checked against the bank feed | 1 day |
| Income band | Bank data | Banded net income – see the open-banking limit below | 1 day (later) |

**What the screens add:** funded rate, 6-month fees, arrears and cost per funded borrower by persona, e.g. "aged-care worker, fortnightly pay, Western Sydney". No figure is shown for a group under 30 funded borrowers, and no decision is made under 50.

**How it turns into targeting**

1. Creative briefs per winning persona for Influee.
2. Platform targeting by job-title and industry interests, and budgets weighted towards the regions that return most.
3. Existing borrowers uploaded as an exclusion list, with opt-out handling.
4. Lookalikes of high-value borrowers once the privacy notice, consent and opt-out handling are in place.

**Data-use limits (privacy law on our own customers' data)**

- **Privacy Act:** internal, aggregate analysis to improve acquisition is defensible if the collection notice and privacy policy say so. Uploading customer lists or retargeting is direct marketing and needs proper consent and opt-out ([OAIC analytics guide](https://oaic.gov.au/privacy/guidance-and-advice/guide-to-data-analytics-and-the-australian-privacy-principles/)).
- **Open-banking data (if it comes through the Consumer Data Right):** anything derived from it, such as income band and pay day, stays CDR data. It can only be used for the service the customer asked for, and de-identifying it for analysis needs a separate consent ([OAIC](https://www.oaic.gov.au/consumer-data-right/consumer-data-right-legislation,-regulation-and-definitions/consumer-data-right-data)). Ask the aggregator which route we're on, and add that consent at onboarding before using income band.
- **Credit reports and KYC:** keep bureau data and ID documents out of the persona layer; credit reporting information can't be used for marketing.
- **Credit decisions:** never use age or sex in credit decisions, and keep hardship signals out of targeting.

## Team and build order

Two engineers (one backend and data, one on platform integrations) can ship v1 in about 6–9 weeks, or three in about 4–6, with a marketer owning the AI tags and creator briefs and one named person signing off every ad. Build in this order:

1. **Foundation:** attribution tool with the Paytime user ID, click-ID capture on paid2day.com.au, server events from sign-up to funded, the data store, and the Money and Funnel screens.
2. **Google Ads:** the free BigQuery transfer gives the most data for the least work.
3. **Meta:** reporting, then the 'funded' event, then ad copy and images for the AI.
4. **Apple Search Ads:** cheap and high-intent; build on the new API before 26 January 2027.
5. **TikTok and Snapchat:** reporting, video files and the 'funded' event.
6. **Persona layer**, built alongside steps 2–5: it needs 30–50 funded borrowers per group before it shows anything, so start collecting early.
7. **Weekly AI report**, after about four weeks of funded data.
8. **Later:** audiences and lookalikes, video tagging on Meta and Google, and income band (after the open-banking consent).
