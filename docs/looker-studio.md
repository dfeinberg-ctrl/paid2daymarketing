# Looker Studio: the first three screens (step 3)

Three read-only pages on the fake data: **Money view**, **Funnel** and **SEO & organic**. They match `docs/mockup/Main.dc.html`, `Funnel.dc.html` and the screen described in `docs/03-seo-organic.md`.

## 1. Make the data files

```bash
uv run python -m fixtures.generate         # fake data
DBT_PROFILES_DIR=. uv run dbt build         # marts into target/p2d_local.duckdb
uv run python -m app.looker.export         # target/looker/*.csv
```

This writes five CSVs: `mart_money_view`, `mart_funnel`, `mart_organic_daily`, `mart_seo_pages`, `mart_blended_cac`.

**Data location.** File uploads are stored by Google and can't be pinned to Sydney. That's fine for fake data. Before real data goes in (step 4), each data source moves to the BigQuery mart of the same name in `australia-southeast1`. The column names stay the same, so the charts don't need rebuilding. Looker Studio may still cache query results outside Australia, so decide on that before real borrower data reaches it.

## 2. Add the data sources

In Looker Studio, go to **Create → Data source → File Upload** and upload each CSV as its own data source, named after the file. Check these field types:
- `date_day`: Date (YYYYMMDD). Set the report's default date range to *Custom: 1–30 Nov 2026*.
- Money columns (`spend`, `fees*`, `net_value*`, `cost`, `seo_cost`, `paid_spend`): Currency (AUD).
- `is_paid`, `is_90d_mature`: Boolean.

Add these **calculated fields**. Ratios are computed here, never summed. The marts hold plain totals only.

| Data source | Field | Formula |
|---|---|---|
| mart_money_view | Cost per funded | `SUM(spend) / SUM(funded)` |
| mart_money_view | 90-day return per A$1 | `SUM(net_value_90d) / SUM(CASE WHEN is_90d_mature THEN spend END)` (net value, rule 8; only days 90+ days old) |
| mart_money_view | Payback months | `SUM(spend) / SUM(funded) / 11.67` |
| mart_money_view | Status | `CASE WHEN SUM(spend)/SUM(funded) <= 59.67 THEN "Within" WHEN SUM(spend)/SUM(funded) <= 59.67*1.25 THEN "Up to 25% over" ELSE "Over" END` |
| mart_funnel | Step rate | `SUM(people) / SUM(previous_stage_people)` |
| mart_funnel | Share of clicks | `SUM(people) / SUM(clicks)` |
| mart_blended_cac | Paid CAC | `SUM(paid_spend) / SUM(paid_funded)` |
| mart_blended_cac | Blended CAC | `(SUM(paid_spend) + SUM(seo_cost)) / (SUM(paid_funded) + SUM(organic_funded))` |
| mart_organic_daily | Cost per funded | `SUM(cost) / SUM(funded)` |

The 11.67 and 59.67 figures are `monthly_fees_per_funded` and `media_cac_allowance` in `dbt_project.yml`. Update them in both places if they change.

## 3. Page: Money view

- **Filter controls:** date range; drop-down on `channel_name`.
- **Scorecards** (filter `is_paid = true`): Media spend `SUM(spend)`, Funded `SUM(funded)`, Cost per funded, Fees to date `SUM(fees)` (label it "Fees to date from borrowers funded in period": it grows as they borrow again, so it won't match finance's monthly fee income), Payback months.
- **Table** by `channel_name`, sorted by `sort_order`, with no filter so the Organic row shows: Spend, Downloads, Signed up, Funded, Cost per funded, Fees, 90-day return per A$1, Payback months, Status. Turn on the summary row.
- **Bar chart:** Cost per funded by `channel_name` (filter `is_paid = true`), with a reference line at 59.67 labelled "Media allowance".
- **Scorecard:** Blended CAC, from mart_blended_cac.

**Expected on the fake data:** A$106,048 spend, 1,875 funded, A$56.56 cost per funded, A$48,750 fees, 4.8 months payback, blended CAC A$48.69. Channel rows match Main.dc.html. Return per A$1 shows **null** ("not yet"): no November borrower is 90 days old yet. Set the field's "Missing data" display to *not yet*. The fake data also has an August 2026 month (same paid totals, its own organic mix). Set the date range to *1–31 Aug 2026* to see mature 90-day figures: return per A$1 on the paid channels is A$0.35.

## 4. Page: Funnel

- **Filter control:** drop-down on `channel_name`.
- **Table** by `stage_order` and `stage_label`: People `SUM(people)`, Share of clicks (as a bar), Step rate, `benchmark_low`, `benchmark_high`. Set the benchmark columns to *Min*, not Sum, since they repeat on every row.
- **Pivot table:** rows `channel_name`, columns `stage_label`, value Step rate. This gives the "Drop-off by channel" view.
- **Expected, with the channel filter set to the seven paid channels** (as in Funnel.dc.html): 53,358 clicks → 12,017 downloads → 6,482 signed up → 4,213 bank connected → 1,875 funded. Bank connected step 65.0%. With no filter, organic and Other are included too (15,120 installs, 2,299 funded).
- **Other (unmapped partner):** installs from an ad network the channel mapping doesn't know show here instead of disappearing. The fake data has 3, from "NewNetwork". On real data, any row here means a partner needs adding to `stg_singular__events`.

## 5. Page: SEO & organic

- **Scorecards** (mart_blended_cac): Paid CAC, Blended CAC, Organic funded `SUM(organic_funded)`.
- **Bar chart** (mart_organic_daily): `SUM(installs)` and `SUM(funded)` by `source`.
- **Scorecard** (mart_organic_daily, filter `source = seo_web`): SEO cost per funded. **Expected: A$71.89.**
- **Table** (mart_seo_pages): set `month_start` as the date-range dimension so the page's date control filters it. Columns `landing_page`, `query_group`, clicks, store clicks, installs, funded, fees, sorted by funded descending. Rows with `is_modelled = true` are an estimated split, so label them "modelled".
- **Time series** (mart_blended_cac): `paid_funded` and `organic_funded` by day.

Not built yet: brand search trend against paid spend. That needs real Search Console data by day (step 5).

## 6. Check it

Compare each page's scorecards with the expected figures above. A mismatch usually means a ratio was summed instead of calculated, or the date range isn't the full month.
