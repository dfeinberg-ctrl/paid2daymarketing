# Paid2Day growth intelligence

Internal tool for Paytime's B2C pay-advance app, Paid2Day (Australia). It ties every marketing dollar, paid and organic, to **funded borrowers and fee revenue**, not clicks or installs. Owner: David Feinberg (CRO). Read `docs/` before planning anything.

## What to read first
- `docs/01-mvp-spec.md`: the problem, the 5 core screens, the AI layer, the stack.
- `docs/02-build-scope.md`: per-platform integration scope, effort, phasing, persona layer and its data-use limits.
- `docs/03-seo-organic.md`: how organic search and app-store traffic feed in.
- `docs/mockup/*.dc.html`: the 14 target screens (visual reference; they render in the Claude design canvas, so read the markup for layout, labels and sample numbers).
- `docs/04-funnel-model.xlsx`: funnel benchmarks and the CAC targets.
- `PROMPTS.md`: the build order. Work one step at a time.

## How to work
- Plan first. For every step, write the plan, list the files you will touch and wait for approval before writing code.
- Build in the order in `PROMPTS.md`. Don't start a later phase early.
- Every connector and data model gets a test that runs on sample data in `fixtures/`. Never test against live ad accounts or the live loan database without David saying so in chat.
- Keep it small: use the platform's own export (Google Ads → BigQuery transfer, Search Console bulk export, GA4 export) or a free Fivetran connector before writing a custom connector.
- Use subagents for independent pieces, such as one per ad platform connector.
- After each step, update `docs/CHANGELOG.md` with what was built, what was tested and what is left.

## Default stack (propose changes in a plan, don't switch silently)
- Warehouse: BigQuery, dataset location `australia-southeast1` (Sydney). All data stays in Australia.
- Ingestion: native exports and Fivetran free tier first; Python 3.12 connectors only where neither exists.
- Transformations: dbt-core models in `models/` (staging → intermediate → marts).
- Attribution: Singular (installs, sign-ups, funded events, iOS modelled data).
- Dashboards: Looker Studio on the marts for the read-only screens (phase 1).
- Web app (phase 2): Next.js + TypeScript, Google sign-in, roles: admin, editor, approver, agency (read-only, funded data only).
- AI layer: Claude API, scheduled weekly job; writes the Monday report and creative tags to BigQuery.
- Lifecycle: HubSpot.

## Non-negotiable rules
1. **No personal data ever goes to an ad platform.** Send-backs ("funded" events) carry only hashed identifiers the platform's own API specifies, event name, value and time. No DOB, address, employer, income or loan details.
2. **Persona figures are aggregates only.** Hide any group with fewer than 30 funded borrowers; don't recommend on fewer than 50.
3. **Credit reporting data and bank (CDR) data are never used for marketing or personas** unless a separate consent and de-identification step exists. Ask before touching either.
4. **Borrower screens show masked IDs only** (e.g. P2D-48213), age band and suburb-level region. Never name, DOB, full address, phone or email.
5. **Humans approve money and copy.** The tool may suggest budget changes and draft ad copy; nothing changes live spend or publishes an ad without a person approving it.
6. **Responsible lending guardrail:** never target or win back borrowers on 3+ consecutive advances or in hardship. Report arrears and hardship by channel and persona.
7. **Secrets** live in `.env` (local) or Google Secret Manager. Never commit them, print them or paste them into chat. `.env` is in `.gitignore`.
8. **Value = expected net revenue**, not "funded": fees minus expected credit loss, funding cost and payment fees. Use this value in send-backs and ROI.

## Key definitions
- **Funded borrower:** first advance disbursed.
- **Cost per funded (CAC):** media spend ÷ funded borrowers, by channel/campaign/ad/keyword. Targets: all-in A$65; media allowance A$59.67 (all-in minus A$5.33 fixed cost per borrower).
- **Organic:** installs and funded borrowers with no paid touch in the attribution window; split into SEO (web search → site → store), App Store search/browse, Google Play search/explore, referral and direct.
- **Brand vs non-brand:** queries or keywords containing "paid2day", "paid 2 day" or "paytime" are brand.
- **Payback months:** cost per funded ÷ monthly fee revenue per funded borrower.

## Repo layout (create as you go)
```
connectors/   one folder per source (google_ads, meta, tiktok, snapchat, apple_search_ads, search_console, ga4, app_store, google_play, singular, loan_ledger, hubspot)
models/       dbt staging, intermediate, marts
fixtures/     sample data for tests (fake, never real borrowers)
app/          phase 2 web app
ai/           Monday report and creative tagging jobs
docs/         spec, scope, mockup, changelog
```
