# Changelog

Newest first. One entry per PROMPTS.md step: what was built, what was tested, what's left.

## 2026-12-15 · Weekly Monday report on GitHub Actions (fake data)

**Built**
- `.github/workflows/monday-report.yml` runs every Monday at about 6:30am Sydney time, or on demand. It generates the fake data, runs dbt build, Claude tagging, dbt build again and the Monday report, then commits the app snapshot to `main`, which makes Vercel redeploy. The key comes only from the `ANTHROPIC_API_KEY` repository secret. With no secret, it falls back to `--no-llm`.

**Tested**
- A test checks that the workflow reads the key from the secret and contains no key. The steps are the same commands that passed locally. The workflow itself hasn't run on GitHub yet.

**Left**
- David adds the `ANTHROPIC_API_KEY` secret, then starts it from the Actions tab.
- GitHub's runners aren't in Australia, so this job is for fake data only. It moves to Google Cloud (Sydney, Secret Manager) before real data arrives in step 4.
- Each run commits about 3 MB to the repo; once the job moves, store the snapshot outside git.

## 2026-12-15 · Creative engine: AI tagging, what resonates, Monday report (steps 9 and 15 early, fake data)

**Built**
- **Tags.** `seeds/creative_taxonomy.csv` lists every allowed tag (angle, persona, hook, format, length, tone). `ai/tagging.py` asks Claude to tag each ad from its name and text only, with a confidence; `--dry-run` shows exactly what would be sent. Reviewer corrections (`ai.tag_corrections`) override AI tags in `mart_creative_tags`. The fixtures stand in for tagger output and hold one sample correction.
- **Scoring (dbt, last 90 days).** `mart_creative_performance` (per ad) and `mart_tag_performance` (per tag, per channel and overall). Each has click rate, click→download, download→funded, cost per funded with an 80% range, net value per funded, 2nd-advance rate, arrears and hardship/3+ rates. A tag's cost is pulled toward its channel's as if it had 30 more funded borrowers at the channel's cost.
- **Verdicts** (`macros/creative_verdict.sql`): Not enough data under 30 funded (tags also need 2+ creatives). **Barred** if its borrowers' arrears beat the channel by 2+ points, or hardship/3+ advances by 3+ points (rule 6). Otherwise Scale when the whole range beats the channel, Stop when the whole range is worse, else Keep. `mart_creative_fatigue` flags a 20%+ fall in click rate over two weeks.
- **Monday report.** `ai/monday_report.py` takes every figure and verdict from the marts; Claude (or `--no-llm` templates) only words the one-liner, three changes, two briefs and the headlines. Every draft goes through `ai/compliance.py`, which blocks "no credit check", "free", promised approval, and "no interest" without the fee. Every draft is saved as needs approval by the Compliance reviewer. Output goes to `ai_monday_report` and `ai_drafts`.
- **Screens.** Creative library and Monday AI insights are now live; the Ads page tag cards use real tags. The app snapshot now copies the `ai_*` tables too.
- **Claude calls** (`ai/llm.py`): `claude-opus-5-5` with structured JSON output and server-side fallback on refusals turned on.
- **Fixed:** `python -m fixtures.generate` wrote November twice and no August for the ad platforms; it loaded the module twice. pytest wasn't affected.

**Tested**
- dbt: 71 checks pass, including a unit test that plants a winner, a loser, a thin tag and a cheap-but-in-arrears tag, then checks Scale / Stop / Not enough data / Barred.
- pytest: 52 pass, with no API calls. Covered: compliance blocks, the tagger sends only ad text, its schema allows only the taxonomy, drafts need approval, barred ads stay out of "what's working", and `--no-llm` never calls Claude.
- vitest: 31 pass. tsc is clean and next build works. Creatives, Insights and Ads return 200 with no page errors.

