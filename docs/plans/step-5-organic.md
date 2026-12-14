# Plan: step 5, organic sources

Status: plan only, waiting for David's approval. Nothing here has been built or connected.
Written 2026-12-14.

## Summary

Step 5 brings in real organic data from four places. Two of them need no code at all. Search Console and GA4 both have a free export straight into BigQuery. David turns each one on with a few clicks, and the sooner the better, because **neither export fills in past days**: data starts the day it is switched on. Google Play also seems to have a native route (Google's BigQuery Data Transfer Service has a Google Play connector), so a Python connector is only the fallback there. App Store Connect has no native export, so it gets the one real Python connector in this step. On the dbt side, GA4 staging is rewritten for the real nested event tables, Search Console staging is pointed at the real tables (plus a new model for the site-level table), and the App Store and Play staging models get their real column names. The marts do not change: every staging model keeps the same output columns it has today. Every test runs on fixtures. Each connector gets a dry-run mode that reads fixture files and writes nothing.

**A note on sources.** The public Google help and developer pages (support.google.com, developers.google.com, docs.cloud.google.com) were blocked from this session. Every statement about them below that the repo does not already confirm is marked **unverified**. Step 1 checked the table and column names on 2026-12-14 (see `docs/CHANGELOG.md`), so those names are treated as known.

## Open questions for David

1. **Sydney location.** Can the Search Console bulk export and the Google Play transfer write to a dataset in `australia-southeast1`? (Unverified for both.) If one can't, do we (a) accept a US or multi-region landing dataset that is copied to Sydney each day and then deleted, or (b) skip that export? CLAUDE.md says all data stays in Australia, so this is your call.
2. **Store-badge click tag.** Does the website already send a GA4 event when someone clicks an App Store or Play badge, carrying a click ID that also goes into the store link? If not, who adds it (web developer, or Google Tag Manager)? Without it, SEO cannot be linked to installs.
3. **Site host.** Is the site only `https://paid2day.com.au`, or also `www.` or other subdomains? Is the Search Console property a domain property (`sc-domain:paid2day.com.au`, as the fixture assumes)?
4. **App Store history.** Do you want a one-time snapshot of past App Store data as well as the daily feed? It needs an Admin key once.
5. **Where the connector runs.** Daily on Cloud Run Jobs plus Cloud Scheduler (to be set up in the step 4 plan), or another scheduler you already use?
6. **GA4 streaming.** Daily export only (free; pay only storage and queries) or also streaming (small extra cost, same-day data)? I suggest daily only.

## Part A: what David clicks

Do these as soon as step 4's project and Sydney datasets exist. They start the clock on history.

### A1. Search Console bulk data export (about 10 minutes)

Needs: you are an **owner** of the Search Console property. The Google Cloud project from step 4 exists.

1. In the Google Cloud console, open **IAM & Admin → IAM**. Click **Grant access**.
2. New principal: `search-console-data-export@system.gserviceaccount.com`.
3. Add two roles: **BigQuery Job User** and **BigQuery Data Editor**. Save. (These roles come from `docs/03-seo-organic.md`.)
4. In Search Console, pick the Paid2Day property. Open **Settings → Bulk data export**. (Menu name unverified.)
5. Enter the Google Cloud **project ID**.
6. Dataset name: `searchconsole` (the default, and the name `models/staging/_sources.yml` already uses).
7. Location: choose **Sydney (australia-southeast1)** if it is offered (unverified; see open question 1).
8. Click **Continue**, then **Set up export**. Search Console checks access. The first data arrives within about 2 days (unverified).
9. Back in BigQuery, when the dataset appears, set a **partition expiry** on its tables (step 4 plan sets the number; I suggest 25 months, so we keep two years for year-on-year).

What appears (names confirmed in step 1 for `searchdata_url_impression`; the other two from memory, **unverified**):
- `searchdata_site_impression`: one row per day, query, country, device and search type, for the whole site.
- `searchdata_url_impression`: the same, split by landing page URL.
- `ExportLog`: one row per successful daily load.

### A2. GA4 BigQuery export (about 10 minutes)

Needs: Editor (or higher) on the GA4 property, and Owner on the Google Cloud project.

1. In GA4, open **Admin**. Under **Product links**, click **BigQuery links**, then **Link**. (Unverified wording.)
2. **Choose a BigQuery project**: pick the step 4 project. Confirm.
3. **Data location**: choose **Sydney (australia-southeast1)**. This cannot be changed later (unverified).
4. **Data streams and events**: select the website stream. Don't exclude any events.
5. **Frequency**: tick **Daily**. Leave **Streaming** off (open question 6).
6. Leave "Include advertising identifiers for mobile app streams" off. The site has no app stream here, and we don't need them.
7. **Next**, then **Submit**.
8. Tomorrow a dataset `analytics_<property ID>` appears with one table per day, `events_YYYYMMDD`. Put the property ID into `.env` as `GA4_DATASET=analytics_<property ID>`.

The standard GA4 daily export has a limit of about 1 million events a day (unverified). Our site is about 15,000 sessions a month in the fixtures, so we are far below it.

### A3. Store-badge click event (web developer, about half a day)

GA4 only exports what the site sends. Each App Store or Play badge click must send one event:
- Event name: `store_badge_click`.
- Parameters: `store` (`ios` or `android`) and `click_id` (a random ID, the same one added to the store link so Singular sees it on Android).
- GA4 adds `page_location` and `ga_session_id` itself.

### A4. Google Play: native transfer first

The current plan in `connectors/google_play/__init__.py` is our own load job from Play's Cloud Storage bucket. Before writing that, **try Google's own BigQuery Data Transfer for Google Play** (it exists, but its details are **unverified** because the docs page was blocked):

1. In Play Console, open **Users and permissions**. Invite the step 4 transfer service account. Give it app access to Paid2Day with **View app information and download bulk reports** (read-only).
2. In Play Console, open **Download reports → Statistics** (or similar). Copy the Cloud Storage URI, which starts with `gs://pubsite_prod_`.
3. In BigQuery, open **Data transfers → Create transfer**. Source: **Google Play**. Paste the bucket URI. Destination dataset: `google_play` in Sydney (if the location list allows it; see open question 1). Schedule: daily.
4. If Sydney is not offered, or the transfer has no store-performance-by-traffic-source table, stop and use the fallback (Part C2).

### A5. App Store Connect API key (app developer, about 1 hour)

1. In App Store Connect, open **Users and Access → Integrations → App Store Connect API** (unverified wording).
2. Create a **Team key** with the **Admin** role for the first run (only an Admin can request reports, per `docs/03-seo-organic.md`). Later, make a second key with **Sales and Reports**, which is enough for daily downloads, and revoke the Admin key.
3. Download the `.p8` file **once**. Put it straight into Google Secret Manager as `app-store-connect-api-key`. Don't email it or paste it into chat.
4. Put the **Issuer ID** and **Key ID** into `.env` (`APP_STORE_CONNECT_ISSUER_ID`, `APP_STORE_CONNECT_KEY_ID`). They are not secret on their own.

## Part B: staging model changes

Rule for all of them: **the output columns stay exactly as today**, so the marts and their tests don't change. Each of these staging models gets a dbt model contract (`contract: enforced: true`) so a renamed or retyped column fails the build on both DuckDB and BigQuery.

### B1. GA4: rewrite for nested `events_*`

Today `stg_ga4__sessions` reads a flat fixture with one row per session. The real export has one row per **event**, and the details sit in a nested list called `event_params` (key plus a value that is a string, int, float or double).

New model, same output (`date_day, session_source, session_medium, landing_page, store_badge_click`) plus `click_id`:
1. Read `events_*` (the source table identifier becomes `events_*`; on BigQuery filter with `_TABLE_SUFFIX`, on DuckDB the fixture files match the same glob).
2. Pull out the params we need: `ga_session_id` (int), `page_location` (string), `entrances` (int), `click_id` (string).
3. Session key = `user_pseudo_id` + `ga_session_id`.
4. Landing page = `page_location` of the session's `page_view` with `entrances = 1`. Strip scheme, host and query string so it matches Search Console's page path.
5. Source and medium = the session's last-click source and medium. The likely field is `session_traffic_source_last_click.cross_channel_campaign.source / .medium` (**unverified**). Fallback: the `source` and `medium` params on the session's first event. Pick the one that matches GA4's own Traffic acquisition report on day one of real data.
6. `store_badge_click` = the session has any `store_badge_click` event. `click_id` = that event's param.

How to UNNEST in both databases. BigQuery uses `(select value.int_value from unnest(event_params) where key = 'ga_session_id')`. DuckDB writes it differently. So I add one small macro, `ga4_param(name, type)`, with a BigQuery version and a DuckDB version (`list_filter(event_params, p -> p.key = name)[1].value.<type>_value`). That is the only cross-database code in the step. The DuckDB form is to be proven in the first hour of the build.

Fixture change: `fixtures/sources.py` `ga4_sessions()` becomes `ga4_events()`. It writes newline-delimited JSON files `fixtures/ga4/events_YYYYMMDD.jsonl` with the real nested shape (`session_start`, `page_view`, `store_badge_click` events) from the same session list as today. The session totals stay identical, so every existing mart test still passes. Whether `dbt-duckdb`'s `external_location` reads a JSON glob directly is unverified; if not, a one-line `read_json_auto(...)` location string does it.

### B2. Search Console: real tables

`stg_search_console__pages` already reads `searchdata_url_impression` with real column names (`data_date, url, query, device, impressions, clicks, search_type`). Changes:
- Anonymised rows: in BigQuery `query` is NULL (the fixture uses an empty string). `nullif(query, '')` already handles both. Note: `docs/03-seo-organic.md` says anonymised queries are left out of the export, but the fixture (checked in step 1) has `is_anonymized_query` rows. The real table decides; the model works either way.
- Page path: replace the fixed `replace(url, 'https://paid2day.com.au', '')` with a regex that strips any scheme, host (`www.` too) and query string.
- Add a partition filter on `data_date` (the real tables are partitioned by day; unverified but likely), so a query never scans the whole table.
- Average position, when needed: `sum_position / impressions + 1` (positions are zero-based; the fixture already follows this).

New model `stg_search_console__site` on `searchdata_site_impression`: `date_day, query, query_group, device, impressions, clicks, avg_position` (from `sum_top_position`, unverified name). Why: the URL table counts a query once per page, so query totals and the **brand search trend** (left open in step 3) must come from the site table. New fixture table `search_console/searchdata_site_impression.csv`, built by summing the URL fixture by query, so the two always agree on clicks.

### B3. App Store

Source table stays `app_store.app_downloads_standard`. BigQuery column names with spaces ("Source Type") need BigQuery's flexible column names (unverified that it is on for our datasets). To avoid relying on it, **the connector renames headers to snake_case** (`source_type`, `download_type`, `counts`, ...). The fixture writer and `stg_app_store__downloads` change in the same commit, and the output stays `date_day, source_type, downloads`.

Optional second report, **App Store Discovery and Engagement Standard** (impressions and product page views by source type; name unverified). The step 1 changelog says page views come in step 5. I would land it in the connector now but only add a staging model when a screen needs it.

### B4. Google Play

- Native transfer route: the transfer names its own tables and columns (something like `p_Store_Performance_traffic_source_<suffix>`, **unverified**). `_sources.yml` gets that identifier and `stg_google_play__traffic_source` maps its columns to today's output (`date_day, traffic_source, installs, visitors`). The fixture is renamed to the transfer's real table name once we've seen it.
- Fallback route: our loader keeps Play's CSV headers but renames them to snake_case, as for Apple.

## Part C: connectors (Python 3.12, in `connectors/`)

Only two, and only where no native export exists. Each one has the same shape:
- `python -m connectors.<name> --dry-run`: reads the fixture files instead of the network, parses them, prints the target table, row count and date range, and writes nothing. Needs no keys.
- `python -m connectors.<name>`: the real run. Keys come from Secret Manager (or `.env` locally). Never prints a key.
- Idempotent: each run replaces whole day partitions, so re-running a day never doubles counts.

### C1. App Store Connect Analytics Reports (`connectors/app_store/`)

1. Make a short-lived signed token (ES256 JWT, about 20 minutes) from the `.p8` key.
2. Once only (Admin key): create an **ongoing** report request for the app. Optionally a **one-time snapshot** for history (open question 4). Save the request ID in a small state table.
3. Daily: list the request's reports, find **App Downloads Standard**, list its **daily** instances since the last loaded date, list each instance's segments, download each gzipped TSV, check its checksum, unzip, rename headers to snake_case, load to `app_store.app_downloads_standard`, replacing that day.
4. Apple applies privacy thresholds to some reports, so totals can be a little below the App Store Connect screens (unverified; checked in reconciliation).

New dependencies (needed, not a few lines of code): `PyJWT` and `cryptography` (Apple's ES256 signing), `google-cloud-bigquery`, `google-cloud-secret-manager`. HTTP uses the standard library.

### C2. Google Play fallback (`connectors/google_play/`), only if A4 fails

Copy each month's `store_performance_<package>_<yyyyMM>_traffic_source.csv` from the `pubsite_prod_…` bucket (read-only), rename headers, load to `google_play.traffic_source`, replacing that month. Play rewrites the current month's file daily, so each run reloads the current and previous month. Extra dependency: `google-cloud-storage`. About 80 lines.

## Part D: reconciling real tables against the fixtures

Three checks, in this order.

1. **Shape (automatic, no live data in tests).** With your go-ahead, an engineer runs one read-only metadata query per dataset (`INFORMATION_SCHEMA.COLUMNS`: column names and types only, no rows) and saves the result to `fixtures/schemas/<source>.csv`. A new pytest compares each fixture table's columns to that snapshot. If Google or Apple rename a column, or the fixture drifts, the test names the column. The dbt contracts (Part B) do the same check for staging outputs.
2. **Totals (one-off, live, needs your go-ahead in chat).** Run `dbt build --target dev --select staging` on the first 7 real days. Compare staging totals to each tool's own screen for the same days:
   - Search Console clicks and impressions vs the Performance report (expect small gaps: the UI and export treat anonymised queries differently).
   - GA4 sessions by source/medium vs the Traffic acquisition report (expect within about 2%).
   - App Store first-time downloads by source type vs App Analytics → Sources.
   - Play store listing acquisitions by traffic source vs Play Console's acquisition report.
   Record the numbers and gaps in `docs/CHANGELOG.md`.
3. **Logic (dbt tests that hold on fixtures and real data).** Organic App Store search (App Store search minus Apple Search Ads installs) is never negative on any day; the same for the web remainder and `direct` in `mart_organic_daily`. A day with zero Search Console rows fails a freshness test (Search Console's export runs about 2 days behind, so the test allows 3 days).

## Files it would touch

New:
- `connectors/app_store/__main__.py`, `connectors/app_store/reports.py` (token, list, download, parse, load)
- `connectors/google_play/__main__.py` (fallback only)
- `macros/ga4_param.sql`
- `models/staging/stg_search_console__site.sql`
- `models/staging/_staging.yml` (contracts for the 5 organic staging models)
- `fixtures/schemas/*.csv` (column snapshots, after the live metadata query)
- `tests/test_app_store_connector.py`, `tests/test_google_play_connector.py`, `tests/test_fixture_schemas.py`
- `tests/dbt/assert_organic_installs_not_negative.sql`

Changed:
- `models/staging/_sources.yml` (GA4 `events_*`, Search Console site table, Play table name, freshness)
- `models/staging/stg_ga4__sessions.sql`, `stg_search_console__pages.sql`, `stg_app_store__downloads.sql`, `stg_google_play__traffic_source.sql`
- `fixtures/sources.py` (GA4 nested events, site table, snake_case store headers), `fixtures/README.md`
- `tests/test_fixtures.py` (new GA4 shape)
- `connectors/ga4/__init__.py`, `connectors/search_console/__init__.py` (docstrings: dataset names)
- `pyproject.toml`, `uv.lock` (dependencies above)
- `.env.example` (`APP_STORE_CONNECT_APP_ID`; key name in Secret Manager)
- `docs/03-seo-organic.md` (anonymised-query note, Play route), `docs/CHANGELOG.md`, `PROMPTS.md` tick

Not changed: every intermediate model and mart.

## Tests it would add (all on fixtures, never live)

- GA4: nested fixture → `stg_ga4__sessions` gives the same session, badge-click and landing-page counts as today's flat fixture (so `mart_organic_daily` and `mart_seo_pages` totals are unchanged). Edge cases planted in the fixture: a session with two page views (landing page = first), a badge click without `click_id`, a URL with a query string.
- Search Console: site-table clicks equal URL-table clicks per day; brand / non-brand / anonymised split; `www.` and query-string URLs map to the right page.
- App Store connector: token has the right header and claims and expires in ≤ 20 minutes (signed with a throwaway key made inside the test); a fake API (recorded JSON built from fixtures, no network) walks request → report → instance → segment → gzip TSV; checksum mismatch stops the load; re-running a day doesn't double it; `--dry-run` makes no network call and no write (the test blocks sockets).
- Play fallback (if built): picks the right monthly files, reloads current and previous month, `--dry-run` writes nothing.
- Fixture schema snapshot test (Part D1).
- No key or token value appears in any log line (test captures output with a fake key).
- Existing suite: `dbt build --target local` and all current pytest tests still pass.

## Effort

| Piece | Days |
|---|---|
| David's clicks (A1, A2, A4, A5) | 0.5 (David and app developer) |
| Store-badge tag (A3) | 0.5 (web developer) |
| GA4 staging rewrite, macro, nested fixture | 2–3 |
| Search Console mapping and site model | 0.5–1 |
| App Store connector and tests | 2–3 |
| Play: native transfer / fallback loader | 0.5 / 1–2 |
| Reconciliation (schema snapshot, totals) | 1 |
| **Total engineering** | **about 6.5–10 days** |

That is a little above the 5–8 days in `docs/03-seo-organic.md`, because of the GA4 rewrite. Estimates, not quotes.

## What blocks it (README account checklist)

- **Google Cloud project with billing, BigQuery in Sydney** (step 4). Everything waits on this.
- **Search Console: you're a property owner** → A1.
- **GA4 property on the website, linked to BigQuery** → A2 (plus the badge tag, A3, which is not on the checklist yet).
- **App Store Connect API key (Admin to request reports the first time)** → C1.
- **Google Play Console service account with "View app information"** → A4 / C2.
- Not blocking the code: everything except the live reconciliation (Part D2) can be built and tested on fixtures today.
- **Do A1 and A2 first.** Neither backfills, so every day they are off is a day of organic history lost.
