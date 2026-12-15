# Paid2Day growth intelligence: start here

## Start building now (10 minutes)
1. Open the **Claude Code** app and choose this folder (`Documents/paid2day-growth`) as the project.
2. Turn on **plan mode**, so it shows a plan before it writes code.
3. Open `PROMPTS.md` and paste **step 0**. Approve its plan, then do steps 1–3. These need no accounts: they build the full data model and the first screens on fake data.
4. Meanwhile, work through the account checklist below. Each real connector in steps 4–10 waits on one of these.

Claude Code reads `CLAUDE.md` automatically. It holds the stack, the build rules and the privacy rules, so you don't need to repeat them in prompts.

## Local setup
```bash
curl -LsSf https://astral.sh/uv/install.sh | sh   # once; puts uv in ~/.local/bin
uv sync                                            # Python 3.12, dbt, pre-commit, tests
uv run pre-commit install                          # secret scanning on every commit
uv run pytest
uv run python -m fixtures.generate                 # fake data into fixtures/ (git-ignored)
DBT_PROFILES_DIR=. uv run dbt build                # all models + tests on DuckDB; never connects
uv run python -m ai.monday_report --no-llm         # Monday report from templates; no API call
uv run python app/web/scripts/snapshot.py          # marts + report into the app's snapshot (Vercel)
uv run python -m app.looker.export                 # CSVs for Looker Studio; see docs/looker-studio.md
```

**Weekly Monday report on GitHub.** `.github/workflows/monday-report.yml` runs every Monday morning (Sydney) and from the Actions tab ("Run workflow"). It builds the fake data, has Claude tag the ads and word the report, then commits `app/web/data/marts.duckdb`, which redeploys the Vercel app. Put the Claude API key in GitHub: Settings → Secrets and variables → Actions → `ANTHROPIC_API_KEY`. With no key, it runs the template wording instead. It runs fake data only: real data stays in Australia, so the job moves to Google Cloud in Sydney before step 4.

## Account checklist (start the slow ones today)

| Item | Who | Time to get | Needed for step |
|---|---|---|---|
| Google Cloud project with billing, BigQuery in Sydney | You or engineer | 1 hour | 4 |
| GitHub repo (private) | You | 5 min | 0 |
| **Google Ads API developer token** (apply in the Ads manager account's API Center) | You | days to weeks | 7 |
| **Meta business verification + app with Marketing API and Conversions API** | You | days to weeks | 7, 8 |
| TikTok for Business developer app (Marketing API) | You | days | 7 |
| Snapchat Marketing API app | You | days | 7 |
| Apple Search Ads API credentials (API user in Search Ads) | You | 1 hour | 7 |
| Search Console: you're a property owner for the Paid2Day site | You | 10 min | 5 |
| GA4 property on the website, linked to BigQuery | You or web developer | 1 hour | 5 |
| App Store Connect API key (Admin to request reports the first time) | App developer | 1 hour | 5 |
| Google Play Console service account with "View app information" | App developer | 1 hour | 5 |
| Singular account + SDK in the app | App developer | 1–2 weeks | 6 |
| Read-only copy or daily export of the loan ledger | Engineering | days | 6 |
| Anthropic API key for the AI layer | You | 10 min | 9 |

Put keys in a local `.env` file (copy `.env.example`) or Google Secret Manager. Don't paste them into the Claude Code chat.

## What's in here
- `CLAUDE.md`: instructions Claude Code follows every session.
- `PROMPTS.md`: the build order, one prompt per step.
- `docs/01-mvp-spec.md`, `docs/02-build-scope.md`: the spec and scope (exported from the Claude doc).
- `docs/03-seo-organic.md`: how SEO and app-store organic feed in.
- `docs/04-funnel-model.xlsx`: the funnel model and CAC targets.
- `docs/mockup/`: the 14 screen designs. The live, clickable version is the Claude design canvas "Paid2Day growth intelligence – mockup".

## Have someone review
Get a data engineer to review each phase before it touches live ad accounts or loan data: the money maths, security and the borrower joins.
