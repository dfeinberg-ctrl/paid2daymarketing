# Plans for review (14 Dec 2026)

Drafts only. Nothing in these files has been built, and none of them connected to anything. Each step still needs your "go" before code is written (CLAUDE.md).

All vendor facts (role names, rate limits, free tiers, Sydney availability) were written from memory, because the Google, Apple, Fivetran and Singular documentation sites were blocked from the session that wrote them. Those are marked "unverified" or "check".

| File | What it is | Effort |
|---|---|---|
| `review-steps-1-3.md` | Independent review of what's built: 4 must-fix, 7 should-fix, 6 notes | — |
| `step-4-google-cloud.md` | Google Cloud setup: commands for you to run, in order | see plan |
| `step-5-organic.md` | Search Console, GA4, App Store, Google Play | 6.5–10 days |
| `step-6-ledger-singular.md` | Loan ledger export, Singular, borrower ID masking | 7.5–11 days, plus 2–3 days for engineering's export |
| `step-7-ad-platforms.md` | Google Ads, Meta, TikTok, Snapchat, Apple Search Ads | 13.5–19 days |

## Fix first: the review's must-fix list

These are in code that's already built. The fake data is too tidy to show them, so all tests pass anyway.
1. **Ad spend can be counted twice.** TikTok, Snapchat and Apple staging join daily spend to "history" tables that hold one row per edit of an ad. Editing one TikTok ad raised TikTok spend by 49% in a test.
2. **A borrower with two phones is counted twice.** The ledger joins to attribution data that has one row per device.
3. **The "90-day return" isn't 90 days.** It counts every borrower, including ones funded yesterday. The A$0.23 return per A$1 is really a return over 28 days or less.
4. **Some SQL won't run on BigQuery.** A plain `union` and a `values` list both need rewriting before step 4.

I checked 1–4 against the code and data. The fixes change how money is counted, so I haven't made them without your go-ahead. They come to about half a day, plus fake-data cases that would have caught each one.

## Decisions only you can make

**Now**
- Fix the review's must-fix items before step 4? (Recommended: yes.)
- Real rates for credit loss, funding cost and payment fees. Every return and payback figure depends on them.
- Should payback use fees (4.8 months, the CLAUDE.md definition) or net value (about 9.6 months at the placeholder rates)? Rule 8 points to net value.

**Step 4: Google Cloud**
- Does Paytime have a Google Workspace or Cloud organisation?
- Should this use a new project or an existing one?
- What should the budget be? A$50 a month is suggested.
- Who is the second project owner?
- **Looker Studio data location.** It can't be pinned to Sydney. The plan offers four options and recommends letting Looker Studio see aggregate marts only, never borrower-level tables. Ideally decide this with Paytime's privacy officer.

**Step 6: ledger and Singular**
- Approve hashing borrower IDs in the loader rather than in dbt, so the key never appears in BigQuery's query history.
- Should masked labels be 8 characters (e.g. `P2D-4K7Q9XRM`)? The current 5 digits will clash for about 2,000 of 20,000 borrowers.
- Rule 6 definitions: what counts as "consecutive", what counts as "in hardship", and when the exclusion ends.
- **Questions for Singular:** does our plan include user-level logs, and can they stay in Sydney? Is iOS modelled data available per user? If not, our design needs changing.

**Step 7: ad platforms**
- **Data residency:** Fivetran may not process data in Sydney. Is that acceptable for spend-and-clicks data that holds no borrower data? If not, three more Python connectors are needed at 2–4 days each.
- Is there one Google Ads account or a manager account?
- How far back should the backfill go? 13 months is suggested.

## Do today (slow, and loses history while off)
- Search Console bulk export and the GA4 BigQuery export don't fill in past days. Turning them on is in `step-5-organic.md`, and needs the step 4 project first.
- The Google Ads developer token and Meta app review are still the slowest approvals. The step 7 plan thinks they may block only step 8, not step 7. That's unverified.
