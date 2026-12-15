"""The Monday report: what to scale, stop and refresh, three changes, creator briefs and draft
headlines. Reads the marts only (aggregates, no borrower rows).

    uv run python -m ai.monday_report --no-llm   # template wording; no API call
    uv run python -m ai.monday_report            # Claude writes the wording

The figures and verdicts always come from dbt (mart_tag_performance, mart_creative_performance);
Claude only words the changes, briefs and headlines. Every draft goes through ai/compliance.py and
is saved as "needs_approval": nothing changes spend or goes live without a person (rule 5).
Writes ai_monday_report and ai_drafts into the same DuckDB (BigQuery p2d_ai later).
"""

import argparse
import json
from datetime import UTC, date, datetime, timedelta

from ai import compliance, llm
from ai.tagging import DB
from ai.taxonomy import TAXONOMY

APPROVER = "Compliance reviewer"
GROUP = {
    "angle": "Angle",
    "persona": "Persona",
    "hook": "Hook",
    "format": "Format",
    "length": "Length",
    "tone": "Tone",
}
MUST_SHOW = 'the fee in the same frame as "no interest"'
NEVER_SAY = "free money · no credit check · guaranteed approval"


def _rows(con, sql: str) -> list[dict]:
    cur = con.execute(sql)
    cols = [d[0] for d in cur.description]
    return [dict(zip(cols, r, strict=True)) for r in cur.fetchall()]


def facts(con) -> dict:
    """Everything the report says, straight from the marts."""
    ads = _rows(
        con,
        """
        select channel, ad_id, coalesce(ad_name, 'Google App asset group ' || right(ad_id, 4))
            as name, ad_text, spend, funded, cost_per_funded, cpf_low, cpf_high, base_cpf,
            net_value_per_funded, repeat_rate, arrears_rate, excluded_rate, verdict,
            coalesce(is_fatigued, false) as is_fatigued, ctr_change
        from mart_creative_performance order by cost_per_funded""",
    )
    tags = _rows(
        con,
        """
        select tag_group, tag, n_creatives, spend, funded, cost_per_funded, cpf_shrunk, cpf_low,
            cpf_high, base_cpf, net_value_per_funded, arrears_rate, excluded_rate, verdict
        from mart_tag_performance where channel = 'all' order by cpf_shrunk""",
    )
    (end_day,) = con.execute("select max(date_day) from mart_money_view").fetchone()
    for t in tags:
        t["label"] = TAXONOMY[t["tag_group"]][t["tag"]]
    spend, funded = sum(a["spend"] for a in ads), sum(a["funded"] for a in ads)
    borrowers = con.execute("""select sum(borrowers), sum(in_arrears), sum(excluded)
        from mart_creative_performance""").fetchone()
    return {
        "end_day": end_day,
        "ads": ads,
        "tags": tags,
        "spend": spend,
        "funded": funded,
        "borrowers": borrowers,
    }


def _aud(x: float) -> str:
    return f"A${x:,.0f}"


def _tag_point(t: dict) -> dict:
    return {
        "lead": f'{GROUP[t["tag_group"]]}: "{t["label"]}"',
        "text": f"{_aud(t['cost_per_funded'])} per funded vs {_aud(t['base_cpf'])} "
        f"(range {_aud(t['cpf_low'])}–{_aud(t['cpf_high'])}, {t['funded']} funded, "
        f"{t['n_creatives']} creatives).",
    }


def _ad_point(a: dict) -> dict:
    return {
        "lead": f'"{a["name"]}" ({a["channel"]}):',
        "text": f"{_aud(a['cost_per_funded'])} per funded vs {_aud(a['base_cpf'])} for the "
        f"channel (range {_aud(a['cpf_low'])}–{_aud(a['cpf_high'])}, {a['funded']} funded).",
    }


