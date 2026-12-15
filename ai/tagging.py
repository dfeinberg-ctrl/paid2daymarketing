"""Tag every creative with Claude: angle, persona, hook, format, length, tone (ai/taxonomy.py),
each with a confidence. Reviewers' corrections (source ai.tag_corrections) override these in
mart_creative_tags.

    uv run python -m ai.tagging --dry-run     # show exactly what would be sent; no API call
    uv run python -m ai.tagging               # call Claude, write fixtures/ai/creative_tags.csv

Only the ad's channel, name and text go to Claude. Videos are tagged from their script or
transcript (ad_text) in this version.
shortcut: writes the CSV the local dbt source reads; on BigQuery load it into p2d_ai.creative_tags
(step 7).
"""

import argparse
import csv
import json
import os
from datetime import UTC, datetime
from pathlib import Path

from ai import llm
from ai.taxonomy import TAXONOMY

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "fixtures/ai/creative_tags.csv"
DB = os.environ.get("P2D_DUCKDB_PATH", str(ROOT / "target/p2d_local.duckdb"))
FIELDS = ["ad_id", "channel", "tag_group", "tag", "confidence", "model", "tagged_at"]


def schema() -> dict:
    tag = {
        g: {
            "type": "object",
            "properties": {
                "tag": {"type": "string", "enum": list(v)},
                "confidence": {"type": "number"},
            },
            "required": ["tag", "confidence"],
            "additionalProperties": False,
        }
        for g, v in TAXONOMY.items()
    }
    item = {
        "type": "object",
        "properties": {"ad_id": {"type": "string"}, **tag},
        "required": ["ad_id", *TAXONOMY],
        "additionalProperties": False,
    }
    return {
        "type": "object",
        "properties": {"creatives": {"type": "array", "items": item}},
        "required": ["creatives"],
        "additionalProperties": False,
    }


def payload(creatives: list[dict]) -> list[dict]:
    """What leaves the building: ad id, channel, name and text. Nothing else."""
    return [{k: c.get(k) for k in ("ad_id", "channel", "ad_name", "ad_text")} for c in creatives]


def prompt(creatives: list[dict]) -> str:
    labels = {g: {k: v for k, v in vals.items()} for g, vals in TAXONOMY.items()}
    return (
        "You tag ads for Paid2Day, an Australian pay-advance app. For each creative pick one tag "
        "per group from the allowed values below, and a confidence from 0 to 1 (below 0.7 sends "
        "it to a person to check). Use 'none' or 'not_video' when nothing fits.\n\n"
        f"Allowed tags (slug: meaning):\n{json.dumps(labels, indent=1)}\n\n"
        f"Creatives:\n{json.dumps(payload(creatives), indent=1)}"
    )


def rows(result: dict, channels: dict[str, str], model: str = llm.MODEL) -> list[dict]:
    now = datetime.now(UTC).strftime("%Y-%m-%d %H:%M:%S")
    out = []
    for c in result["creatives"]:
        if c["ad_id"] not in channels:
            continue  # ignore an id Claude made up
        for g in TAXONOMY:
            t = c[g]
            if t["tag"] not in TAXONOMY[g]:
                raise ValueError(f"{c['ad_id']}: {g}={t['tag']} is not in the taxonomy")
            out.append(
                {
                    "ad_id": c["ad_id"],
                    "channel": channels[c["ad_id"]],
                    "tag_group": g,
                    "tag": t["tag"],
                    "confidence": f"{min(max(t['confidence'], 0), 1):.2f}",
                    "model": model,
                    "tagged_at": now,
                }
            )
    return out


def creatives(db: str) -> list[dict]:
    import duckdb

    with duckdb.connect(db, read_only=True) as con:
        cur = con.execute("select ad_id, channel, ad_name, ad_text from mart_creative_performance")
        cols = [d[0] for d in cur.description]
        return [dict(zip(cols, r, strict=True)) for r in cur.fetchall()]


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--db", default=DB)
    ap.add_argument("--out", type=Path, default=OUT)
    ap.add_argument("--dry-run", action="store_true", help="print the request, call nothing")
    a = ap.parse_args()
    cs = creatives(a.db)
    if a.dry_run:
        print(json.dumps(payload(cs), indent=1))
        return
    result = llm.ask_json(prompt(cs), schema(), effort="low")
    out = rows(result, {c["ad_id"]: c["channel"] for c in cs})
    with a.out.open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=FIELDS)
        w.writeheader()
        w.writerows(out)
    print(f"tagged {len(out) // len(TAXONOMY)} creatives into {a.out}")


if __name__ == "__main__":
    main()
