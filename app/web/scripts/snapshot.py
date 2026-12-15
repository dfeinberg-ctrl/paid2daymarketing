"""Copy only the mart_* and ai_* tables and two seeds into app/web/data/marts.duckdb.

The deployed app ships this file, so no staging table (even fake borrower rows) leaves the Mac.
Run from the repo root after `dbt build`:  uv run python app/web/scripts/snapshot.py
"""

from pathlib import Path

import duckdb

ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / "target" / "p2d_local.duckdb"
OUT = ROOT / "app" / "web" / "data" / "marts.duckdb"

OUT.parent.mkdir(exist_ok=True)
OUT.unlink(missing_ok=True)
con = duckdb.connect(str(OUT))
con.execute(f"attach '{SRC}' as src (read_only)")
marts = [
    r[0]
    for r in con.execute(
        "select table_name from information_schema.tables "
        "where table_catalog = 'src' and (table_name like 'mart\\_%' escape '\\' "
        "or table_name like 'ai\\_%' escape '\\' "
        "or table_name in ('channels', 'funnel_benchmarks'))"
    ).fetchall()
]
if len(marts) < 3:
    raise SystemExit(f"no marts in {SRC}: run dbt build first")
for t in marts:
    # names come from information_schema, not user input
    con.execute(f"create table {t} as select * from src.{t}")  # noqa: S608
con.execute("detach src")
con.close()
print(f"{len(marts)} tables -> {OUT.relative_to(ROOT)}")