**Left**
- **Done:** On 2026-12-15 David agreed to send ad text (never borrower data) to Anthropic's API. To run it on the Mac, sign in with `ant auth login` (or put ANTHROPIC_API_KEY in `.env`; never paste it in chat), then run: `python -m fixtures.generate` → `dbt build` → `python -m ai.tagging` → `dbt build` → `python -m ai.monday_report` → snapshot. Regenerating the fixtures overwrites the AI tags with fake ones.
- The cloud session has a `paid2daymarketing` environment that allows api.anthropic.com, but it couldn't save a key, so the real Claude runs haven't happened yet.
- Still open: who approves AI copy for real (the placeholder is "Compliance reviewer").
- Meta ads carry no text in the fixtures, so the tagger has only the name. Real video tags need transcripts.
- The app can't save tag corrections or approvals yet (step 11). Search terms to add or block aren't in the report yet.

## 2026-12-15 · Web app deployable to Vercel (Sydney), fake data only

**Built**
- `app/web/scripts/snapshot.py` copies only the 11 marts and 2 reference seeds into `app/web/data/marts.duckdb` (3 MB). The app ships this file, so no staging table leaves the Mac, not even the fake borrower rows.
- `lib/db.ts` reads the snapshot when it runs on Vercel. `vercel.json` pins the functions to Sydney (syd1), and `package.json` pins Node 22.
- Git and the large-file hook have one exception each, for the snapshot.

**Tested**
- Built and ran the app in Vercel mode: all screens return 200 with no errors. vitest passes all 28 tests against the snapshot.

**Left**
- **Done:** David created the Vercel project (root `app/web`) and turned on Vercel Authentication for all deployments. He checked that it builds, that the Money view shows A$106,048, and that a signed-out browser can't open it.
- The Vercel connector can't reach the "dfeinberg-ctrl's projects" workspace (403 even after approval), so Claude can't read builds or logs yet. Reconnecting it with that workspace granted would fix it.

## 2026-12-15 · Web app on fake data (step 11 started early, David's go-ahead)

**Built**
- `app/web/`: a Next.js + TypeScript app that runs on David's Mac and reads the local dbt DuckDB file read-only. `README.md` there says how to run it. There's no sign-in and no hosting yet; step 11 adds both, hosted in Australia.
- **Live screens on the marts:** Money view, Funnel, Cohort payback, Retention, SEO & organic, Ads & keywords and Personas. Each has a month picker (Personas shows all cohorts together).
- **Sample screens, each with a banner:** Monday AI insights, Creative library, Borrower journeys, Budget planner, Experiments, Alerts & data health, Compliance queue and Settings. They use the mockup's figures until their step is built. Live figures that aren't in a mart yet are labelled "sample" in place.
- **`mart_ads`, `mart_keywords`, `mart_search_terms` and `mart_seo_pages` now have a `month_start` column.** Before this, both fake months added together. Spend and conversions count in the month they happened; fees and net value come from the borrowers first funded that month. In Looker, use `month_start` as the date dimension for SEO pages.

**Tested**
- dbt build: 58 checks pass. pytest: 42 pass.
- The web app: tsc is clean, vitest passes 28 tests, and next build succeeds. The tests check figures against the marts; November matches the mockup (for example A$106,048 spend, A$56.56 per funded, "Rent's due Thursday" A$6,120 and 148 funded).
- All 15 screens were screenshotted with no page errors.

