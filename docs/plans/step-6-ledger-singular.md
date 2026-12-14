# Plan: step 6, loan ledger and Singular

Status: plan only, waiting for David's approval. Nothing here has been built or connected.
Written 2026-12-14.

## Summary

Step 6 brings in the two sources that turn installs into money: the loan ledger (who was funded, each advance, fees, arrears, hardship) and Singular (which ad or organic source each install came from). The ledger comes in as a **daily export of a narrow, read-only view** that engineering writes to a locked Cloud Storage bucket in Sydney. We never connect to the live lending database, and not to a replica either if a file will do. Singular comes in as user-level install and event logs. The two join on the borrower ID that the app passes to Singular at sign-up: install → device → borrower → advances. Real borrower IDs are replaced by a **keyed one-way hash** before anything is stored in BigQuery, using a key kept in Google Secret Manager. Screens then show a short `P2D-#####` label made from that hash. Credit-bureau and bank (CDR) data are never in the export (rule 3), and every borrower carries the rule 6 flags (hardship, 3+ consecutive advances). **Every Singular column in the repo today is a guess** (Singular's schema page couldn't be fetched in step 1). So step 6 starts with David getting Singular's real export schema, and it can't finish until engineering answers the ledger questions below. All tests run on fixtures.

**A note on sources.** Singular's and Google's documentation pages were not reachable from this session. Anything about them below is marked **unverified**.

## Open questions for David