def sections(f: dict) -> dict:
    """The parts no model writes: verdicts, ranges, data gaps and guardrails."""
    tags, ads = f["tags"], f["ads"]
    scale_t = [t for t in tags if t["verdict"] == "Scale"]
    stop_t = [t for t in tags if t["verdict"] == "Stop"][::-1]
    scale_a = [a for a in ads if a["verdict"] == "Scale"]
    stop_a = [a for a in ads if a["verdict"] == "Stop"][::-1]
    b, arrears, excluded = f["borrowers"]
    barred = [f'"{a["name"]}" ({a["channel"]})' for a in ads if a["verdict"] == "Barred"]
    barred += [f"{GROUP[t['tag_group']]}: {t['label']}" for t in tags if t["verdict"] == "Barred"]
    start = f["end_day"] - timedelta(days=89)
    return {
        "week_of": (f["end_day"] + timedelta(days=1)).isoformat(),
        "subtitle": f"{start:%-d %b} – {f['end_day']:%-d %b %Y} · paid creatives · "
        f"{f['funded']:,} funded, {_aud(f['spend'] / max(f['funded'], 1))} per funded",
        "working": [_tag_point(t) for t in scale_t[:3]] + [_ad_point(a) for a in scale_a[:2]],
        "not_working": [_tag_point(t) for t in stop_t[:3]] + [_ad_point(a) for a in stop_a[:2]],
        "fatigued": [_ad_point(a) for a in ads if a["is_fatigued"]],
        "not_enough_data": [
            [
                f"{GROUP[t['tag_group']]}: {t['label']}",
                f"{t['funded']} funded, {t['n_creatives']} creative(s)",
            ]
            for t in tags
            if t["verdict"] == "Not enough data"
        ][:6]
        + [
            [f'"{a["name"]}" ({a["channel"]})', f"{a['funded']} of 30 funded"]
            for a in ads
            if a["verdict"] == "Not enough data"
        ],
        "guardrails": [
            ["Arrears, ad-funded borrowers", f"{arrears / max(b, 1):.1%}"],
            ["Hardship or 3+ advances (never targeted)", f"{excluded / max(b, 1):.1%}"],
            ["Barred from 'best' by the guardrail", ", ".join(barred) or "None this week"],
        ],
        "must_show": MUST_SHOW,
        "never_say": NEVER_SAY,
    }


def template_words(f: dict) -> dict:
    """Offline wording from the verdicts, so the report runs with no API key."""
    tags, ads = f["tags"], f["ads"]
    best = {
        g: next(
            (
                t
                for t in tags
                if t["tag_group"] == g and t["verdict"] == "Scale" and t["tag"] != "none"
            ),
            None,
        )
        for g in TAXONOMY
    }
    hooks = [t for t in tags if t["tag_group"] == "hook" and t["verdict"] in ("Scale", "Keep")]
    persona = next(
        (
            t
            for t in tags
            if t["tag_group"] == "persona"
            and t["tag"] != "none"
            and t["verdict"] in ("Scale", "Keep")
        ),
        None,
    )
    win = next((a for a in ads if a["verdict"] == "Scale"), None)
    lose = next((a for a in ads[::-1] if a["verdict"] == "Stop"), None)
    angle = best["angle"]["label"] if best["angle"] else "Bills before payday"
    changes = []
    if win and lose:
        changes.append(
            f'Move a quarter of "{lose["name"]}" ({lose["channel"]}) budget to '
            f'"{win["name"]}" ({win["channel"]}): {_aud(lose["cost_per_funded"])} vs '
            f"{_aud(win['cost_per_funded'])} per funded."
        )
    tired = [a for a in ads if a["is_fatigued"]]
    if tired:
        changes.append(
            f'Refresh "{tired[0]["name"]}": click-through fell '
            f"{-tired[0]['ctr_change']:.0%} in two weeks."
        )
    barred = [a for a in ads if a["verdict"] == "Barred"]
    if barred:
        changes.append(
            f'Don\'t scale "{barred[0]["name"]}" ({barred[0]["channel"]}): its '
            "borrowers show more arrears or hardship than the channel."
        )
    changes.append(f'Brief two new creatives on "{angle}" with the best hooks below.')
    briefs = [
        {
            "kicker": f"Brief {chr(65 + i)} · {h['label'].lower()} hook on the winning angle",
            "persona": persona["label"] if persona else "Broad: shift workers paid weekly",
            "angle": angle.lower(),
            "hook": f"Open with a {h['label'].lower()} about {angle.lower()}.",
        }
        for i, h in enumerate(hooks[:2])
    ]
    return {
        "one_line": (
            f'"{angle}" is carrying the week'
            + (f'; "{lose["name"]}" is costing the most per funded.' if lose else ".")
        ),
        "changes": changes[:3],
        "briefs": briefs,
        "headlines": [
            f"{angle}? Fixed 5% fee, repaid on payday.",
            "Short before payday? Fixed 5% fee. No interest.",
            "Get paid early. One fixed 5% fee.",
        ],
    }


