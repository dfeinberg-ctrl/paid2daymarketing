# Step 4 plan: Google Cloud for real

**Status: plan only. Nothing has been created or run.** David runs every command himself, in the order below.

## Summary

We set up one Google Cloud project with all BigQuery data in Sydney (`australia-southeast1`). Each data source gets its own landing dataset. dbt builds the marts into `p2d_dev` (your own tests) and `p2d_prod` (what Looker Studio reads). Two robot accounts are created now: one that runs dbt for production, and one that lets Looker Studio read the marts. Neither gets a downloadable key file. You "borrow" the dbt robot with your own Google login instead. API keys go into Secret Manager, stored in Sydney only. On your laptop they stay in `.env`. A monthly budget emails you at 50%, 90% and 100%. A daily BigQuery query cap and a per-query cap stop a runaway bill. Before any real data arrives, we prove the whole path on the fake data: dbt on BigQuery gives the same A$106,048 / 1,875 funded as on your laptop, and Looker Studio shows it from the Sydney marts. Expected running cost is a few dollars a month until real data flows. The budget is there to catch mistakes.

## Open questions for David (please answer before I build)

1. **Is there a Google Workspace or Cloud organisation for Paytime?** Run `gcloud organizations list`. If one shows, we can block key files and non-Sydney locations for the whole project (section 8, block 11). Looker Studio's service-account login also needs Workspace (check). If none shows, we skip those and rely on care.
2. **New project or an existing one?** I suggest a new project, e.g. `p2d-growth`. The ID can't be changed later.
3. **One project for dev and prod, or two?** I recommend one project, with dev and prod as separate datasets. It is simpler to run and bill. Two projects give harder separation but double the setup.
4. **Budget amount.** I suggest A$50 a month. Is your billing account in AUD? The budget must use the same currency.
5. **Looker Studio data location** (section 9). Looker Studio can't be pinned to Sydney and may cache query results outside Australia. My recommendation is option A: allow it, but only for aggregate marts with no borrower rows. Please decide, ideally with Paytime's privacy officer.
6. **Fake data in prod, once.** May I build `p2d_prod` from the fake data, so you can check Looker Studio against the expected figures? The first real build overwrites every table. Until then the dashboards show fake numbers.
7. **A second admin.** Who else should be an Owner of the project, so you aren't the only person who can get in?
8. **How long to keep raw history?** I propose 14 months for GA4 and 16 months for Search Console (their own limits), and no auto-delete for ad, Singular and app-store data. The loan ledger landing needs Paytime's record-retention rule; we set it in step 6.
9. **Where scheduled jobs run later.** I recommend Cloud Run jobs in Sydney (no key files). GitHub Actions is the alternative, once the GitHub repo exists. We can decide in step 5.

## 1. Datasets (all `australia-southeast1`)

Dataset names match the `schema:` names in `models/staging/_sources.yml`, so dbt finds them without code changes.

| Dataset | What lands there | Created by | Expiry |
|---|---|---|---|
| `google_ads` | Google Ads BigQuery transfer | us, now | none |
| `facebook_ads`, `tiktok_ads`, `snapchat_ads`, `apple_search_ads` | Fivetran syncs | us, now. Pre-creating them guarantees Sydney. | none |
| `affiliates`, `seo_cost` | Monthly hand uploads | us, now | none |
| `singular` | Singular events (step 6) | us, now | none |
| `loan_ledger` | Daily ledger export (step 6) | us, now | set in step 6 (question 8) |
| `app_store`, `google_play` | Our Python connectors (step 5) | us, now | none |
| `searchconsole` | Search Console bulk export | the export, in step 5. Choose Sydney when you turn it on (check Sydney is offered). | 16 months per partition |
| `analytics_<property id>` | GA4 export | the GA4 link, in step 5. Choose Sydney. | 14 months per daily table |
| `p2d_dev` | Your dbt test builds | us, now | tables delete after 30 days unused |
| `p2d_prod` | Production marts (Looker Studio reads these) | us, now | none (dbt rebuilds them) |
| `fx_<source>` (13 of them) | Fake fixture data, for the BigQuery checks | the fixture loader | tables delete after 7 days |

