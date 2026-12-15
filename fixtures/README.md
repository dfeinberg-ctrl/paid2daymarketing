# fixtures

Fake data for two months. November 2026 reproduces the mockup's Base case. August 2026 repeats
November's paid totals with its own people, organic mix and fees, and is old enough (90+ days by
the ledger's 30 Nov as-of date) to exercise the "mature" 90-day figures. Never real borrowers.

```bash
uv run python -m fixtures.generate   # writes fixtures/<source>/<table>.csv (about 11 MB, not committed)
```

- `generate.py`: the business truth (channels, ads, keywords, funnel, people, loan ledger).
- `sources.py`: turns it into each source's real landing tables, same names and columns.
- `tests/test_fixtures.py`: checks every total against docs/mockup and that no column holds personal data.

Borrower IDs are random masked IDs (`P2D-48213`). Organic numbers are invented. Shortcuts are marked
`shortcut:` in the code (Singular column names, GA4 flattened to sessions, Meta/TikTok spend unit).
