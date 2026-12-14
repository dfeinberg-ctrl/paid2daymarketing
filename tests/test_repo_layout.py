"""The folder layout from CLAUDE.md exists and every connector package imports."""

import importlib
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]

CONNECTORS = [
    "google_ads",
    "meta",
    "tiktok",
    "snapchat",
    "apple_search_ads",
    "search_console",
    "ga4",
    "app_store",
    "google_play",
    "singular",
    "loan_ledger",
    "hubspot",
]


@pytest.mark.parametrize("name", CONNECTORS)
def test_connector_package_imports(name: str) -> None:
    module = importlib.import_module(f"connectors.{name}")
    assert module.__doc__, f"connectors.{name} needs a docstring saying how the source lands"


@pytest.mark.parametrize(
    "folder",
    [
        "connectors",
        "models/staging",
        "models/intermediate",
        "models/marts",
        "fixtures",
        "app",
        "ai",
        "docs",
    ],
)
def test_layout_folder_exists(folder: str) -> None:
    assert (ROOT / folder).is_dir()


def test_changelog_exists() -> None:
    assert (ROOT / "docs" / "CHANGELOG.md").is_file()