dbt puts staging views and mart tables in the same dataset (`p2d_dev` or `p2d_prod`). That is fine: the Looker Studio robot can read `p2d_prod`, but a staging view also needs access to its landing dataset, which that robot doesn't have. So in practice it can only read the mart tables and seeds. Every mart is checked by an existing dbt test to hold no personal field.

## 2. dbt targets

| Target | Engine | Who it runs as | Writes to | Reads from |
|---|---|---|---|---|
| `local` (default, unchanged) | DuckDB | nobody, no network | `target/p2d_local.duckdb` | fixture CSVs |
| `dev` | BigQuery | you (your gcloud login) | `p2d_dev` | `fx_*` now; real landing datasets later |
| `prod` (new) | BigQuery | you, borrowing the `p2d-dbt` robot | `p2d_prod` | same as dev |

- A new setting, `P2D_LANDING_PREFIX`, decides where sources are read. `fx_` means the fake data in BigQuery. Blank means the real landing datasets. Locally it does nothing.
  - Shortcut: one prefix covers all sources. Step 5 decides how to switch one source at a time.
- Both BigQuery targets get `maximum_bytes_billed: 10000000000`, which refuses any single query that would scan more than 10 GB.
- dbt doesn't read `.env` by itself. From now on, every dbt command is `uv run --env-file .env dbt ...`. `.env` also carries `DBT_PROFILES_DIR=.`, so you no longer type it.

## 3. Robot accounts (service accounts) and their roles

"Project" means the role applies to the whole project. "Dataset" means it applies only to the named datasets. We use dataset-level wherever BigQuery allows it.

| Robot | Job | Project roles | Dataset roles | Secrets it can read | Created in |
|---|---|---|---|---|---|
| `p2d-dbt` | Runs dbt for prod | `roles/bigquery.jobUser` | `roles/bigquery.dataViewer` on every landing and `fx_*` dataset; `roles/bigquery.dataEditor` on `p2d_prod` | none | **step 4** |
| `p2d-looker` | Looker Studio reads marts | `roles/bigquery.jobUser` | `roles/bigquery.dataViewer` on `p2d_prod` only | none | **step 4** |
| `p2d-ingest` | Our Python connectors: App Store, Play, Singular, uploads | `roles/bigquery.jobUser` | `roles/bigquery.dataEditor` on `app_store`, `google_play`, `singular`, `affiliates`, `seo_cost` | only its own keys | step 5 |
| `p2d-ledger` | Loads the loan-ledger export | `roles/bigquery.jobUser` | `roles/bigquery.dataEditor` on `loan_ledger` only | the export location, if secret | step 6 |
| `p2d-ai` | Monday report and creative tags | `roles/bigquery.jobUser` | `roles/bigquery.dataViewer` on `p2d_prod`; `roles/bigquery.dataEditor` on a new `p2d_ai` dataset | `ANTHROPIC_API_KEY` only | step 9 |

Accounts run by Google or a vendor, not by us. We only grant them access, each in its own step:

| Who | Grant | Step |
|---|---|---|
| Search Console export (`search-console-data-export@system.gserviceaccount.com`) | `roles/bigquery.jobUser` and `roles/bigquery.dataEditor` at project level, as Google's setup page requires | 5 |
| GA4 export | The GA4 link adds its own Google account when you create it (check which role it adds) | 5 |
| Google Ads transfer | Runs as the person who sets it up, or a robot if Google Ads transfers allow it (check) | 7 |
| Fivetran | Fivetran shows its robot's email when you add the BigQuery destination. Grant it `roles/bigquery.jobUser` at project level and `roles/bigquery.dataEditor` on its four datasets. Set Fivetran's processing location to Australia (check it is offered on the free plan). | 7 |

The project roles are only "may run queries" (`jobUser`). Which data each robot can see is set per dataset.

## 4. Why no downloaded key files

A service-account key is a JSON file that works forever for anyone who has it. Keys get lost in laptops, emails, chat and git. Google's own advice is to avoid them. Instead:

