"""dbt builds every model and passes every dbt test on the fixtures, locally in DuckDB.

Runs `dbt build --target local`: never connects to BigQuery or anything else.
"""

import os
import subprocess
from pathlib import Path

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