SCHEMA = {
    "type": "object",
    "properties": {
        "one_line": {"type": "string"},
        "changes": {"type": "array", "items": {"type": "string"}},
        "briefs": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    k: {"type": "string"} for k in ("kicker", "persona", "angle", "hook")
                },
                "required": ["kicker", "persona", "angle", "hook"],
                "additionalProperties": False,
            },
        },
        "headlines": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["one_line", "changes", "briefs", "headlines"],
    "additionalProperties": False,
}


def llm_words(f: dict, s: dict) -> dict:
    """Claude words the changes, briefs and headlines from the computed verdicts."""
    brief = {
        k: s[k]
        for k in ("subtitle", "working", "not_working", "fatigued", "not_enough_data", "guardrails")
    }
    brief["creatives"] = [
        {k: a[k] for k in ("name", "channel", "ad_text", "verdict")} for a in f["ads"]
    ]
    prompt = (
        "You write the Monday creative report for Paid2Day, an Australian pay-advance app "
        "(fixed 5% fee, no interest, repaid on payday). Using only the figures below:\n"
        "- one_line: the week in one sentence.\n"
        "- changes: exactly three changes for this week, each naming the creative or tag and "
        "the figure behind it. Never suggest scaling anything marked Barred or Not enough data.\n"
        "- briefs: two creator briefs (kicker, persona, angle, hook line) built on what is "
        "working.\n- headlines: five ad headlines under 40 characters.\n"
        f"Copy rules: must show {MUST_SHOW}; never say {NEVER_SAY}; never target people in "
        "hardship or on repeat advances.\n\n" + json.dumps(brief, default=str, indent=1)
    )
    words = llm.ask_json(prompt, SCHEMA, effort="medium")
    words["changes"] = words["changes"][:3]
    return words


def drafts(week_of: str, words: dict) -> list[dict]:
    items = (
        [("change", c) for c in words["changes"]]
        + [("brief", " · ".join(b.values())) for b in words["briefs"]]
        + [("headline", h) for h in words["headlines"]]
    )
    out = []
    for i, (kind, text) in enumerate(items, 1):
        issues = compliance.check(text)
        out.append(
            {
                "week_of": week_of,
                "draft_id": f"{week_of}-{i:02d}",
                "kind": kind,
                "text": text,
                "compliance_status": "blocked" if issues else "passed",
                "compliance_issues": "; ".join(issues),
                "approval_status": "needs_approval",
                "approver_role": APPROVER,
            }
        )
    return out


def run(con, use_llm: bool) -> tuple[dict, list[dict]]:
    f = facts(con)
    s = sections(f)
    words = llm_words(f, s) if use_llm else template_words(f)
    d = drafts(s["week_of"], words)
    blocked = [x for x in d if x["compliance_status"] == "blocked"]
    report = {
        **s,
        **words,
        "model": llm.MODEL if use_llm else "template",
        "generated_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "compliance": {"checked": len(d), "blocked": len(blocked)},
    }
    return report, d


def save(con, report: dict, d: list[dict]) -> None:
    """One report per week: a rerun replaces that week's report and drafts."""
    con.execute("""create table if not exists ai_monday_report
        (week_of date, generated_at varchar, model varchar, report_json varchar)""")
    con.execute("""create table if not exists ai_drafts (week_of date, draft_id varchar,
        kind varchar, text varchar, compliance_status varchar, compliance_issues varchar,
        approval_status varchar, approver_role varchar)""")
    week = date.fromisoformat(report["week_of"])
    con.execute("delete from ai_monday_report where week_of = ?", [week])
    con.execute("delete from ai_drafts where week_of = ?", [week])
    con.execute(
        "insert into ai_monday_report values (?, ?, ?, ?)",
        [week, report["generated_at"], report["model"], json.dumps(report, default=str)],
    )
    con.executemany(
        "insert into ai_drafts values (?, ?, ?, ?, ?, ?, ?, ?)", [list(x.values()) for x in d]
    )


def main() -> None:
    import duckdb

    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--db", default=DB)
    ap.add_argument("--no-llm", action="store_true", help="template wording, no API call")
    a = ap.parse_args()
    with duckdb.connect(a.db) as con:
        report, d = run(con, use_llm=not a.no_llm)
        save(con, report, d)
    print(
        f"Monday report for week of {report['week_of']} ({report['model']}): "
        f"{len(d)} drafts, {report['compliance']['blocked']} blocked by compliance"
    )


if __name__ == "__main__":
    main()
