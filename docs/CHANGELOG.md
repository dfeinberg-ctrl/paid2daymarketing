# Changelog

Newest first. One entry per PROMPTS.md step: what was built, what was tested, what's left.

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
