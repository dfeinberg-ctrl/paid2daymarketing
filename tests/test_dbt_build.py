"""dbt builds every model and passes every dbt test on the fixtures, locally in DuckDB.

Runs `dbt build --target local`: never connects to BigQuery or anything else.
"""

import os
import subprocess
from pathlib import Path

from app.looker import export
from fixtures import generate

ROOT = Path(__file__).resolve().parent.parent


def test_every_mart_is_in_the_personal_fields_test():
    marts = {p.stem for p in (ROOT / "models/marts").glob("mart_*.sql")}
    hints = (ROOT / "tests/dbt/assert_no_personal_fields_in_marts.sql").read_text()
    missing = [m for m in marts if f"ref('{m}')" not in hints]
    assert not missing, f"add a depends_on line for {missing}"


def test_dbt_build_passes_on_fixtures():
    generate.write(generate.build())
    env = {**os.environ, "DBT_PROFILES_DIR": str(ROOT)}
    r = subprocess.run(
        ["dbt", "build", "--target", "local"], cwd=ROOT, env=env, capture_output=True, text=True
    )
    assert r.returncode == 0, r.stdout[-4000:]

    # The Looker Studio export reads what dbt just built.
    paths = export.export()
    assert [p.stem for p in paths] == export.MARTS
    header = paths[0].read_text().splitlines()[0].split(",")
    assert {"date_day", "channel", "spend", "funded", "net_value_90d"} <= set(header)
    # The exported CSV, not just the mart, must add up to the mockup's paid totals.
    import duckdb

    spend, funded, fees = (
        duckdb.connect()
        .execute(
            "select round(sum(spend), 2), sum(funded), round(sum(fees), 2) "
            "from read_csv(?) where is_paid and date_day >= '2026-11-01'",
            [str(paths[0])],
        )
        .fetchone()
    )
    assert (spend, funded, fees) == (106048, 1875, 48750)
    # The organic split is modelled, so totals can't catch a skewed split: pin SEO cost per
    # SEO-funded borrower on the fixtures (docs/looker-studio.md). Re-baseline with real data.
    organic = next(p for p in paths if p.stem == "mart_organic_daily")
    (seo_cac,) = (
        duckdb.connect()
        .execute(
            "select round(sum(cost) / sum(funded), 2) from read_csv(?) "
            "where source = 'seo_web' and date_day >= '2026-11-01'",
            [str(organic)],
        )
        .fetchone()
    )
    assert seo_cac == 71.89

    # August is 90+ days old by the ledger's as-of date: every paid day there is mature and
    # has a 90-day return, and the organic split recovers August's own mix.
    con = duckdb.connect(str(export.DB), read_only=True)
    (immature, ret) = con.execute(
        "select count(*) filter (where not is_90d_mature), "
        "sum(net_value_90d) / sum(spend) from mart_money_view "
        "where is_paid and date_day < '2026-09-01'"
    ).fetchone()
    assert immature == 0 and ret is not None and ret > 0
    split = dict(
        con.execute(
            "select source, round(sum(installs)) from mart_organic_daily "
            "where date_day < '2026-09-01' group by 1"
        ).fetchall()
    )
    assert split == {k: n for k, (n, _) in generate.ORGANIC_AUGUST.items()}
    con.close()

    # Rule 4 by value, not just column name: no mart text value looks like an email or an
    # Australian phone number, whatever the column is called.
    con = duckdb.connect(str(export.DB), read_only=True)
    text_cols = con.execute(
        "select table_name, column_name from information_schema.columns "
        "where table_name like 'mart_%' and data_type = 'VARCHAR'"
    ).fetchall()
    assert text_cols
    for table, col in text_cols:
        (hits,) = con.execute(
            f'select count(*) from main."{table}" '  # noqa: S608 (names from the catalog)
            f'where regexp_matches("{col}", ?) or regexp_matches("{col}", ?)',
            [r"[^@\s]+@[^@\s]+\.[a-z]{2,}", r"(\+?61|\b0)4\d{2} ?\d{3} ?\d{3}"],
        ).fetchone()
        assert hits == 0, f"{table}.{col} holds {hits} values that look like an email or phone"
    con.close()
