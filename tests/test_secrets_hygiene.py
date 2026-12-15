"""Secrets stay out of git, and data config stays in Sydney (CLAUDE.md rules 7 and the stack)."""

import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]

# Keys in .env.example that may carry a non-secret default.
ALLOWED_DEFAULTS = {"BQ_LOCATION", "SEARCH_CONSOLE_DATASET", "GA4_DATASET"}


def _ignored(path: str) -> bool:
    result = subprocess.run(
        ["git", "check-ignore", "--no-index", "-q", path], cwd=ROOT, check=False
    )
    return result.returncode == 0


@pytest.mark.parametrize(
    "path",
    [".env", ".env.local", ".env.production", "service-account-prod.json", "key.p8", "a.pem"],
)
def test_secret_files_are_ignored(path: str) -> None:
    assert _ignored(path), f"{path} must be in .gitignore"


def test_env_example_is_not_ignored() -> None:
    assert not _ignored(".env.example")


def test_env_example_has_no_values() -> None:
    for line in (ROOT / ".env.example").read_text().splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        key, _, value = line.partition("=")
        if key not in ALLOWED_DEFAULTS:
            assert value == "", f"{key} in .env.example must be empty"


def test_dbt_profile_is_sydney_and_keyless() -> None:
    profile = (ROOT / "profiles.yml").read_text()
    assert "location: australia-southeast1" in profile
    assert "keyfile" not in profile
    assert "method: oauth" in profile


def test_monday_workflow_reads_the_key_from_a_secret():
    wf = (ROOT / ".github/workflows/monday-report.yml").read_text()
    assert "${{ secrets.ANTHROPIC_API_KEY }}" in wf
    assert "sk-ant" not in wf
