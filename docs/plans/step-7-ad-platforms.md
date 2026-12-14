# Plan: step 7, ad platforms

Dec 14, 2026 · plan only, nothing built yet · waiting for David's go-ahead

## Summary

Four of the five platforms need almost no code. Google Ads lands through Google's own free BigQuery transfer. Meta, TikTok and Snapchat land through Fivetran, into the table names our dbt models already read. Most of the work for these four is changing four small staging models and testing them on the fake data. Apple Search Ads is the one real connector: a small Python job on Apple's new API, because the old API shuts down on 26 January 2027. That is six weeks away. The Python job writes the same three tables the fake data already has, so nothing downstream changes. Every connector is read-only: it can see spend but can't change it (rule 5). The read-only limit comes from the role of the login we connect with, because most of these platforms have no read-only API permission. The step-7 estimate is about **13–19 engineer-days**. It covers reporting only: spend, impressions, clicks, and Apple downloads and search terms. Creative file downloads and sending "funded" back to the platforms come later (see "Not in step 7"). The biggest unknowns are Fivetran's free-tier limits and whether Fivetran can keep the data in Australia. I couldn't check either, because Fivetran's, Google's and Apple's documentation sites were blocked from this session. **Every vendor fact below marked (unverified) is from memory and must be checked before building.**

## Open questions for David

1. **Data in Australia vs Fivetran.** CLAUDE.md says all data stays in Australia. Fivetran moves the data through its own servers. Can the free plan pin that processing to Sydney? If not, is it acceptable for ad-platform reporting? That data holds only aggregate spend and clicks, and no borrower data. If the answer is no, Meta, TikTok and Snapchat become Python connectors (+2–4 days each).
2. **Fivetran free tier.** Someone needs to read the pricing page (checklist in section 7). I can't open it from here.
3. **Spend units for Meta and TikTok.** Dollars or cents? It gets confirmed on the first real sync by checking one day's spend against the Ads Manager screen. The plan adds an automatic check that catches a 100× error either way.
4. **How many Google Ads accounts?** Is it one account, or a manager account over separate Search and App accounts? This decides how the transfer tables are named (section 2).
5. **How far back?** I suggest 13 months, or the whole account history if it's shorter. The Budget planner needs 2–3 months of history, and a year-on-year view needs 12.
6. **Apple Search Ads: Python or Fivetran?** The task says Python, and the connector stub says Python because of the API change. If Fivetran confirms it already uses Apple's new API and the free tier covers it, Fivetran is cheaper (1–1.5 days vs 3.5–5). It still wouldn't pull the age, gender and region splits, and those are only needed later.
7. **Where does the Python job run?** I propose a daily Cloud Run job in Sydney, set up in step 4. Step 4 isn't done yet.
8. **Can we read the live ad accounts?** CLAUDE.md says no live ad accounts without your say-so in chat. The first real sync and each dry run against real accounts need your explicit "yes".
9. **Do creative files belong in step 7 or step 9?** I put them in step 9 (see "Not in step 7").

---

## 1. How the work is split (one subagent per platform without collisions)

Several files are shared by every platform. If five subagents edit them at once, their changes collide. So the work runs in three phases.

**Phase A: the lead does the shared files first (about 1 day, one person, before any subagent starts)**