1. **Masking change.** CLAUDE.md and PROMPTS say "mask at the staging layer". I propose hashing **one step earlier, in the loader**, so the real borrower ID never lands in BigQuery at all. Staging still makes the `P2D-` label and tests that nothing unmasked gets through. (Why: if dbt did the hashing, the key would sit in the compiled SQL and in BigQuery's query history.) OK?
2. **5-digit labels will collide.** `P2D-` plus 5 digits allows 100,000 labels. With the 2,299 borrowers in the fixtures, at least one pair of borrowers sharing a label is almost certain, and by 20,000 borrowers there would be about 2,000 such pairs. Joins never use the label (they use the full hash), so the numbers stay right. But two borrowers could show the same label on the Borrower journeys screen. Choose one:
   - (a) keep 5 digits and accept the odd shared label (the screen shows "shared label" when it happens);
   - (b) move to 8 characters, e.g. `P2D-4K7Q9XRM` (shared labels become very rare);
   - (c) a lookup table that hands out unique 5-digit labels. Unique, but it is one more table that has to be protected.

   I suggest (b).
3. **Singular data route.** Does our Singular plan include user-level data (attribution and event logs with the custom user ID), and can Singular deliver it straight into BigQuery in Sydney, or only through an export API or a bucket? See "What David must ask Singular".
4. **Rule 6 definitions.** What exactly counts as "consecutive" (a new advance within how many days of repaying the last one)? Is hardship "ever in hardship" or "in hardship now"? When does someone leave the exclusion? I suggest compliance signs off the wording.
5. **Pay cycle.** If pay cycle comes from the bank feed, it is CDR-derived and must not be used (rule 3). Is there a self-declared pay cycle from onboarding we can use instead?
6. **Who holds the key.** I suggest only the loader's service account can read the hashing key, plus one named break-glass admin. Agreed?

## How the ledger gets to us

Recommended: a **daily export file**, not a database connection.

1. Engineering creates a read-only **view** on the replica (or the reporting copy) that holds only the columns listed below. Credit-bureau tables, KYC documents and anything from the bank feed (CDR) are not in the view.
2. A nightly job (engineering's side) writes the view to Parquet in a Cloud Storage bucket in `australia-southeast1`, one folder per day. The bucket is readable only by our loader's service account and has a short expiry (e.g. 7 days).
3. Our loader (`connectors/loan_ledger/`) reads the day's files, replaces real IDs with keyed hashes, drops any column not on the allow-list, and loads `loan_ledger.borrowers` and `loan_ledger.advances` (one partition per export day, replaced on rerun).

Why not a live link to a read replica: it needs a network path from Google Cloud into the lending network and a database login we would have to protect, and a bad query could still load the replica. A file per day is simpler and easier to audit.

### Columns we need (the export's allow-list)

Borrowers: internal borrower ID (hashed by us), funded timestamp, **age band** (computed in the export, never DOB), **SA4 code** or postcode (see question E5), ANZSCO occupation group, employer industry (ANZSIC division, not employer name), self-declared pay cycle, hardship flag and its start and end dates.

Advances: advance ID, borrower ID (hashed by us), sequence number, disbursed date, amount, fee, due date, repaid date, days in arrears, written-off flag, and the consecutive-advance count if the ledger keeps one (otherwise we work it out from the dates).

Never: name, DOB, address, phone, email, employer name, income, bank account, credit score or report, KYC data, anything derived from the bank feed.

### Questions engineering must answer about the ledger

- **Where it lives.** Which database (Postgres, MySQL, SQL Server…)? Which cloud and region? Is it in Australia? Is there a read replica or a reporting copy already?
- **Schema.** Table and column names for borrowers, advances, repayments, hardship and write-offs. Data types. Are amounts in cents or dollars, and including GST?
- **IDs.** What is the borrower ID (integer, UUID)? Is it the same value the app passes to Singular as the custom user ID? Can an ID ever be reused or merged?
- **Time.** Are timestamps UTC or Sydney time? (Days in reports are cut in Sydney time.)
- **Refresh.** When is the replica or copy up to date each night? Can the export run by 6 am Sydney time?
- **Changes.** Are rows updated after the fact (late repayments, refunds, fee waivers, write-offs, reversed advances)? If so, does the export send the full table each day, or only changes? (I'd ask for the full view each day; it's small.)
- **Fees.** One fee per advance, or also late fees? Are waived or refunded fees in a separate table?
- **Hardship.** Where is it recorded, with dates? Who sets it?
- **Consecutive advances.** Does the ledger store a count? How is it defined?
- **Test and staff accounts.** How do we spot and exclude them?
- **Age band and region.** Can the export compute age band and SA4 itself, so DOB and postcode never leave the lending system? (Step 10 adds SEIFA from SA2; if the export can give SA2 too, step 10 gets simpler.)
- **Access.** Who approves the export, and who owns the job when it fails?

## How Singular gets to us

The repo assumes one row per attributed event (`fixtures/singular/attributed_events.csv`). The real route is **unverified**. In order of preference:
1. Singular delivers user-level logs straight into a BigQuery dataset in Sydney (a data destination). No code, but the real IDs would land in BigQuery before hashing. Then the hashing has to happen in BigQuery instead (see "Masking", fallback).
2. Singular writes files to our Cloud Storage bucket in Sydney. Our loader hashes the IDs and loads them, like the ledger.
3. We pull from Singular's export API with `SINGULAR_API_KEY` (Secret Manager). Same loader pattern.

A better option for privacy, to discuss with the app developer: the app sends Singular the **hashed** borrower ID as the custom user ID, so Singular never holds the real one. The backend would then have to send the same hash in server-side events (step 8). That is a bigger change, so it is a question, not part of this plan.

### What David must ask Singular

1. The **exact schema** (column names, types, example values) of user-level attribution logs and event logs. Send us their documentation page or a sample file with fake data.
2. Which **delivery routes** our plan includes: BigQuery destination, Cloud Storage bucket, or export API. Can any of them keep the data in **australia-southeast1**?
3. Is the **custom user ID** present on installs, or only on events after sign-up?
4. How are **organic** installs marked, and what is the **attribution window**?
5. The exact **partner names** they use (Google Ads, Meta, TikTok, Snapchat, Apple Search Ads, affiliate networks), so our channel mapping matches.
6. Does a user-level row ever carry **iOS modelled (SKAdNetwork) data**? I expect not: SKAdNetwork results are aggregate only. If so, iOS modelled installs and conversions must come from Singular's aggregate reporting, and `is_modelled` per device (in our fixtures and in `int_attribution`) is wrong. This changes the design, so ask early.
7. Do they record **Google Search keyword and search term** at install level? (Our fixtures assume yes; I doubt it for web-to-app.)
8. Do they give the **Android install referrer** (needed for the exact SEO match in step 5)?
9. How late do rows arrive and get **revised** (re-attribution, fraud rejections)? How far back should each pull reload?
10. Are **fraud-rejected** installs in the logs, and how are they flagged?
11. **Data retention** on their side, and how a deletion request flows through to us.

### Every Singular column that is a guess today

All 14 fixture columns, plus the values the staging model depends on. Source: `fixtures/sources.py` `singular()` and `models/staging/stg_singular__events.sql`.

| Our column | Used for | Guess status |
|---|---|---|
| `event_utc_timestamp` | event time, day | **guess** (name and format) |
| `event_name` | funnel stage | **guess**; the value `__INSTALL__` for installs is a guess |
| `device_id` | joins events into one device | **guess**; real logs may have IDFA / IDFV / GAID / Singular device ID as separate columns |
| `custom_user_id` | borrower join | **guess** (name; and whether it appears on install rows) |
| `platform` | iOS / Android | **guess** (name and values `ios`, `android`) |
| `partner_name` | channel | **guess**; values `AdWords`, `Facebook`, `TikTok`, `Snapchat`, `Apple Search Ads`, `Affiliates`, `Organic` are all guesses |
| `campaign_name` | campaign; Google Search vs App split (`like '%Search%'`) | **guess** (name and our naming convention) |
| `ad_id` | ad join to ad platforms | **guess** |
| `ad_name` | ad display | **guess** |
| `keyword` | keyword join | **guess** |
| `search_term` | Google search term | **guess**, and may not exist at all (question 7) |
| `is_organic` | organic flag | **guess** |
| `is_modelled` | iOS modelled flag | **guess**, and likely not available per row (question 6) |
| `referrer` | Android SEO match | **guess** |

Also guesses, but they belong to the app team, not Singular: our in-app event names `sign_up_started`, `account_created`, `signed_up`, `bank_connected`, `approved`, `kyc_passed`, `first_advance_funded`. The app developer confirms the real names, and confirms that `first_advance_funded` is sent from the backend.

## Masking borrower IDs

Design:
- **Join key** `borrower_key` = HMAC-SHA256(key, real borrower ID), as 64 hex characters. It is keyed and one-way: without the key you can't get back to the real ID, and you can't test guesses either. It is the same for a borrower in the ledger and in Singular, so joins work. It never appears on a screen or in a mart.
- **Label** `borrower_id` = `P2D-` + characters taken from the key (format per question 2). This is what screens show.
- **Where it runs.** In the ledger and Singular loaders (Python), before load. Real IDs never reach BigQuery. Staging adds the label and the tests.
- **Where the key lives.** Google Secret Manager, secret `p2d-borrower-id-hmac-key`, in the Sydney project. Only the loader service account has `secretAccessor`, plus one break-glass admin. Not dbt, not Looker Studio, not engineers by default. The secret is created by David (a random 32 bytes, generated in Cloud Shell; command in the build step), never typed into chat or `.env` in production.
- **Rotation.** Changing the key changes every `borrower_key`, so all history must be reloaded. Rotate only if the key leaks. Each row records `key_version`.
- **Fallback if Singular lands straight in BigQuery (route 1).** The hashing must then happen in SQL. BigQuery has no plain HMAC function, and passing the key into dbt would log it. Option: BigQuery's `DETERMINISTIC_ENCRYPT` with a keyset protected by Cloud KMS, wrapped in `SHA256(...)` so the result is still one-way. The key then lives in Cloud KMS, not Secret Manager, and the raw Singular dataset is readable only by the pipeline account. This route is **unverified** and would need its own short plan.

## The join: install → borrower → advances

1. `stg_singular__events`: one row per event, with `borrower_key` (from the hashed custom user ID) and the label.
2. `int_attribution`: one row per device, as today, but joined on `borrower_key`.
3. A borrower can have several devices (new phone, reinstall). The borrower's **attributed install** = the earliest install on any of their devices that falls inside the attribution window before sign-up. The other devices are kept but don't get credit.
4. A device used by two borrowers (shared phone): each borrower is credited to the same install; both are counted, and a data-health test reports how often it happens.
5. `int_borrowers` and `int_advance_value` join to the ledger on `borrower_key`. A ledger borrower with no Singular match stays `unattributed`, as today. A test warns if unattributed borrowers exceed a set share (I suggest 10%; to agree after the first real week).

## Rules 3 and 6

- **Rule 3 (no credit or CDR data).** Enforced three times: the export view leaves them out; the loader has an allow-list of columns and fails on anything else; a dbt test fails if any staging or mart column name matches credit, bureau, score, income, bank, CDR, or account-number patterns. Pay cycle is used only if it is self-declared (question 5).
- **Rule 6 (hardship and 3+ consecutive advances).** `is_hardship` comes from the ledger (with dates). `consecutive_advance_n` comes from the ledger if it has one; otherwise we work it out from advance dates, using the definition from question 4. `int_borrowers.is_excluded_from_marketing` already combines the two; step 6 makes it date-aware (excluded **as of today**) and adds `excluded_reason`. Step 8 (send-backs) and HubSpot must read this flag; the step 8 plan will say how. Arrears and hardship stay reported by channel and persona, as today.

## Files it would touch

New:
- `connectors/loan_ledger/__main__.py`, `connectors/loan_ledger/load.py` (read Parquet, allow-list, hash, load)
- `connectors/singular/__main__.py`, `connectors/singular/load.py` (route 2 or 3, decided after Singular answers)
- `connectors/masking.py` (the one HMAC function both loaders use)
- `tests/test_masking.py`, `tests/test_loan_ledger_connector.py`, `tests/test_singular_connector.py`
- `tests/dbt/assert_no_credit_or_cdr_fields.sql`, `tests/dbt/assert_rule6_flags.sql`, `tests/dbt/assert_unattributed_share.sql`

Changed:
- `fixtures/sources.py` (Singular renamed to the real schema; ledger raw shape with real-style IDs that the fixture loader hashes), `fixtures/generate.py` (planted edge cases: two devices for one borrower, a shared device, hardship ending, a gap that breaks a consecutive run), `fixtures/README.md`
- `models/staging/_sources.yml` (real Singular table names; ledger tables)
- `models/staging/stg_singular__events.sql` (real columns, partner-name mapping), `stg_loan_ledger__borrowers.sql`, `stg_loan_ledger__advances.sql` (add `borrower_key`, label, hardship dates)
- `models/intermediate/int_attribution.sql`, `int_borrowers.sql`, `int_advance_value.sql` (join on `borrower_key`; earliest-install rule; date-aware exclusion)
- `tests/dbt/assert_borrower_ids_masked.sql` (new label format, plus `borrower_key` is 64 hex)
- `tests/test_fixtures.py` (Singular column names)
- `pyproject.toml`, `uv.lock` (`pyarrow` for Parquet; `google-cloud-storage`, `google-cloud-bigquery`, `google-cloud-secret-manager` if step 5 hasn't added them)
- `.env.example` (`SINGULAR_EXPORT_URI`; ledger bucket name), `connectors/loan_ledger/__init__.py`, `connectors/singular/__init__.py` (docstrings)
- `docs/CHANGELOG.md`, `PROMPTS.md` tick

## Tests it would add (all on fixtures, never live)

- **Masking:** same ID + same key → same `borrower_key`; different key → different; the key never appears in output or logs (test captures logs with a fake key); label format matches the chosen pattern; a test reports label collisions on a 20,000-borrower synthetic set, so the trade-off in question 2 is visible.
- **Ledger loader:** an extra planted column (`date_of_birth`, `credit_score`, `bank_account`) makes the load fail, not silently pass; real-style IDs never reach the output; re-running a day replaces it; `--dry-run` reads the fixture Parquet, prints row counts, writes nothing and makes no network call (sockets blocked in the test).
- **Singular loader:** same allow-list and dry-run tests; partner names map to the right channels, and an unknown partner becomes `other` and is counted.
- **Join:** every fixture funded borrower lands on the right channel (as today); planted two-device borrower credited once to the earliest install; shared device counted for both borrowers; the paid totals still match Main.dc.html (1,875 funded, A$48,750 fees).
- **Rule 3:** no credit, bureau, income, bank or CDR column in any staging model or mart.
- **Rule 6:** planted hardship and 3-consecutive borrowers are flagged; one whose hardship ended, and one whose run was broken by a gap, are not; flagged borrowers still count in arrears and hardship reporting.
- Existing suite still passes.

## Effort

| Piece | Days |
|---|---|
| Ledger export view and nightly job | 2–3 (engineering, outside this repo) |
| Ledger loader with allow-list and hashing | 1.5–2 |
| Singular loader (route 2 or 3) | 1.5–3 (0.5 if route 1, plus the KMS fallback plan) |
| Masking function, key set-up, label format | 1 |
| Staging and intermediate changes, the join rules | 2–3 |
| Fixture changes and tests | 1.5–2 |
| **Total in this repo** | **about 7.5–11 days**, plus engineering's 2–3 |

Estimates, not quotes. Waiting time for Singular and engineering answers is on top.

## What blocks it (README account checklist)

- **Singular account + SDK in the app** (app developer, 1–2 weeks), plus the schema answers above. The Singular model can't be finished on guesses.
- **Read-only copy or daily export of the loan ledger** (engineering, days), plus the ledger questions above.
- **Google Cloud project, BigQuery in Sydney** and **Secret Manager** (step 4) for the bucket, the datasets and the hashing key.
- Your answers to questions 1, 2, 4 and 5 before the build starts.
- What can start now on fixtures: the masking function and its tests, the allow-list loader skeleton with dry-run, and the rule 3 and rule 6 tests.
- Any run against the real ledger export needs you to say so in chat first (CLAUDE.md).
