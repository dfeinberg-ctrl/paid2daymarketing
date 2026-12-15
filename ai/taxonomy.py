"""The creative tag list (docs/01-mvp-spec.md, "AI layer"): seeds/creative_taxonomy.csv, which
dbt also loads so the marts carry the labels. One value per group per creative; the tagger may
only use these, and the fixtures and tests use the same list.
"""

import csv
from pathlib import Path

SEED = Path(__file__).resolve().parent.parent / "seeds/creative_taxonomy.csv"

TAXONOMY: dict[str, dict[str, str]] = {}
with SEED.open() as f:
    for r in csv.DictReader(f):
        TAXONOMY.setdefault(r["tag_group"], {})[r["tag"]] = r["label"]