| Shared file | What the lead changes once |
|---|---|
| `models/staging/_sources.yml` | Google table names with the customer-ID suffix (section 2). Real dataset names stay `google_ads`, `facebook_ads`, `tiktok_ads`, `snapchat_ads`, `apple_search_ads`: name the Fivetran schemas and the transfer dataset exactly that, and no other source changes are needed |
| `fixtures/sources.py` | Make the fake data behave like the real tables (section 8): a second snapshot day on the Google entity tables with `_DATA_DATE` and `_LATEST_DATE`; a second, edited version of one ad in the TikTok, Snapchat and Apple history tables, with `updated_at`. Totals must not change, so `tests/test_fixtures.py` keeps passing |
| `connectors/dry_run.py` (new, about 30 lines) | One dry run for the four managed platforms (section 3) |
| `pyproject.toml`, `uv.lock` | A `connectors` dependency group: `google-cloud-bigquery`, `pyjwt[crypto]` (Apple's signed token). HTTP uses Python's standard library, so no new HTTP library is needed |
| `.env.example` | Add `APPLE_SEARCH_ADS_PRIVATE_KEY_PATH=` (local runs only). The other keys are already listed |
| `tests/dbt/assert_spend_units_sane.sql` (new) | Catches dollars-vs-cents mistakes (section 3) |

**Phase B: one subagent per platform, in parallel.** Each one owns only its own files:
- `connectors/<platform>/**`
- `models/staging/stg_<platform>__*.sql` for its platform
- `tests/test_connector_<platform>.py`

No subagent edits `_sources.yml`, `fixtures/`, `models/intermediate/`, `models/marts/`, `pyproject.toml`, `README.md` or `docs/CHANGELOG.md`. If one needs a change there, it asks the lead in its report. Each subagent hands back its CHANGELOG lines and the README checklist changes as text.

**Phase C: the lead integrates (about 1 day).** Merge the staging changes in build-scope order: Google, then Meta, Apple Search Ads, TikTok and Snapchat. This only matters for reading the history, because the files don't overlap. Then run `dbt build` and the full `pytest` on fixtures. The money view must still match the mockup to the dollar. Write the CHANGELOG entry and the README checklist update, then dry-run each platform against the real tables once David says yes.

`int_ad_performance_daily.sql` and the marts are not expected to change. The staging models keep their output columns, so everything downstream stays the same.

---

## 2. Platform by platform

### Google Ads (Search and App campaigns)

- **Route:** Google's BigQuery Data Transfer Service for Google Ads. It's free, and we pay only for storage and queries. It's Google's own export, so CLAUDE.md prefers it to any connector. No connector code.
- **Landing tables** (dataset `google_ads`) and the columns staging reads:

| Table | Columns staging needs |
|---|---|
| `ads_Campaign_<id>` | `campaign_id`, `campaign_name`, `campaign_advertising_channel_type` |
| `ads_Ad_<id>` | `ad_group_ad_ad_id`, `campaign_id`, `ad_group_ad_ad_type`, `ad_group_ad_ad_responsive_search_ad_headlines`, `ad_group_ad_ad_app_ad_headlines` |
| `ads_AdBasicStats_<id>` | `ad_group_ad_ad_id`, `campaign_id`, `segments_date`, `metrics_cost_micros`, `metrics_impressions`, `metrics_clicks` |
| `ads_Keyword_<id>` | `ad_group_criterion_criterion_id`, `campaign_id`, `ad_group_criterion_keyword_text`, `ad_group_criterion_keyword_match_type` |
| `ads_KeywordBasicStats_<id>` | `ad_group_criterion_criterion_id`, `campaign_id`, `segments_date`, cost, impressions, clicks |
| `ads_SearchQueryStats_<id>` | `segments_date`, `campaign_id`, `search_term_view_search_term`, `segments_keyword_ad_group_criterion`, cost, impressions, clicks |

  `ads_CampaignBasicStats` is in the fixtures (a test uses it) but not in `_sources.yml`. It can stay that way.
- **Differences from the fixtures:**
  1. Real table names end in `_<customer_id>`. This was already flagged in CHANGELOG step 2. With a manager account, I believe there is one suffix (the manager's ID) and a `customer_id` column for each child account (unverified). That's open question 4.
  2. The "entity" tables (Campaign, Ad, Keyword) are daily snapshots, with `_DATA_DATE` and `_LATEST_DATE` columns (unverified, but this is the transfer's documented pattern as I remember it). Joining spend to them without a filter would count spend once per snapshot day. Staging for those three tables must keep only `_DATA_DATE = _LATEST_DATE`.
  3. In BigQuery, headlines are probably a repeated field (a list), not the JSON-like text the fixture uses (unverified). An empty list isn't "null", so the current `coalesce(rsa_headlines, app_headlines)` would pick the empty Search list for App ads. Choose the column by `ad_type` instead, then turn the list into text.
  4. Confirm the exact name `segments_keyword_ad_group_criterion` on the first transfer.
- **Google Search isn't in the Ads table on purpose.** Search is reported by keyword, which is how `int_ad_performance_daily` works, so step 7 doesn't change this. Search ad text (headlines and descriptions) is needed for creative tagging in step 9. It's already in `ads_Ad`.
- **Auth and secrets:** the transfer is authorised once by a Google login in the Cloud console. Nothing goes in Secret Manager. As far as I know, the transfer **does not need the Google Ads developer token** (unverified). If so, the token only matters for step 8 (conversion upload). That would take the slowest approval off step 7's critical path.
- **Read-only:** Google's API permission (the `adwords` scope) is all-or-nothing. Read-only comes from the account: the login that authorises the transfer gets **"Read only" access** in Google Ads. On the BigQuery side, the transfer may write only to the `google_ads` dataset.
- **Connector code:** none. `connectors/google_ads/__init__.py` stays a docstring, updated with the transfer settings: dataset, customer ID, schedule, refresh window. The transfer setup itself is clicks in the console, which David or the engineer does, as in step 4. Nothing is created without a go-ahead.
- **Dry run:** `uv run python -m connectors.dry_run google_ads` (section 3).
- **Test on fixtures:**
  - `dbt build` with the second snapshot day added: spend per channel is unchanged, and the money-view mockup test still passes.
  - A test that App ads get App headlines.
- **Refresh and backfill:** daily, with a 30-day refresh window, as the build scope says. We use cost, impressions and clicks only, so 7 days would do, but 30 costs nothing extra. Backfill: open question 5, requested in the console as a date range. I don't know Google's limit on backfill length (unverified).
- **Effort:** 2–4 days.
- **Blocked by:** the Google Cloud project in Sydney (step 4), and a Google login with read-only access to the Ads account. I need to confirm the transfer can write to `australia-southeast1` (unverified, but I expect yes). The developer token is probably needed only for step 8.

### Meta (Facebook and Instagram)

- **Route:** Fivetran's Facebook Ads connector, if the free tier covers it (section 7). Meta's reports are wide, with breakdowns that can't all be combined, so a managed connector saves the most work here.
- **Landing tables** (schema `facebook_ads`):
  - `basic_ad`: `ad_id`, `date`, `ad_name`, `spend`, `impressions`, `inline_link_clicks`.
  - `ad_history` and `creative_history`: landed for step 9 (ad copy). Staging doesn't read them yet.
  - Breakdown reports (age, gender, state, placement, device) are extra Fivetran custom reports. I'd leave them off at first, because they add the most rows (section 7), and add them when a screen uses them.
- **Differences from the fixtures:**
  1. The spend unit is unconfirmed (dollars assumed). See open question 3.
  2. `basic_ad` has no currency column, so check that the ad account's currency is AUD.
  3. Check that the account's time zone is Australia/Sydney, so days line up with Singular. This applies to all platforms.
- **Auth and secrets:** the Meta login happens inside Fivetran, and Fivetran holds the token. Nothing of ours goes in Secret Manager. As far as I know, Fivetran uses its own approved Meta app (unverified). If so, **Meta's business verification and app review are not needed for step 7**, only for step 8 (Conversions API).
- **Read-only:** Fivetran should ask for `ads_read` only. Check the consent screen: it must not include `ads_management`. Connect with a person whose ad-account role is view-only ("Analyst" or "View performance"; the role name is unverified).
- **Connector code:** none if Fivetran works. Update the docstring in `connectors/meta/__init__.py`. Update `stg_meta__ad_stats.sql` only if spend turns out to be in cents.
- **Dry run:** `connectors.dry_run facebook_ads`.
- **Test on fixtures:** the existing tests, plus the spend-units check.
- **Refresh and backfill:** daily. We take spend, impressions and clicks from Meta, but conversions from Singular. So a short re-sync window of about 3–7 days covers late spend corrections, and we don't need Meta's 28-day attribution window. A shorter window means fewer Fivetran rows. Backfill per open question 5. Meta keeps about 37 months of insights (unverified).
- **Effort:** 2–3 days.
- **Blocked by:** a Fivetran account, and a Meta login with view-only access to the ad account. The Meta app review is a blocker only if Fivetran is ruled out.

### TikTok

- **Route:** Fivetran's TikTok Ads connector, for the same reasons as Meta.
- **Landing tables** (schema `tiktok_ads`):
  - `ad_report_daily`: `ad_id`, `stat_time_day`, `spend`, `impressions`, `clicks`.
  - `ad_history`: `ad_id`, `updated_at`, `ad_name`, `ad_text`.
  - The video metrics (2s and 6s views, watch time, completion) are the AI layer's hook data for step 9. Turn on those columns in Fivetran now if they're free, so history builds up.
- **Differences from the fixtures:**
  1. The spend unit is unconfirmed.
  2. **`ad_history` keeps every version of an ad.** Staging joins it on `ad_id` alone, so editing an ad's name or text would count its spend twice. The fixture has only one version, so this doesn't show yet. Fix: join only the latest version (highest `updated_at`). The lead adds a second version to the fixtures in phase A, so the test catches it.
- **Auth and secrets:** TikTok login inside Fivetran. Nothing in Secret Manager. Our own TikTok developer app isn't needed for step 7 if Fivetran uses its own app (unverified).
- **Read-only:** connect with a Business Center member whose role on the advertiser account is read-only ("Analyst"; the role name is unverified). Check that the scopes on the consent screen are reporting and read-only.
- **Connector code:** `stg_tiktok__ad_stats.sql` gets the latest-version join. The docstring is updated.
- **Dry run:** `connectors.dry_run tiktok_ads`.
- **Test on fixtures:** `dbt build` with the edited-ad version, where spend must not double. Plus the spend-units check.
- **Refresh and backfill:** daily, with a few days' re-sync. I don't know the API's per-request date limits (unverified), and Fivetran handles them anyway.
- **Effort:** 2–3 days.
- **Blocked by:** Fivetran, and a read-only TikTok login.

### Snapchat

- **Route:** Fivetran's Snapchat Ads connector.
- **Landing tables** (schema `snapchat_ads`):
  - `ad_daily_report`: `ad_id`, `date`, `spend` (micro-dollars, per Fivetran's docs as read in step 1), `impressions`, `swipes`.
  - `ad_history`: `id`, `name`.
  - `creative_history`: for step 9.
- **Differences from the fixtures:**
  1. `ad_history` is a history table with several versions per ad, the same problem as TikTok. The fixture has no `updated_at` column at all. Staging joins the latest version.
  2. Snap's figures are final only after 48 hours, so re-sync at least the last 3 days.
- **Auth and secrets:** Snap login inside Fivetran. Nothing in Secret Manager.
- **Read-only:** I believe Snap has a single API permission (`snapchat-marketing-api`) covering read and write (unverified). So read-only comes from the member role: connect with a **Reports**-only member of the ad account (role name unverified).
- **Connector code:** `stg_snapchat__ad_stats.sql` gets the latest-version join. The docstring is updated.
- **Dry run:** `connectors.dry_run snapchat_ads`.
- **Test on fixtures:** as for TikTok.
- **Refresh and backfill:** daily, with a 3-day re-sync. Snap's rate limits are described as ample in the build scope.
- **Effort:** about 2 days.
- **Blocked by:** Fivetran, and a Reports-role Snap login.

### Apple Search Ads

- **Route:** a Python connector on Apple's **new Apple Ads Platform API**. The old API shuts down on 26 January 2027, and I couldn't confirm that Fivetran has moved (open question 6). The job writes the **same three tables and columns as the fixtures**, which are Fivetran-shaped. So the staging models and marts don't change, and we could switch to Fivetran later without touching dbt.
- **Landing tables** (dataset `apple_search_ads`, written by us):
  - `keyword_report`: `id`, `date`, `local_spend_amount`, `local_spend_currency`, `impressions`, `taps`, `tap_installs`, `new_downloads`, `redownloads`.
  - `keyword_history`: `id`, `text`, `match_type`, `ad_group_id`, `campaign_id`. We write one current row per keyword (replaced each run), so the history-table double counting can't happen.
  - `search_term_report`: the fixture's 15 columns.
- **Differences from the fixtures:** none by design, because we write the shape. Apple returns nested results, so `local_spend_amount` comes from a spend amount-and-currency pair. Field names in the new API are unverified and get checked at build time.
- **Known limits (no change in step 7):**
  - Search terms have no funded count, because Singular carries the keyword but not the search term. Funded by keyword works through the Singular join from step 6.
  - Ad groups targeted by age or gender return no attribution. Tell the marketing team not to target that way.
- **Auth and secrets:** Apple uses OAuth with a token signed by our private key (unverified for the new API, but the old one worked this way). In **Secret Manager**:
  - `apple-search-ads-private-key` (the key file)
  - `apple-search-ads-client-id`
  - `apple-search-ads-team-id`
  - `apple-search-ads-key-id`

  The org ID isn't secret and goes in an environment variable. Locally, everything goes in `.env` (names already in `.env.example`), with the key as a file path. The key is never printed or logged (rule 7).
- **Read-only:** the API user is created in Apple Search Ads with a **read-only API role** (called "API Account Read Only" or similar; unverified). Apple enforces it. In code, the client calls only an allowlist of report and list endpoints, and a test checks that.
- **Connector code** (`connectors/apple_search_ads/`):

| File | What it does |
|---|---|
| `__init__.py` | Existing docstring |
| `__main__.py` | `python -m connectors.apple_search_ads --start YYYY-MM-DD --end YYYY-MM-DD [--load]`. **Without `--load` it's a dry run:** it pulls from Apple, shapes the rows, prints row counts and spend per day, and writes nothing to BigQuery. `--load` replaces exactly those dates in BigQuery, so re-running is safe |
| `client.py` | Signed token, the report calls, paging, waiting and retrying when Apple says "too many requests", and the endpoint allowlist |
| `transform.py` | Apple's results → the three tables' rows |
| `load.py` | Replaces the date range in BigQuery (`google-cloud-bigquery`) |

- **Test on fixtures** (`tests/test_connector_apple_search_ads.py`, with no network and no BigQuery):
  - Build Apple-shaped results from the fixture CSVs, run `transform`, and get the fixture rows back exactly, so the totals match.
  - A dry run never calls the loader (it's mocked).
  - The client refuses any endpoint not on the allowlist.
  - The token and key never appear in log output.
- **Rate limits and backfill:** I don't know the new API's limits or its maximum date range per request (unverified). The client pulls in chunks and backs off. The backfill uses the same command with an older `--start`. Apple keeps a limited history, which may be shorter than 13 months (unverified).
- **Runs:** daily, re-pulling the last 7 days. Hosting is open question 7. The service account gets write access to the `apple_search_ads` dataset only, and access to those four secrets only.
- **Effort:** 3.5–5 days (custom reporting 3–4 plus search terms 0.5–1, per the build scope).
- **Blocked by:** an Apple Search Ads API user with a read-only role (about an hour, per the README), and the step-4 Cloud project for `--load`. The dry run works as soon as the API user exists, once David says yes to touching the live account.

### If Fivetran is ruled out for Meta, TikTok or Snapchat

The fallback has the same structure as Apple: `__main__.py` (dry run by default, `--load`), `client.py`, `transform.py`, `load.py`. It writes the **same Fivetran-shaped tables** as the fixtures, so staging and the marts don't change. This adds about 2–4 days per platform. It also brings back the access waits: Meta's business verification and app review (with Meta's throttled starting tier), and the TikTok and Snap developer apps. The read-only setup is the same:
- Meta: a system-user token with `ads_read` only. This is a separate token from the step-8 Conversions API token.
- TikTok: an Analyst-role member, with reporting scopes only.
- Snap: a Reports-role member.

New secrets would be `meta-reporting-token`, `tiktok-reporting-token` and `snap-client-id`, `snap-client-secret`, `snap-refresh-token`.

---

## 3. Dry run and checks shared by all platforms

- **`connectors/dry_run.py <source>`** (lead, phase A). It compiles that source's staging models for the BigQuery target and sends each query to BigQuery as a *dry run*. BigQuery checks that every table and column exists and estimates the bytes, but runs nothing, costs nothing and writes nothing. It never calls an ad platform. It's used after the first transfer or Fivetran sync, before the first real `dbt build`. It needs step 4's Cloud project, and David's yes before it first runs (CLAUDE.md: no `bq` or `gcloud` without a go-ahead).
- **`tests/dbt/assert_spend_units_sane.sql`.** It fails if any ad or keyword has a day with spend above a ceiling (say A$5,000, a dbt var), or if a channel's monthly spend is more than 10× off its fixture or planned level. This catches a dollars-vs-cents or micros mistake on the first real sync. A person still checks one day against each platform's own screen.

## 4. Read-only, and the hand-off to step 8 (rule 5)

- Nothing in step 7 can change spend, bids, budgets or ads. It's enforced in three places:
  1. Read-only roles on the platform side: Google "Read only", Meta view-only, TikTok Analyst, Snap Reports, and an Apple read-only API role.
  2. Read-only permissions where they exist (Meta `ads_read`).
  3. In our code, the Apple client's endpoint allowlist.
- Step 8 (sending "funded" back, rules 1 and 8) gets **its own credentials** with write permission for conversions only: the Meta Conversions API token, Google conversion upload, TikTok Events API, Snap Conversions API and Singular. Step 7's reporting logins are never reused for that, so a leaked reporting login can't send or change anything. Step 7 hands step 8 only the platform IDs (ad, campaign, keyword) in staging. No send-back code goes in step 7.

## 5. Not in step 7

- **Creative files** (Meta images, TikTok and Snap videos, preview links that expire). These are only used by the step-9 tagging job, so I'd build the downloader there. Step 7 still lands the ad text and creative tables that Fivetran and the Google transfer give for free (open question 9).
- Breakdown reports (age, gender, region), audiences, Performance Max asset labels, and Apple's age, gender and region splits. All of these are "later" in the build scope.

## 6. Effort (step 7 only)

| Piece | Days |
|---|---|
| Phase A: shared files (lead) | 1 |
| Google Ads | 2–4 |
| Meta (Fivetran) | 2–3 |
| TikTok (Fivetran) | 2–3 |
| Snapchat (Fivetran) | 2 |
| Apple Search Ads (Python) | 3.5–5 |
| Phase C: integration, first real dry runs, CHANGELOG, README | 1 |
| **Total** | **about 13.5–19** |

Add 2–4 days per platform if Fivetran is ruled out. The build scope's larger per-platform figures also include send-back and creative work (steps 8 and 9).

## 7. Does Fivetran's free tier cover Meta, TikTok and Snapchat?

**Unverified: I couldn't open Fivetran's site from here.** What matters is **rows, not dollars**. Fivetran charges by "monthly active rows" (MAR), the number of distinct rows added or changed in a month, so A$106k of spend doesn't matter in itself.

**Rough row count** (my estimate; it assumes about 60 active Meta ads and about 20 each on TikTok and Snapchat):
- **Daily ad reports:** ads × 30 days, so about 1,800 rows for Meta and 600 each for TikTok and Snapchat.
- **History tables:** a few hundred rows.
- **Breakdown reports:** these are the big multiplier. Age × gender alone is about 15× the daily report, and region and placement multiply again. With breakdowns, Meta could reach tens of thousands of rows a month.

So basic reports alone should be far under any plausible free limit, and the free tier stands or falls on breakdowns. That's why I'd start with breakdowns off.

**What to check on Fivetran's pricing page and connector docs:**
1. The free plan's monthly-row limit. What happens past it: a pause, or automatic billing?
2. Whether the free plan limits the number of connections, or excludes any of Facebook Ads, TikTok Ads, Snapchat Ads and Apple Search Ads.
3. Whether the first historical sync (the backfill) counts towards the monthly rows.
4. Whether re-syncing the same rows for late corrections counts once per month or every time.
5. Whether rows are counted per connection, and whether paid plans have a minimum charge per connection (in case we outgrow free).
6. **Where data is processed.** Can the free plan pin processing to Australia (Sydney)? See open question 1.
7. The fastest sync on the free plan. Daily is enough for us.
8. That the BigQuery destination works with a dataset in `australia-southeast1`.
9. That the connectors use the current APIs. For Apple, confirm the new Apple Ads Platform API before 26 January 2027.
10. The units: Meta and TikTok `spend` in dollars or cents, and Snapchat in micros.

## 8. README checklist changes (made by the lead in phase C)

If the "unverified" points about Fivetran's own apps and the transfer hold:

| Item | Change |
|---|---|
| Google Ads API developer token | Needed for **step 8**, not step 7 |
| Meta business verification and app | Needed for **step 8** (Conversions API), not step 7 |
| TikTok and Snapchat developer apps | Needed for **step 8** |
| **New: Fivetran account** (free plan) | You · 10 min · step 7 |
| **New: a read-only login on each ad account** (Google "Read only", Meta view-only, TikTok Analyst, Snap Reports) | You · 30 min · step 7 |
| Apple Search Ads API user | Unchanged, but with the **read-only** API role |

## 9. Files step 7 will touch

- **New:**
  - `connectors/dry_run.py`
  - `connectors/apple_search_ads/{__main__,client,transform,load}.py`
  - `tests/test_connector_apple_search_ads.py`
  - `tests/dbt/assert_spend_units_sane.sql`
- **Changed:**
  - `models/staging/_sources.yml`
  - `models/staging/stg_google_ads__{ads,campaigns,keywords}.sql`
  - `models/staging/stg_tiktok__ad_stats.sql`
  - `models/staging/stg_snapchat__ad_stats.sql`
  - `models/staging/stg_meta__ad_stats.sql` (only if spend is in cents)
  - `fixtures/sources.py`
  - the docstrings in `connectors/{google_ads,meta,tiktok,snapchat}/__init__.py`
  - `pyproject.toml`, `uv.lock`, `.env.example`, `README.md`, `docs/CHANGELOG.md`
- **Not touched:** intermediate models, marts, and anything for step 8.