- **On your laptop:** dbt logs in as you, then "impersonates" `p2d-dbt`. Google hands out a token that lasts one hour. It is tied to your login and two-step verification, and the audit log shows that you used it.
- **Scheduled jobs (later):** a Cloud Run job runs *as* the robot and gets short-lived tokens automatically. No file exists. GitHub Actions can do the same with "workload identity federation".
- **Looker Studio:** uses its own Google-run service agent to borrow `p2d-looker`. No file.
- If there is an organisation (question 1), we switch on the rule that blocks key creation entirely.

## 5. Secret Manager layout

- **One secret per key, named exactly like its `.env` variable**, e.g. `META_SYSTEM_USER_TOKEN`. The code reads environment variables in both places. On your laptop, `uv run --env-file .env` fills them from `.env`. On Cloud Run, the job maps each secret to the same-named variable. So no code needs to know about Secret Manager.
- **Stored in Sydney only** (`--replication-policy=user-managed --locations=australia-southeast1`).
- **Access is granted per secret, to one robot.** No robot gets project-wide secret access.
- **Only real secrets go in.** Account IDs, customer IDs and dataset names are settings, not secrets. They stay as plain variables.

| Secret | Read by | Value added in |
|---|---|---|
| `GOOGLE_ADS_DEVELOPER_TOKEN` | send-back job (robot named in step 8) | step 7/8 |
| `META_SYSTEM_USER_TOKEN` | send-back job | step 8 (Fivetran keeps its own login for reporting) |
| `TIKTOK_ACCESS_TOKEN` | send-back job | step 8 |
| `SNAP_CLIENT_SECRET` | send-back job | step 8 |
| `APPLE_SEARCH_ADS_PRIVATE_KEY` (new; the .p8/PEM file) | `p2d-ingest`, only if we build the connector in Python | step 7 |
| `APP_STORE_CONNECT_PRIVATE_KEY` (new; the .p8 file) | `p2d-ingest` | step 5 |
| `SINGULAR_API_KEY` | `p2d-ingest` | step 6 |
| `HUBSPOT_PRIVATE_APP_TOKEN` | later lifecycle job | step 14 |
| `ANTHROPIC_API_KEY` | `p2d-ai` | step 9 |

In step 4 we create these as **empty containers**, which cost nothing. You can then add each value the day it arrives. Grants are added when the robot that reads it exists.

## 6. Expiry and cost guardrails

| Guardrail | Setting | Why |
|---|---|---|
| Billing budget | A$50/month (question 4), emails at 50%, 90%, 100% and forecast 100% | A budget **only warns; it does not stop spending.** The caps below do the stopping. |
| BigQuery daily query cap, whole project | 200 GiB a day | Stops a runaway dashboard or loop. Our data is megabytes to a few GB, so normal use is far below this. At on-demand prices (check the Sydney price) the worst day costs a few dollars. |
| BigQuery daily query cap, per user | 100 GiB a day | Same, per person or robot |
| dbt per-query cap | 10 GB (`maximum_bytes_billed`) | One bad model can't scan a fortune |
| `p2d_dev` default table expiry | 30 days | Old test tables clean themselves up |
| `fx_*` default table expiry | 7 days | Fake data disappears by itself |
| Search Console partition expiry | 487 days (16 months) | Matches Search Console's own history. Keeps storage flat. |
| GA4 daily-table expiry | 425 days (14 months) | Matches GA4's longest retention setting. Limits how long visitor-level web data is kept. |
| Ad, Singular, app-store landing | no expiry | Cohorts and the budget planner need history. The data is small. |
| `p2d_prod` | no expiry | dbt rebuilds it every run |
| Looker Studio data freshness | 12 hours | Data changes daily. Fewer refreshes means fewer queries. |

Storage at our size is cents a month. BigQuery has a free tier (check that it applies in Sydney: 10 GiB storage and 1 TiB of queries a month).

## 7. Things to check in the repo before you run anything

- dbt SQL has only ever run on DuckDB. The CHANGELOG notes it hasn't been compiled for BigQuery yet. The checks in block 12 find any DuckDB-only syntax.
- `tests/dbt/assert_money_view_matches_mockup.sql` uses DuckDB's `values (...)` list, which BigQuery doesn't support. The build rewrites it as `select ... union all select ...`, which works on both.

## 8. The runbook (run in this order)

Each block says whether it **costs money**. "No" means free. "Tiny" means cents. Commands run in a terminal in the repo folder. Lines starting with `#` are notes. Replace placeholder values in block 0 only. Every later block uses the variables set there, so keep the same terminal open, or re-run block 0.

