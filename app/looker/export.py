"""Write the marts behind the Looker Studio screens to target/looker/*.csv.

Phase 1 stopgap: upload these to Looker Studio as file data sources. In step 4 each data
source is reconnected to the BigQuery mart of the same name; column names stay the same.
Reads the local DuckDB file built by `dbt build`, so run that first.
"""

from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[2]
DB = ROOT / "target/p2d_local.duckdb"
OUT = ROOT / "target/looker"
MARTS = [
    "mart_money_view",
    "mart_funnel",
    "mart_organic_daily",
    "mart_seo_pages",
    "mart_blended_cac",
]


def export(db: Path = DB, out: Path = OUT) -> list[Path]:
    out.mkdir(parents=True, exist_ok=True)
    con = duckdb.connect(str(db), read_only=True)
    paths = []
    for mart in MARTS:
        path = out / f"{mart}.csv"
        con.execute(f"copy (select * from main.{mart}) to '{path}' (header)")  # noqa: S608
        paths.append(path)
    con.close()
    return paths


if __name__ == "__main__":
    for p in export():
        print(p.relative_to(ROOT))
