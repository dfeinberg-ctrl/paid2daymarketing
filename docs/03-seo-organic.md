# SEO and organic: how it feeds in

Organic gets the same treatment as paid: every organic source is traced to funded borrowers and fee revenue. That lets us report blended CAC (all spend ÷ all funded) beside paid CAC, and value SEO content by the borrowers it produces.

## Sources

| Source | What it gives | How it lands in BigQuery | Effort (days) | Notes |
|---|---|---|---|---|
| Google Search Console | Queries, landing pages, impressions, clicks, position, by day | Search Console **bulk data export**: a daily export straight into BigQuery, no connector code | 0.5 | Set up by a Search Console property owner. Grant `search-console-data-export@system.gserviceaccount.com` the BigQuery Job User and BigQuery Data Editor roles. Anonymised queries are left out of the export. Set a partition expiry to control storage cost. |
| Google Analytics 4 (website) | Sessions by channel and landing page, clicks on "Download" / store badges, UTM capture | GA4 → BigQuery export (native, daily) | 0.5–1 | Needed to link a Search Console landing page to app-store clicks. Tag store-badge clicks as an event carrying the landing page and a click ID. |
| App Store Connect Analytics Reports API | iOS impressions, product page views and downloads by **source type**: App Store search, App Store browse, web referrer, app referrer, campaign | Python connector; reports arrive as gzipped tab-separated files | 2–3 | An Admin must request each report type once; after that a key with the Sales and Reports or Finance role can download. **App Store search includes Search Ads results**: subtract Apple Search Ads installs to get organic search. |
| Google Play Console reports | Android store listing visitors and installs by traffic source (Play search, explore, third-party referrals) | Daily-updated monthly CSVs in Play's private Cloud Storage bucket (`pubsite_prod_rev_…`) → load job | 1–2 | Needs a service account added in Play Console with global "View app information". |
| Singular | Organic (non-attributed) installs, sign-ups and funded events; web-to-app links | Already in the foundation | 0 | Organic = installs with no paid touch in the window. Android install referrer gives a direct match from the website; iOS website traffic is mostly modelled. |
| SEO cost (manual) | Content, agency and tools spend per month | Google Sheet → BigQuery (or a small table) | 0.5 | So SEO has a cost per funded like any channel. |

**Total: about 5–8 engineer-days**, plus 3–5 days for the screen and models below. All figures are estimates.

## How organic is attributed to funded borrowers
1. **Website SEO → app:** Search Console (query, landing page) → GA4 (landing page session → store-badge click with a click ID) → Singular (install with that click ID / referrer) → loan ledger (funded, fees). Deterministic on Android; on iOS mostly modelled, so report it with a range.
2. **App Store / Google Play organic search and browse:** store reports give installs by source; Singular gives funded per organic install. Funded by store source = organic funded × that source's share of organic installs (a modelled split, labelled as such).
3. **Brand vs non-brand:** split Search Console queries and store search terms into brand ("paid2day", "paid 2 day", "paytime") and non-brand. Brand demand is mostly created by paid and word of mouth; non-brand is what SEO earns.
4. **Halo check:** brand search volume and organic installs are tracked against paid spend, so the Experiments screen's geo holdouts can show how much "organic" paid media is driving.

## What it adds to the product
- **New screen: SEO & organic** (Performance group). Organic funded borrowers and share of total; blended vs paid CAC; non-brand queries and landing pages ranked by funded borrowers (not clicks); App Store / Play organic installs by source; brand search trend against paid spend; SEO cost per funded.
- **Money view:** add an "Organic" row and a blended CAC tile.
- **Monday AI report:** a short organic section: rising and falling queries, pages that convert to funded borrowers, content gaps by persona (for example "pay advance for nurses").
- **Personas:** organic funded borrowers by persona, so content can target the best personas.

## Marts to build
- `mart_organic_daily`: date × source (seo_web, app_store_search, app_store_browse, play_search, play_explore, referral, direct) × installs, sign-ups, funded, fees, modelled flag.
- `mart_seo_pages`: landing page × query group (brand / non-brand / persona) × clicks, store clicks, installs, funded, fees.
- `mart_blended_cac`: date × paid spend, SEO cost, paid funded, organic funded, paid CAC, blended CAC.
