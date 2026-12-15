# Paid2Day growth intelligence: web app (working example on fake data)

All 14 mockup screens plus SEO & organic. Screens marked **Sample** in the sidebar show the
mockup's sample figures until their PROMPTS.md step is built; the rest read the dbt marts.

Runs locally only. It reads `target/p2d_local.duckdb` read-only and connects to nothing else:
no sign-in, no hosting yet (step 11 adds Google sign-in, roles and Australian hosting).

```bash
# from the repo root: build the fake data and the marts
uv run python -m fixtures.generate
DBT_PROFILES_DIR=. uv run dbt build

# then the app
cd app/web
npm install
npm run dev          # http://localhost:3000
npm test             # checks the screens' figures against the marts
npm run typecheck
```

## Deploying to Vercel (fake data only)

Vercel serves `data/marts.duckdb`: a copy of only the `mart_*` tables and two reference seeds, with no
staging tables. Refresh it after `dbt build`, then commit it:

```bash
uv run python app/web/scripts/snapshot.py   # from the repo root
```

The Vercel project uses root directory `app/web` and runs its functions in Sydney (`vercel.json`). It is
protected by Vercel Authentication, so only members of the Vercel team can open it. Real data never goes
here: step 4 points `lib/db.ts` at BigQuery instead.

- `lib/db.ts`: the only data access. Step 4 swaps it for BigQuery; the marts keep their columns.
- `lib/queries/*.ts`: one file per live screen, SQL over the marts. Ratios are computed here, never summed.
- `lib/config.ts`: allowance, monthly fees and persona thresholds; a test keeps them equal to `dbt_project.yml`.
- `app/<screen>/page.tsx`: one route per screen. `?month=YYYY-MM` picks the month.