### Block 0. Set up your terminal (costs money: no)

```bash
export PROJECT_ID=p2d-growth                 # your choice (question 2): lowercase, 6–30 characters, permanent
export REGION=australia-southeast1
export BILLING_ACCOUNT=XXXXXX-XXXXXX-XXXXXX  # Console → Billing → Account management
export ME=your.name@yourcompany.com.au       # the Google login you use for Cloud
gcloud auth login                            # opens a browser
gcloud auth application-default login        # the login dbt uses
gcloud organizations list                    # question 1: note the ID if one shows
export DBT_SA="p2d-dbt@$PROJECT_ID.iam.gserviceaccount.com"        # robots made in block 6
export LOOKER_SA="p2d-looker@$PROJECT_ID.iam.gserviceaccount.com"
grant() {  # grant ROLE DATASET MEMBER: dataset-level access (used in blocks 8 and 12)
  bq query --location="$REGION" --nouse_legacy_sql \
    "GRANT \`$1\` ON SCHEMA \`$PROJECT_ID.$2\` TO \"$3\""
}
```

### Block 1. Create the project and turn on billing (costs money: from here on, as you use things)

```bash
gcloud projects create "$PROJECT_ID" --name="Paid2Day growth"
# If block 0 showed an organisation, add:  --organization=ORG_ID
gcloud billing projects link "$PROJECT_ID" --billing-account="$BILLING_ACCOUNT"
gcloud config set project "$PROJECT_ID"
```

Console alternative: **Console → project picker → New project**, then **Billing → Link a billing account**.

### Block 2. Turn on the services we use (costs money: no)

```bash
gcloud services enable \
  bigquery.googleapis.com \
  bigquerydatatransfer.googleapis.com \
  secretmanager.googleapis.com \
  iamcredentials.googleapis.com \
  billingbudgets.googleapis.com \
  cloudresourcemanager.googleapis.com
```

### Block 3. Budget and alerts (costs money: no). Do this straight after billing.

```bash
gcloud billing budgets create \
  --billing-account="$BILLING_ACCOUNT" \
  --display-name="Paid2Day growth monthly" \
  --budget-amount=50AUD \
  --filter-projects="projects/$PROJECT_ID" \
  --threshold-rule=percent=0.5 \
  --threshold-rule=percent=0.9 \
  --threshold-rule=percent=1.0 \
  --threshold-rule=percent=1.0,basis=forecasted-spend
# The currency must match the billing account (check: AUD).
```

Console is just as easy: **Billing → Budgets & alerts → Create budget**. Scope it to this project, set A$50, and add the four thresholds above. Alerts email the billing account's admins. Make sure you are one of them.

### Block 4. BigQuery daily query caps (costs money: no). Easier in the Console.

1. **Console → IAM & Admin → Quotas & system limits** (check the menu name).
2. Filter: service **BigQuery API**, name **Query usage per day**. Tick it, then **Edit**, and set **204800** (MiB, which is 200 GiB).
3. Filter **Query usage per user per day**. Tick it, then **Edit**, and set **102400** (100 GiB).

The command-line route uses `gcloud beta quotas preferences create`. Its quota IDs change, so use the Console (check).

### Block 5. Create the datasets in Sydney (costs money: no, while empty)

```bash
for ds in google_ads facebook_ads tiktok_ads snapchat_ads apple_search_ads \
          affiliates seo_cost singular loan_ledger app_store google_play p2d_prod; do
  bq --location="$REGION" mk --dataset "$PROJECT_ID:$ds"
done
bq --location="$REGION" mk --dataset --default_table_expiration=2592000 "$PROJECT_ID:p2d_dev"   # 30 days
bq ls --format=pretty "$PROJECT_ID:"                                                           # check
```

Check: `bq show "$PROJECT_ID:p2d_prod"` should say `Location: australia-southeast1`. `searchconsole` and the GA4 dataset are created in step 5, by their exports. The `fx_*` datasets are created in block 12, by the fixture loader.

### Block 6. Create the two robots (costs money: no)