**Left**
- Per-channel funnel rates differ from the mockup by up to 0.2 points, and Affiliates payback shows 9.3 months against the mockup's 9.2. The totals match.
- No cohort is old enough for 6- or 12-month lifetime value, so Retention shows 90-day fees.
- In the fake data, the August cohort's arrears are 5.7%, above the 3% limit. The screens flag it.
- `FIXED_COST_PER_FUNDED` and the 3% arrears limit should move into `lib/config.ts`.
- Settings now shows role labels, not staff names (David's choice).

## 2026-12-15 · Fake data: a second month (August 2026)

**Built**
- The generator now builds two months. November is byte-for-byte what it was, so every mockup figure holds.
- **August 2026 (31 days)** has its own seed and people. Its organic mix is different (420 SEO, 1,000 App Store search, 300 browse, 640 Play search, 310 explore, 210 referral, 120 direct).
- August keeps November's paid totals per channel. Its fees aren't pinned to the mockup's A$26 per funded, because August borrowers have had three more months to borrow again: A$76,340 fees to date against November's A$48,750.
- Borrower IDs never repeat across months. Ad, keyword and campaign tables keep one copy, as the real snapshots do. The Google Play export gets one file per month, and affiliates and SEO cost one row set per month.
- The "Other (unmapped partner)" installs stay November-only.
- **Rare occupations retuned** for twice the borrowers: 24 paramedics, still hidden, and 34 hairdressers. Hairdressers are hidden as an occupation to protect the paramedics, but shown under their own industry (30–49 borrowers: shown, never recommended).

**Tested**
- `dbt build`: 59 pass. `pytest`: 42 pass, including a new test for unique IDs across months.
- The mockup checks (dbt test, exported totals and SEO A$71.89) now filter to November.
- New checks:
  - Every paid day in August is 90-day mature, and its 90-day return per A$1 is A$0.35.
  - The organic split recovers August's own mix exactly. With one month, this couldn't fail.

**Left**
- Paid volumes in August copy November's. Month-on-month trends will look flat on paid channels until real data arrives.

## 2026-12-15 · Fixes: the review's seven should-fix items

**Fixed** (`docs/plans/review-steps-1-3.md`, S1–S7)
- **S1, UTC days.** Singular's UTC timestamps are now put on the Sydney day (`sydney_date` macro, BigQuery and DuckDB), matching ad spend and the ledger. Previously about half of events landed a day early. The ledger's `funded_at` is assumed to be Sydney time until step 6 confirms it.
- **S2, persona leaks (rule 2).** If the hidden groups in a dimension add up to fewer than 30, the next-smallest group is hidden too, so a hidden group can't be worked out by subtraction. Organic sub-counts under 30 and arrears or hardship rates on 1–4 borrowers are blank. Nothing is recommended on a hidden group.
- **S3, unknown ad partners.** A new "Other (unmapped partner)" channel, so installs from a partner the mapping doesn't know show on the Money view and Funnel instead of disappearing. A test fails if staging ever produces a channel that isn't in `seeds/channels.csv`.
- **S4, organic split.** Shares are per month (and GA4's SEO share per month), not all-time. Paid web installs come off the matching platform (iOS from the App Store, Android from Play). A test fails on negative organic installs.
- **S5, "Fee revenue".** Relabelled "Fees to date from borrowers funded in period" in the mart docs and the Looker guide: it grows as those borrowers borrow again, so it won't match finance's monthly fee income.
- **S6, funding cost.** Runs for the days actually outstanding: to the repaid date, or for an open advance to its due date or the as-of date, whichever is later. Late payers now cost more to fund. Expected credit loss is still a flat 2%; whether it should rise with arrears is David's call.
- **S7, tests that couldn't fail.**
  - Persona rules are checked against a fresh count from `int_borrowers`, including the subtraction leak.
  - Spend reconciles to the **raw** platform reports, not staging. With the TikTok bug put back, paid spend shows A$110,248 against A$106,048 raw.
  - Grain checks cover all 11 marts, up from 3.
  - Masked IDs must be `P2D-` plus five digits (`P2D-ABCDE` fails).
  - Every text value in every mart is scanned for emails and Australian phone numbers, not just the column names.

**Fake data now also includes** true UTC times in Singular; 3 installs from an unknown partner ("NewNetwork"); 9 paramedics (hidden); and 45 hairdressers, hidden as occupations to protect the 9 but shown under their own industry (30–49 borrowers: shown, never recommended). The random stream is unchanged, so every other value is the same.

**Tested**
- `dbt build`: 59 pass. `pytest`: 41 pass.
- The new tests failed on the old code where the fake data can show the problem: dates (S1), unknown partners (S3), personas (38 failures, S2), and funding cost (29 late repayments, S6).
- The Looker guide's figures are all unchanged: A$106,048 spend, 1,875 funded, A$56.56 per funded, 4.8 months payback, A$48.69 blended, A$71.89 SEO.

**Also corrected:** the Looker guide's expected funnel figures only hold with the filter set to the seven paid channels. With no filter, organic and Other are included.

**Left**
- **Needs a second month of fake data:** S4's per-month shares and M3's "mature" case can only be exercised with one. The no-negative-installs test also passes trivially today.
- **Decisions for David:** should credit loss rise with arrears, and is the ledger's `funded_at` in Sydney time?
- **Not yet compiled on BigQuery:** the new macros, `sydney_date` and `is_masked_id`, have BigQuery versions. They're checked in step 4.

## 2026-12-15 · Fixes: the review's four must-fix bugs

**Fixed** (`docs/plans/review-steps-1-3.md`, M1–M4)
- **M1, spend counted twice.** Staging now keeps only the latest version of each ad or keyword: `_DATA_DATE = _LATEST_DATE` for the Google Ads transfer tables, and the newest `updated_at` / `modification_time` for the Fivetran history tables (TikTok, Snapchat, Apple Search Ads).
- **M2, a borrower with two phones counted twice.** New `int_borrower_attribution`: one row per borrower, from the device that reached first advance funded. Every ledger join uses it. The organic install split now counts only devices with an install, because a sign-in on a second phone isn't an install.
- **M3, "90-day" value that wasn't 90 days.** 90-day fees and net value are null until a borrower is 90 days past funding (as of the latest advance in the ledger). The money view has an `is_90d_mature` flag, and return per A$1 divides by spend on mature days only. With one month of fake data, every 90-day figure now reads "not yet". Ads return works the same way.
- **M4, BigQuery syntax.** `union distinct` instead of a plain `union`, the day counter cast to an integer, and the mockup test's `values` list rewritten as `union all`.

**Fake data now includes the cases that hide these bugs:** an older version of one TikTok ad, one Snapchat ad and one Apple keyword; two daily snapshots of the Google Ads campaign, ad and keyword tables; and 52 funded borrowers who sign in on a second phone. Against this data the old code failed the mockup check on all 7 channels.

**Tested**
- `dbt build`: 55 pass. New: one attribution row per borrower; 90-day value null until mature.
- `pytest`: 41 pass. The export test now also pins SEO cost per funded at A$71.89, which catches a skewed organic split that the totals can't.
- Each new check was confirmed to fail on the old code.

**Left**
- BigQuery syntax is fixed but not yet compiled on BigQuery. That's the first check in step 4.
- With a single month of data, no fake borrower reaches 90 days, so the case where a borrower is old enough and does get a value isn't tested yet. It needs a second fixture month or a cohort test.
- The review's should-fix items (S1–S7): fixed, see above.

## 2026-12-14 · Step 3: first screens on fake data (data side done; Looker pages still to build)

**Built**
- Money view, Funnel and blended CAC marts reshaped to one row per day × channel (× stage for the funnel), holding plain totals only, so any date range adds up. Ratios are calculated in the dashboard.
- Seeds: `seeds/channels.csv` (display names, order, paid flag) and `seeds/funnel_benchmarks.csv` (normal range per stage, from the funnel model).
- `app/looker/export.py`: writes the five marts behind the three screens to `target/looker/*.csv` for Looker Studio file upload. In step 4 they're reconnected to the BigQuery marts of the same names.
- `docs/looker-studio.md`: how to build the three pages, the calculated fields, and the figures each page should show.
- Fixed money columns drifting by cents on DuckDB (32-bit FLOAT → DOUBLE, `macros/type_float.sql`).
- dbt anonymous usage stats turned off (`flags` in `dbt_project.yml`). dbt had been trying to send them to dbt Labs on every run.

**Tested**
- `dbt build`: 53 pass, including the money view's per-channel match to Main.dc.html and one row per grain.
- `pytest`: 41 pass. The exported CSV's paid rows add up to A$106,048 spend, 1,875 funded, A$48,750 fees.
- Checked by hand: cost per funded A$56.56, payback 4.8 months, blended CAC A$48.69, SEO cost per SEO-funded borrower A$71.89.

**Left**
- Build the three Looker Studio pages from `docs/looker-studio.md` (needs David signed in to Google) and check them against the expected figures. Tick step 3 in PROMPTS.md after that.
- 90-day return per A$1 showed A$0.23; it was really a return over 28 days or less (review M3, fixed 15 Dec: it now reads "not yet" until borrowers are 90 days old). Send the real credit loss, funding cost and payment fee rates.
- Independent review of steps 1–3 found 4 must-fix issues before real data (spend double-counted on ad edits, borrowers double-counted across devices, the 90-day window, BigQuery syntax): `docs/plans/review-steps-1-3.md`. Fixed 15 Dec (see above).
- Draft plans for steps 4–7 written for review: `docs/plans/`.
- Decide on Looker Studio data location before real data: it can't be pinned to Sydney.
- Brand search trend against paid spend waits for real Search Console data (step 5).

## 2026-12-14 · Step 2: the data model (dbt)

**Built**
- `dbt-duckdb` and a `local` target, now the default: `dbt build` runs on the fixture CSVs in a local DuckDB file (`target/p2d_local.duckdb`) and never connects anywhere. `--target dev` is BigQuery.
- Sources (`models/staging/_sources.yml`) name the real landing tables; on DuckDB each points at its fixture CSV. Steps 5–7 repoint the schemas; staging SQL stays the same.
- 20 staging models: rename, cast, micros to dollars, channel keys. Only tables a mart uses.
- 4 intermediate models: `int_ad_performance_daily` (all paid channels, one shape, no double counting), `int_attribution` (one row per device, stage dates), `int_advance_value` (each advance at expected net revenue), `int_borrowers` (persona fields, channel, value, rule 6 exclusion flag).
- 11 marts: `mart_money_view`, `mart_funnel`, `mart_cohort_payback`, `mart_retention`, `mart_ads`, `mart_keywords`, `mart_search_terms`, `mart_personas`, `mart_organic_daily`, `mart_seo_pages`, `mart_blended_cac`.
- Value (rule 8): fee − expected credit loss − funding cost − payment fees, with rates as vars in `dbt_project.yml`. Returns and payback use net value; fees are shown next to them.
- Personas (rule 2): groups under 30 funded borrowers show no figures (`is_hidden`); `can_recommend` needs 50+. Arrears and hardship by channel (money view) and persona (rule 6).

**Tested**
- `uv run pytest`: 41 pass in about 7 seconds. `tests/test_dbt_build.py` regenerates the fixtures and runs `dbt build --target local`.
- `dbt build`: 47 models and tests pass. Paid channels match Main.dc.html exactly (spend, downloads, signed up, funded, fees). Funnel stages match Funnel.dc.html. Marts add back to staging (spend, fees, funded, organic installs and funded, SEO clicks, ads and keyword spend). No mart has a personal field or a borrower, device or user ID. Every borrower ID is `P2D-#####`. No hidden persona group shows a figure.
- Checked that the tests fail when they should: a planted `phone_mobile` column failed the personal-field test. With the hiding threshold raised to 200, the hidden groups showed blanks and the persona test still passed.
- The organic split recovers the fixtures' true installs per source exactly (600 SEO, 900 App Store search, 350 browse, 700 Play search, 250 explore, 150 referral, 150 direct).
- `pre-commit run --all-files`: all pass.

**Decisions and shortcuts**
- **PLACEHOLDER value rates, to confirm with David:** expected credit loss 2% of amount, funding cost 9% a year, payment fees A$0.60 per advance. They make net value about half of fees, so every return and payback figure depends on them.
- Payback uses an assumed A$11.67 monthly fees per borrower (Retention mockup) until cohorts are 3+ months old.
- Organic sign-ups, funded and fees by source are a modelled split by install share (as `03-seo-organic.md` says). SEO pages split installs by GA4 store-badge clicks. Android SEO installs could be matched exactly by referrer; not done yet.
- SQL uses dbt's cross-database macros so it should run on BigQuery, but it has not been compiled there yet (step 4). `assert_money_view_matches_mockup` uses DuckDB `values` syntax; it is fixture-only and goes when real data arrives.
- Google Ads transfer tables carry a `_<customer_id>` suffix in real life; set identifiers in step 7.
- Google Search RSAs are not in `mart_ads` (search is reported by keyword); Apple Search Ads search terms have no funded counts (Singular carries no ASA search term).
- Dropped the redundant `macro-paths` line (step 0 review fix 2); `macros/` now holds `is_brand`.

**Left**
- David to confirm the three value rates.
- Step 3: the first screens on these marts.
- Step 0 review fix 1 (`uv run --env-file .env` for dbt) lands in step 4, when there is a real `.env`.
- Push to the private GitHub repo when the URL is available.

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
- Step 2: dbt models on these tables (done, see above).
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
