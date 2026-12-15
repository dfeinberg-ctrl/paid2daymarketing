# Review of steps 1–3 (fixtures, dbt models, first screens)

Independent review at commit cb03c4f, 14 Dec 2026. Read-only: no existing file was changed.
Everything was checked on the local DuckDB build (`dbt build`: 53 pass; `pytest`: 41 pass).

## Verdict

**Fine for the fake-data demo. Not ready for real data.**

The fake data is too tidy to show four real defects:
- Ad spend will be counted two or more times once real ad-platform tables arrive.
- A borrower on two phones will be counted twice.
- The "90-day return" is really a return over 28 days or less.
- One model will not run on BigQuery at all.

The tests all pass, but several of them can't catch these problems.

The privacy rules mostly hold. No mart has a borrower ID or a personal field, and no credit or bank (CDR) data is used. The persona screen has two gaps (finding S2).

**Count: 4 must-fix before real data, 7 should-fix, 6 notes.**

---

## Must-fix before real data

**Status (15 Dec): M1–M4 fixed. See the 15 Dec entry in `docs/CHANGELOG.md`. Not yet compiled on BigQuery.**

### M1. Ad spend multiplies when an ad, keyword or campaign changes
- **Where:** `models/staging/stg_tiktok__ad_stats.sql:11`, `stg_snapchat__ad_stats.sql:9`, `stg_apple_search_ads__keyword_stats.sql:11`, `models/intermediate/int_ad_performance_daily.sql:12-13, 25-26`, `models/marts/mart_search_terms.sql:7`.
- **What's wrong:** Daily spend is joined to "history" tables (Fivetran `ad_history`, `keyword_history`) and to the Google Ads transfer tables `ads_Campaign`, `ads_Ad` and `ads_Keyword`. In real life these hold one row per *version* of an ad. Google's tables hold one row per day, every day. The join repeats each day's spend once for every version.
- **Evidence:** The fixtures have exactly one version per ad, so nothing shows. As a test, I added one edited version of one TikTok ad in memory. TikTok spend went from A$8,484 to A$12,684, up 49%. The reconcile test can't catch this, because it compares the marts against the same staging views that fan out.
- **Fix:** In staging, keep only the latest version of each history row: `_DATA_DATE = _LATEST_DATE` for Google, and the latest `updated_at`/`modification_time` per ID for Fivetran. Then add a uniqueness test on the ID.

### M2. A borrower with two devices is counted twice
- **Where:** `models/intermediate/int_advance_value.sql:26`, `int_borrowers.sql:38`, `models/marts/mart_ads.sql:20`, `mart_keywords.sql:18`.
- **What's wrong:** `int_attribution` has one row per device. The ledger joins to it on borrower ID. If someone reinstalls or changes phone, Singular gives them a second device row with the same borrower ID. Their advances, fees and "funded" then appear twice, possibly under two channels.
- **Evidence:** In the fixtures, 0 of 7,860 Singular borrowers have more than one device, so this path is never tested. With real data, the "funded" reconcile check would fail the build, or worse, show inflated fees by ad and keyword (those aren't reconciled to the ledger).
- **Fix:** Build a one-row-per-borrower attribution, using the first device to reach `first_advance_funded`. Join the ledger to that. Test that `borrower_id` is unique there.

### M3. The "90-day return" is not a 90-day figure
- **Where:** `models/intermediate/int_borrowers.sql:8-9` feeds `mart_money_view.sql:30`, `mart_ads.sql:40` (`net_return_90d_per_aud`) and `mart_personas.sql:27-28`. Shown on the Money view through the field in `docs/looker-studio.md`.
- **What's wrong:** "Fees/net value within 90 days" is summed for every borrower, including ones funded yesterday. Nothing waits until the borrower is 90 days old. (`mart_cohort_payback` does wait. These marts don't.) So any recent period shows too little return, and the figure creeps up for three months after the fact.
- **Evidence:** The ledger covers 2–30 Nov. The latest advance is 28 days after funding. `fees_90d` equals total `fees` (A$59,784.50 both) and `net_value_90d` equals `net_value`. The A$0.23 return per A$1 is a return over 28 days at most. The changelog blames the gap to the mockup's A$0.88 on the placeholder rates. That is only part of it.
- **Fix:** Only count 90-day value for borrowers funded 90+ days before the latest ledger date, and show "not yet" otherwise. Or rename the field to "return to date" until then.

