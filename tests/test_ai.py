"""AI layer without the API: compliance filter, tagger payload and schema, draft statuses."""

import pytest

from ai import compliance, monday_report, tagging
from ai.taxonomy import TAXONOMY


@pytest.mark.parametrize(
    "text",
    [
        "Cash now, no credit check",
        "Free money before payday",
        "Guaranteed approval in minutes",
        "No interest, repaid on payday",  # no fee shown
    ],
)
def test_compliance_blocks(text):
    assert compliance.check(text)


@pytest.mark.parametrize(
    "text",
    ["No interest. One fixed 5% fee, repaid on payday.", "Bills before payday? Fixed 5% fee."],
)
def test_compliance_passes(text):
    assert compliance.check(text) == []


def test_tagger_sends_only_ad_text():
    c = {
        "ad_id": "1",
        "channel": "meta",
        "ad_name": "x",
        "ad_text": "y",
        "borrower_id": "P2D-1",
        "spend": 9,
    }
    assert tagging.payload([c]) == [
        {"ad_id": "1", "channel": "meta", "ad_name": "x", "ad_text": "y"}
    ]
    assert "P2D-1" not in tagging.prompt([c])


def test_tagger_schema_allows_only_the_taxonomy():
    item = tagging.schema()["properties"]["creatives"]["items"]["properties"]
    for g, tags in TAXONOMY.items():
        assert item[g]["properties"]["tag"]["enum"] == list(tags)


def test_tagger_rows_drop_unknown_ids_and_reject_bad_tags():
    tags = {g: {"tag": next(iter(v)), "confidence": 1.4} for g, v in TAXONOMY.items()}
    out = tagging.rows(
        {"creatives": [{"ad_id": "1", **tags}, {"ad_id": "zz", **tags}]}, {"1": "meta"}
    )
    assert len(out) == len(TAXONOMY) and {r["confidence"] for r in out} == {"1.00"}
    tags["hook"]["tag"] = "made_up"
    with pytest.raises(ValueError):
        tagging.rows({"creatives": [{"ad_id": "1", **tags}]}, {"1": "meta"})


def test_drafts_need_approval_and_blocked_copy_is_flagged():
    words = {
        "changes": ["Move budget"],
        "briefs": [],
        "headlines": ["No credit check cash", "Fixed 5% fee, no interest"],
    }
    d = monday_report.drafts("2026-12-01", words)
    assert {x["approval_status"] for x in d} == {"needs_approval"}
    assert [x["compliance_status"] for x in d] == ["passed", "blocked", "passed"]