```bash
gcloud iam service-accounts create p2d-dbt    --display-name="dbt runner (prod marts)"
gcloud iam service-accounts create p2d-looker --display-name="Looker Studio reader (prod marts)"
```

### Block 7. Let the robots run queries (costs money: no)

```bash
for sa in "$DBT_SA" "$LOOKER_SA"; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" \
    --member="serviceAccount:$sa" --role=roles/bigquery.jobUser --condition=None
done
```

### Block 8. Dataset-level access (costs money: no)

This uses BigQuery's `GRANT` statement, which works per dataset.

```bash
for ds in google_ads facebook_ads tiktok_ads snapchat_ads apple_search_ads \
          affiliates seo_cost singular loan_ledger app_store google_play; do
  grant roles/bigquery.dataViewer "$ds" "serviceAccount:$DBT_SA"
done
grant roles/bigquery.dataEditor p2d_prod "serviceAccount:$DBT_SA"
grant roles/bigquery.dataViewer p2d_prod "serviceAccount:$LOOKER_SA"
```

Console alternative: **BigQuery → click the dataset → Sharing → Permissions → Add principal**.

### Block 9. Let yourself borrow the dbt robot (costs money: no)

```bash
gcloud iam service-accounts add-iam-policy-binding "$DBT_SA" \
  --member="user:$ME" --role=roles/iam.serviceAccountTokenCreator
```

### Block 10. Secret Manager containers, Sydney only (costs money: no while empty; tiny once values are added, check current price)

```bash
for s in GOOGLE_ADS_DEVELOPER_TOKEN META_SYSTEM_USER_TOKEN TIKTOK_ACCESS_TOKEN SNAP_CLIENT_SECRET \
         APPLE_SEARCH_ADS_PRIVATE_KEY APP_STORE_CONNECT_PRIVATE_KEY SINGULAR_API_KEY \
         HUBSPOT_PRIVATE_APP_TOKEN ANTHROPIC_API_KEY; do
  gcloud secrets create "$s" --replication-policy=user-managed --locations="$REGION"
done
```

When a key arrives, add it **without it showing on screen or in your shell history**:

```bash
read -rs VALUE                       # paste the key, press Enter (nothing shows)
printf '%s' "$VALUE" | gcloud secrets versions add META_SYSTEM_USER_TOKEN --data-file=-
unset VALUE
# For a .p8 file:  gcloud secrets versions add APP_STORE_CONNECT_PRIVATE_KEY --data-file=AuthKey_XXXX.p8
```

Each later step grants one robot access to one secret:

```bash
gcloud secrets add-iam-policy-binding SINGULAR_API_KEY \
  --member="serviceAccount:p2d-ingest@$PROJECT_ID.iam.gserviceaccount.com" \
  --role=roles/secretmanager.secretAccessor
```

### Block 11. Only if you have an organisation: lock it down (costs money: no)

These need the Organization Policy Administrator role (check).

```bash
# No downloadable robot keys, ever:
gcloud resource-manager org-policies enable-enforce iam.disableServiceAccountKeyCreation --project="$PROJECT_ID"
# New resources only in Australian regions (check the value-group name):
gcloud resource-manager org-policies allow gcp.resourceLocations in:australia-locations --project="$PROJECT_ID"
```

Newer organisations already block key creation by default (check: **Console → IAM & Admin → Organization policies**).

### Block 12. Prove dbt works on BigQuery, on fake data (costs money: tiny, about 11 MB stored; queries within the free tier)

Add these lines to your `.env` (the build adds them to `.env.example`):

```
GCP_PROJECT_ID=p2d-growth
DBT_PROFILES_DIR=.
DBT_DATASET=p2d_dev
DBT_PROD_SERVICE_ACCOUNT=p2d-dbt@p2d-growth.iam.gserviceaccount.com
P2D_LANDING_PREFIX=fx_
```

Then, one at a time:

```bash
# 1. Login and settings check. Connects, writes nothing.
uv run --env-file .env dbt debug --target dev

# 2. Compile for BigQuery. Writes no tables. Catches DuckDB-only SQL.
uv run --env-file .env dbt compile --target dev

# 3. Put the fake data into BigQuery: fx_* datasets in Sydney, tables delete after 7 days.
uv run python -m fixtures.generate
uv run --env-file .env python -m fixtures.load_bq --dry-run   # prints what it would load; connects to nothing
uv run --env-file .env python -m fixtures.load_bq             # loads 27 tables

# 4. Let the dbt robot read the fake data (needed for step 7 of this block):
for src in google_ads facebook_ads tiktok_ads snapchat_ads apple_search_ads affiliates singular \
           loan_ledger searchconsole ga4 app_store google_play seo_cost; do
  grant roles/bigquery.dataViewer "fx_$src" "serviceAccount:$DBT_SA"
done

# 5. Dry run: builds every model into p2d_dev with zero rows read (dbt's --empty).
#    The mockup-figures test is skipped here because empty tables can't match it.
uv run --env-file .env dbt build --target dev --empty --exclude assert_money_view_matches_mockup

# 6. Full build on fake data into p2d_dev. Every test should pass, as on your laptop.
uv run --env-file .env dbt build --target dev

# 7. Same again for prod, running as the p2d-dbt robot (question 6).
uv run --env-file .env dbt build --target prod
```

Step 5 is the "read-only" dry run. It reads no data and writes only empty tables into `p2d_dev`. It needs the `fx_*` tables to exist, because BigQuery refuses to create a view over a table that isn't there.

If step 6 fails, send me the error. It will be BigQuery-specific SQL, and I fix it in the repo.

### Block 13. Looker Studio (costs money: no). See section 9.

### Block 14. When real data arrives (step 5 onwards)

Set `P2D_LANDING_PREFIX=` (blank) in `.env` and rebuild. The `fx_*` tables delete themselves after 7 days. To remove the empty datasets too: `bq rm -r -f -d "$PROJECT_ID:fx_google_ads"`, and so on. This deletes fake data only.

## 9. Looker Studio

### Moving the five file sources to BigQuery

The five data sources in `docs/looker-studio.md` are `mart_money_view`, `mart_funnel`, `mart_organic_daily`, `mart_seo_pages` and `mart_blended_cac`. Each moves to the table of the same name in `p2d_prod`. Column names are identical.

1. **Let Looker Studio borrow `p2d-looker`.** Find your Looker Studio service agent's email on Looker Studio's "service agent" help page (check the link). Then:
   ```bash
   gcloud iam service-accounts add-iam-policy-binding "$LOOKER_SA" \
     --member="serviceAccount:LOOKER_STUDIO_SERVICE_AGENT_EMAIL" \
     --role=roles/iam.serviceAccountTokenCreator
   ```
   This needs a Workspace or Cloud Identity account (check). Without one, use **Owner's credentials** instead. It works, but the data source then reads as you.
2. For each mart: **Create → Data source → BigQuery → My projects → `p2d-growth` → `p2d_prod` → `mart_…` → Connect**.
3. In the data source: **Data credentials → Service account → `p2d-looker@…`**. Set **Data freshness → 12 hours**.
4. Set field types and re-add the calculated fields from the table in `docs/looker-studio.md`. Calculated fields belong to a data source, so they don't carry over from the file version.
5. In the report: **Resource → Manage added data sources**, then swap each file source for its BigQuery twin (check the exact menu; Looker Studio calls it replacing a data source). Charts keep working because the field names match.
6. Check every page against the expected figures in `docs/looker-studio.md` (prod holds the fake build from block 12).
7. Remove the old file-upload sources.

### The data-location decision (David decides)

