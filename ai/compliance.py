"""Compliance filter for AI-drafted ad copy and briefs (rule 5: a person still approves it).

A draft that trips a rule is kept, marked "blocked" with the reasons, and never offered as ready.
shortcut: phrase rules only, from the Insights mockup's "never say" list; extend them with the
compliance reviewer before real copy goes out.
"""

import re

BLOCKED = {
    r"\bno credit checks?\b": 'says "no credit check"',
    r"\bfree\b": 'says "free"',
    r"\bguarantee(d)?\b": "promises approval",
    r"\binstant approval\b": "promises approval",
}
NO_INTEREST = re.compile(r"\b(no|zero|0%) interest\b", re.I)
# A fee with its amount: "5% fee", "fee of A$20", "fixed 5% fee".
FEE_SHOWN = re.compile(
    r"(\d+(\.\d+)?%|A\$\s?\d+)[^.]{0,20}\bfees?\b|\bfees?\b[^.]{0,20}(\d+(\.\d+)?%|A\$\s?\d+)",
    re.I,
)


def check(text: str) -> list[str]:
    """Reasons the text can't go out; empty when it passes."""
    issues = [why for pat, why in BLOCKED.items() if re.search(pat, text, re.I)]
    if NO_INTEREST.search(text) and not FEE_SHOWN.search(text):
        issues.append('"no interest" without the fee shown')
    return issues