### M4. BigQuery: things that will break at step 4
- `models/intermediate/int_month_days.sql:4`: plain `union`. BigQuery requires `UNION DISTINCT` or `UNION ALL`, so this is a syntax error. Every money mart depends on this model (affiliate spend and SEO cost are spread by it), so nothing builds. **Fix:** `union distinct`.
- `models/intermediate/int_month_days.sql:10, 14-15`: `dbt.generate_series` works on DuckDB only because dbt-duckdb overrides it. On BigQuery, dbt's default version builds numbers with `power()`, which returns FLOAT64. `interval <float> day` is then very likely rejected. I couldn't confirm this without connecting. **Fix:** cast `generated_number` to `int64`, or use `generate_date_array` in a `bigquery__` branch.
- `tests/dbt/assert_money_view_matches_mockup.sql:4`: `from (values ...)` is DuckDB/Postgres syntax. BigQuery has no VALUES table. The changelog already flags this. **Fix:** a seed CSV, or `select ... union all` rows, or drop the test with the fixtures.
- Everything else uses dbt's cross-database macros and looked portable: `datediff`, `dateadd`, `date_trunc`, `split_part`, `type_*`, `group by 1`, window over aggregate, and `True` literals.

---

## Should-fix

**Status (15 Dec): S1–S7 fixed. See `docs/CHANGELOG.md`. Open: credit loss by arrears and the ledger's time zone (decisions for David), and a second fixture month to exercise per-month shares.**

### S1. Days are cut at midnight UTC, not Sydney
- **Where:** `models/staging/stg_singular__events.sql:5`, `stg_loan_ledger__borrowers.sql:6`.
- **What's wrong:** Singular timestamps are UTC (`event_utc_timestamp`). The date is taken straight from UTC. Ad spend is reported in the account's Australian day. Anything from midnight to 11am Sydney time is put on the previous day. So daily cost per funded pairs one day's spend with partly the previous day's results.
- **Evidence:** 45.9% of Singular events have a UTC hour of 13 or later, which is the next day in Sydney (AEDT). The two sources agree in the fixture only because both are generated the same way.
- **Fix:** `date(event_at, 'Australia/Sydney')` (BigQuery) when deriving `date_day`. Do the same for `funded_at` once its time zone is confirmed.

### S2. Persona screen: two ways round the 30-borrower rule (rule 2)
- **Where:** `models/marts/mart_personas.sql:25, 45-48`.
- **What's wrong:**
  - `organic_funded` is a count *inside* a shown group, with no threshold of its own. "55+" shows 29 organic borrowers.
  - `share_of_funded` lets anyone work out the total (`funded / share_of_funded`). When one group in a dimension is hidden, its size is the total minus the visible groups.
  - Arrears and hardship rates on small numbers can point to individuals. For example, Gold Coast shows a hardship rate that works out to 1 borrower.
- **Evidence:** Query on `mart_personas`: minimum `organic_funded` = 29 (age_band 55+). Hardship counts of 0–2 appear in several SA4 rows.
- **Fix:**
  - Blank any sub-count under 30.
  - Compute shares after suppression, or drop the share column.
  - Suppress hardship and arrears rates when the count behind them is under about 5.

### S3. Unknown ad partners disappear silently
- **Where:** `models/staging/stg_singular__events.sql:19` maps any unlisted partner to `'other'`. `mart_money_view.sql:48` and `mart_funnel.sql:41` inner-join to `seeds/channels.csv`, which has no `other` row.
- **What's wrong:** Installs and sign-ups from a new partner (a new network, a referral tool) drop out of the money view and the funnel with no warning. Only "funded" is reconciled, so the drop would show there and nowhere else.
- **Fix:** Add an `other` row to the seed, and add an `accepted_values` test on `channel` in staging.

### S4. The organic split will drift with more than one month, and leans on fixture shapes
- **Where:** `models/marts/mart_organic_daily.sql:87-90` (shares over the whole table), `:27-34` (one GA4 SEO share for all time), `:23, 44` (paid web installs from *both* platforms are subtracted from the *iOS* web bucket).
- **What's wrong:**
  - The comment says organic results are split by "each source's share of the month's installs". The SQL actually uses all-time shares, so March's funded would be split by the mix from November onwards.
  - Android paid installs are taken off the iOS figure. The total only comes out right because the Play figure is added back untouched.
  - In the fixture, Meta, TikTok and Snapchat Android installs go to an "Other" Play source. If real Play data files them under "Third-party referrals", organic web goes up and "direct" goes negative.
- **Evidence:** The fixture recovers the true split exactly (600/900/350/700/250/150/150) because it has one month and was built to match.
- **Fix:** Partition shares by month. Subtract paid web installs per platform. Add a test that no source has negative installs.

