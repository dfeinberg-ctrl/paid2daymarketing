# fixtures

Fake data for one month (November 2026) that reproduces the mockup's Base case. Never real borrowers.

```bash
uv run python -m fixtures.generate   # writes fixtures/<source>/<table>.csv (about 11 MB, not committed)
```

- `generate.py`: the business truth (channels, ads, keywords, funnel, people, loan ledger).
- `sources.py`: turns it into each source's real landing tables, same names and columns.
- `tests/test_fixtures.py`: checks every total against docs/mockup and that no column holds personal data.

Borrower IDs are random masked IDs (`P2D-48213`). Organic numbers are invented. Shortcuts are marked
`shortcut:` in the code (Singular column names, GA4 flattened to sessions, Meta/TikTok spend unit).
