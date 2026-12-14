# Changelog

Newest first. One entry per PROMPTS.md step: what was built, what was tested, what's left.

## 2026-12-14 · Step 1: fake data that matches the mockup

**Built**
- `fixtures/generate.py` (business truth) and `fixtures/sources.py` (real landing-table shapes). One command, `uv run python -m fixtures.generate`, writes 27 tables (81,563 rows) for 1–30 November 2026. Fixed seed, so every run is identical.
- Paid sources, shaped like their real landing tables:
  - **Google Ads** (BigQuery transfer `ads_` tables: Campaign, CampaignBasicStats, Ad, AdBasicStats, Keyword, KeywordBasicStats, SearchQueryStats; cost in micros).
  - **Meta, TikTok, Snapchat** (Fivetran: `facebook_ads/basic_ad`, `ad_history`, `creative_history`; `tiktok_ads/ad_report_daily`, `ad_history`; `snapchat_ads/ad_daily_report` with spend in micros, `ad_history`, `creative_history`).
  - **Apple Search Ads** (Fivetran `keyword_report`, `keyword_history`, `search_term_report`) and the **affiliates** monthly upload.
- **Attribution and ledger:**
  - **Singular** has one row per event: install → sign-up started → account created → signed up → bank connected → approved → KYC → first advance funded.
  - The **loan ledger** has borrowers with persona fields (age band, SA4, ANZSCO, ANZSIC division, pay cycle, hardship flag) and advances (amount, 5% fee, due and repaid dates, days in arrears, consecutive advance count).
- **Organic sources:**
  - Search Console `searchdata_url_impression`.
  - GA4 sessions with store-badge clicks.
  - App Store Connect "App Downloads" standard report.
  - Play `store_performance_…_traffic_source.csv`.
  - Monthly SEO cost.
- Table and column names were checked against the official docs on 2026-12-14 (Google Cloud DTS transformation reference, Fivetran connector schemas, Search Console bulk export help, Apple Analytics Reports docs, Play Console help).

**Tested** (`tests/test_fixtures.py`, 9 tests; 39 in the suite, all pass)
- Spend, downloads, sign-ups, funded and fees per channel match Main.dc.html (A$106,048 spend, 12,017 downloads, 6,482 signed up, 1,875 funded, A$48,750 fees). Fees are joined from the ledger through Singular, the way the real models will join them.
- The Funnel.dc.html stage totals match (4,943,986 impressions, 53,358 clicks, down to 1,875 funded), and so do the per-channel drop-off rates.
- The named ads and keywords in Ads.dc.html match: spend, CTR, cost per download within 1.5c, and funded. The "loan no credit check" search term has A$1,150 spend, 46 sign-ups and 0 funded.
- No column holds a name, DOB, address, phone, email, postcode, employer name or income. Every borrower ID matches `P2D-` plus 5 digits.
- The ledger includes the cases the guardrails need: 3+ consecutive advances, arrears and hardship.
- App Store "search" downloads minus Apple Search Ads downloads equals organic App Store search installs.

**Decisions and shortcuts**
- The CSVs are not committed (git-ignored, about 11 MB). The generator rebuilds them in under a second, so the code is the single source of truth.
- Organic borrowers are invented (424) and come on top of the mockup's 1,875 paid borrowers. The ledger holds 2,299 borrowers.
- One month only, so cohort payback can show 30 days but not 60, 90 or 180.
- **Singular:** the column names are ours, because its schema page couldn't be fetched. Rename them in `sources.singular` in step 6.
- **GA4:** flattened to one row per session; the real export is nested events, so staging changes in step 5.
- **Meta and TikTok spend:** the unit (dollars or cents) isn't stated in Fivetran's docs. It's assumed to be dollars; confirm on the first real sync.
- **Units:** impressions and clicks per channel are spread by assumed CTR and click-to-download rates, because only the totals are in the mockup. App-store page views are not generated; they come from the store reports in step 5.
- **Persona tags** ("nurse", "bills before payday") are AI tags from step 9, so they're not in the fixtures.
- **Borrower IDs:** the ledger and Singular already use masked IDs. With real data, masking happens at staging (step 6).

**Left**
- Step 2: dbt models on these tables. It still needs a decision on the local engine (dbt-duckdb, or a BigQuery test dataset) to run the dbt tests without a live connection.
- Two fixes from the step 0 review: load `.env` for dbt with `uv run --env-file .env`, and drop the redundant `macro-paths`.
- Push to the private GitHub repo when the URL is available.

## 2026-12-14 · Step 0: repo setup

**Built**
- Folder layout from CLAUDE.md: `connectors/` (one package per source: google_ads, meta, tiktok, snapchat, apple_search_ads, search_console, ga4, app_store, google_play, singular, loan_ledger, hubspot; each a docstring only, saying how the source will land), `models/{staging,intermediate,marts}`, `fixtures/`, `ai/`, `app/` (phase 2 placeholder), `tests/`.
- Python 3.12 project managed by uv (`pyproject.toml`, `.python-version`, `uv.lock`). Groups: `dev` (pytest, ruff, pre-commit, detect-secrets) and `dbt` (dbt-core 1.12, dbt-bigquery 1.12); both install by default.
- dbt project at the repo root (`dbt_project.yml`, models in `models/`). `profiles.yml` uses env vars and your gcloud login (method oauth), location `australia-southeast1`; it stores no credentials.
- pre-commit: detect-private-key, detect-secrets (with a clean `.secrets.baseline`), a hook that blocks any `.env*` file except `.env.example`, large-file / YAML / TOML / merge-conflict checks, ruff lint and format.
- `.gitignore` extended: `*.pem`, `*.p12`, `client_secret*.json`, `credentials*.json`, tool caches.
- Local git repo on `main` (no remote yet).

**Tested**
- `uv run pytest`: 30 pass. All 12 connector packages import; layout folders exist; `.env`, `.env.local`, `.env.production`, service-account JSON, `.p8` and `.pem` files are git-ignored and `.env.example` is not; `.env.example` holds no values; the dbt profile is Sydney-only and keyless.
- `uv run pre-commit run --all-files`: all hooks pass.
- Secret scan proof: a fake AWS key, a private-key block and a `.env.zztest` file were staged; detect-secrets, detect-private-key and the .env hook each blocked them. The files were removed and never committed.
- `DBT_PROFILES_DIR=. uv run dbt parse` succeeds without connecting. `dbt debug` was not run (it would connect to BigQuery).

**Left**
- Add the private GitHub repo as `origin` and push (waiting on the repo URL).
- Step 2 needs a way to run dbt tests on fixtures without a live connection (e.g. dbt-duckdb locally, or a BigQuery sandbox dataset): to be proposed in the step 2 plan.
- Google Cloud project, datasets and service accounts: step 4.