BigQuery keeps the data in Sydney. But Looker Studio is a global service. When someone views a report, the query results it shows and caches may be processed or stored outside Australia. There is no setting to pin it to Sydney (check whether Looker Studio Pro changes this; I don't believe it does).

| Option | What it means | Cost | Risk |
|---|---|---|---|
| **A. Allow it, aggregates only (recommended)** | Looker Studio reads only `p2d_prod` marts. These are daily totals by channel, stage or page. A dbt test already blocks personal fields and borrower IDs in marts. Borrower-level screens (Journeys, step 17) never go to Looker Studio; they wait for the phase 2 web app hosted in Sydney. Write this down as a rule. | Free | Low. Totals by channel aren't personal information, so they aren't an overseas disclosure of personal data. Small persona groups are already hidden (rule 2). Confirm with Paytime's privacy officer. |
| B. Looker Studio for fake data only, until the web app | Keep the current screens on fake data. Real numbers wait for the Sydney-hosted web app (step 11). | Free now; brings web-app effort forward | Real dashboards are months later |
| C. Looker (the paid Google Cloud product), hosted in Sydney | Full data residency | Thousands of dollars a year (check) | Cost; heavier tool |
| D. A small self-hosted dashboard (e.g. Metabase) on Cloud Run in Sydney | Residency without Looker's price | Some dollars a month plus 2–4 engineer-days | We run and patch it |

**Recommendation: A.** The marts were designed for it: totals only, no personal fields, tested. It costs nothing and keeps the step 3 work. Revisit if a borrower-level screen is ever wanted in a dashboard.

## 10. Files the build would touch

| File | Change |
|---|---|
| `profiles.yml` | Add a `prod` target (oauth plus `impersonate_service_account` from `DBT_PROD_SERVICE_ACCOUNT`, dataset `p2d_prod`). Add `maximum_bytes_billed` to `dev` and `prod`. `local` stays the default. Still keyless and Sydney-only. |
| `.env.example` | Add `DBT_PROFILES_DIR=.`, `DBT_DATASET=p2d_dev`, `DBT_PROD_SERVICE_ACCOUNT=`, `P2D_LANDING_PREFIX=`, `APP_STORE_CONNECT_PRIVATE_KEY=`, `APPLE_SEARCH_ADS_PRIVATE_KEY=` |
| `models/staging/_sources.yml` | Each `schema:` becomes `"{{ env_var('P2D_LANDING_PREFIX', '') }}<name>"`. No change locally. |
| `tests/dbt/assert_money_view_matches_mockup.sql` | Replace DuckDB `values` with `union all`, so it runs on BigQuery too |
| `fixtures/load_bq.py` (new, about 40 lines) | Reads `meta.external_location` from `_sources.yml` and loads each fixture CSV into `fx_<schema>.<table>` in Sydney, with a 7-day expiry. `--dry-run` prints the plan and connects to nothing. Uses the BigQuery library dbt already installs. |
| `README.md` | Local setup uses `uv run --env-file .env dbt ...` |
| `docs/google-cloud.md` (new) | The runbook from section 8, kept as the lasting reference |
| `docs/looker-studio.md` | Replace "File upload" with the BigQuery steps from section 9, plus the data-location decision once made |
| `docs/CHANGELOG.md` | Step 4 entry |
| `PROMPTS.md` | Tick step 4 once you've run it |
| CI | **None.** There's no CI yet (no GitHub remote). When it comes, CI runs the `local` target only and never holds Google Cloud credentials. |
| `app/looker/export.py` | Unchanged. It stays as the laptop-only path. |

## 11. Tests the build adds (none connect to anything)

- `tests/test_secrets_hygiene.py`, extended:
  - Every BigQuery target is in `australia-southeast1`, has `maximum_bytes_billed`, and has no `keyfile`.
  - `prod` uses `impersonate_service_account`.
  - The new `.env.example` defaults are allowed, and everything else stays empty.
- `tests/test_gcp_setup.py` (new):
  - Every source `schema` in `_sources.yml` has a matching dataset in the `docs/google-cloud.md` runbook, or is marked as created by its export.
  - Every `bq mk` line in the runbook carries `--location="$REGION"`, and every `gcloud secrets create` has `--locations`.
  - The fixture loader's dry-run plan covers every source table, points at files that exist, and targets `fx_` datasets only. The BigQuery client is stubbed to fail if anything tries to connect.
  - `dbt parse --target dev` and `--target prod` succeed with dummy settings. `parse` doesn't connect.
- The existing `tests/test_dbt_build.py` keeps the rewritten mockup test passing on DuckDB.

## 12. Not in this step

- Scheduling dbt and connectors (question 9). In step 4 you run prod by hand.
- Turning on the Search Console and GA4 exports (step 5), Fivetran and the Google Ads transfer (step 7). The grants are listed in section 3 so each step is a copy-paste.
- Creating `p2d-ingest`, `p2d-ledger` and `p2d-ai`. Each is created in the step that first needs it.
- BI Engine, reservations, physical-storage billing: not worth it at our size.