### S5. "Fee revenue" means fees to date from borrowers funded in the period
- **Where:** `models/marts/mart_money_view.sql:30` (`fees`, `net_value` are lifetime totals per borrower, put on their funded day).
- **What's wrong:** With real data, November's "Fee revenue" keeps growing every month as November's borrowers take more advances. It is not fee income earned in November, and it won't match finance.
- **Fix:** Rename it ("fees to date from borrowers funded in period"), or show fixed windows (30/90 days, mature only) as in M3.

### S6. Funding cost ignores late repayment
- **Where:** `models/intermediate/int_advance_value.sql:15, 20`.
- **What's wrong:** Funding cost runs from disbursement to the *due* date. Advances in arrears are funded for longer, but `repaid_on` and `days_in_arrears` are ignored. Expected credit loss is a flat 2% for every advance, whatever its arrears. Both are placeholders, but the structure undercounts cost for late payers. Those are concentrated in some channels and personas.
- **Fix:** Use days outstanding (repaid date, or today if open). Have David confirm whether credit loss should vary with arrears.

### S7. Tests that pass without testing what they say
- `tests/dbt/assert_persona_small_groups_hidden.sql`:
  - The fake data has **no** small groups. The smallest is 149 borrowers, so the hiding path is never run.
  - The test also checks the mart against its own `funded` column, so a wrong count (e.g. advances instead of borrowers) would still pass.
  - Fix: add fixture groups under 30 and between 30 and 49, and recount from `int_borrowers`.
- `tests/dbt/assert_marts_reconcile_to_staging.sql`:
  - It reconciles to staging, so a fan-out inside staging (M1) can't show.
  - `paid spend` (lines 6-8) copies the model's own `APP_AD` filter.
  - `organic funded` (28-30), `ads spend` (49-51) and `keyword spend` (53-55) compare one model with another built from the same inputs.
  - Fix: reconcile to raw source totals where possible.
- `tests/dbt/assert_mart_grains_unique.sql`: covers 3 of 11 marts. `mart_keywords`, `mart_search_terms`, `mart_seo_pages`, `mart_cohort_payback`, `mart_retention` and `mart_personas` have no grain test. They are unique today; I checked by query.
- `tests/dbt/assert_borrower_ids_masked.sql:3, 7`: checks only "starts with P2D- and is 9 characters long", so `P2D-ABCDE` passes. Fix: a digits pattern (`regexp_contains` on BigQuery).
- `tests/dbt/assert_no_personal_fields_in_marts.sql`: checks column *names* only. A personal field under another name (e.g. `customer_ref`) would pass.
- In general, the fixtures have no multi-device borrowers, no edited ads, no unknown partners, no second month and no small persona groups. Every guard for those cases passes because nothing in the data triggers it. Add one of each to `fixtures/generate.py`.

---

## Notes

- **N1. Payback: gross fees or net value? Needs David's call.** The Looker field (`docs/looker-studio.md`) is cost per funded ÷ A$11.67 *fees* = 4.8 months, which matches CLAUDE.md "Key definitions". Rule 8 says ROI uses net value, and the step 2 changelog says "payback uses net value". On net value (about 51% of fees at the placeholder rates) payback would be about 9.6 months. The A$11.67 is also an assumption, not measured.
- **N2. Rule 6 flag isn't used yet.** `int_borrowers.sql:35` computes `is_excluded_from_marketing` (hardship, or ever 3+ consecutive advances: 109 advances qualify). No mart exposes it. That's fine for now, but the HubSpot and send-back steps must filter on it. Persona figures also include excluded borrowers in groups marked `can_recommend`. Decide whether recommendations should leave them out.
- **N3. `mart_ads.sql:11-13` matches conversions by `ad_id` only, not channel + ad_id.** A clash of IDs between two platforms would merge two ads. It's unlikely, but the fix is one column.
- **N4. Blended CAC (`mart_blended_cac.sql`) leaves out "unattributed" borrowers** (ledger borrowers Singular can't match). There are none in the fixtures. With real data, blended CAC will look higher than it is unless that group is reported.
- **N5. Other BigQuery items (not blockers):**
  - `app/looker/export.py` reads DuckDB only. It is replaced by direct BigQuery sources in step 4, as planned.
  - App Store and Play columns with spaces (`stg_app_store__downloads.sql:2-6`, `stg_google_play__traffic_source.sql:2-5`) depend on how the CSVs are loaded into BigQuery.
  - The Google Ads tables need their `_<customer_id>` suffix (already noted in `_sources.yml:9`).
- **N6. Rules 3 and 4 hold.**
  - `stg_loan_ledger__borrowers` selects only persona fields: age band, SA4, occupation group, industry, pay cycle and hardship flag. There are no credit-bureau or bank fields anywhere in `models/`.
  - No mart has a borrower, device or user ID. The personal-field test passes, and I checked the column lists.
  - "Bank connected" is only a funnel step date, not bank data.
