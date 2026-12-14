# Paid2Day growth intelligence – MVP spec

Dec 14, 2026 · @David Feinberg

## The problem and the answer

Ad platforms report clicks and installs, but Paid2Day only earns money when a borrower is funded and keeps drawing advances. The MVP is one view that ties every ad dollar – by channel, campaign, ad, keyword and creative – to funded borrowers and fee revenue, with an AI layer that says which wording and creative produce borrowers, not just clicks.

Cost per download misleads. In the funnel model, Google App campaigns buy downloads at A$4.41 but only 10.6% of them fund; Apple Search Ads downloads cost A$5.45 and 20.3% fund. At \~7 advances a year × A$400 × 5% fee, a funded borrower is worth about A$140 a year in fees, so the real question each week is: **where does the next A$1,000 return the most fee revenue within 90 days?**

**Cost to build:** A$0–600 a month in tools plus about 60–92 engineer-days, covering all five ad platforms (detail in the Build scope tab).

## MVP scope

Version 1 does five things: pulls in every platform's spend and ad text, stamps each user with where they came from, follows them to funded and fees, shows it on four screens, and sends 'funded' back to the platforms so their algorithms chase borrowers instead of downloads.

| Capability | In v1 (launch) | Later |
| --- | --- | --- |
| Ad data in | Daily spend, impressions, clicks, installs, ad headlines and copy, creative IDs and search terms from Meta, Google Search, Google App / PMax / YouTube, TikTok, Snapchat and Apple Search Ads | Affiliates and Finder by API (CSV upload in v1); new channels as they're added |
| Where each user came from | Every download and web visit tagged to channel, campaign, ad, keyword and creative, including web-to-app via paid2day.com.au | Incrementality tests and media-mix modelling |
| Follow the user | One record per user: sign-up started, signed up, bank connected, approved, KYC, funded, every repeat advance | Churn and re-activation flags |
| Revenue | Fee revenue per user at 30, 90 and 180 days; repeat advances | Net of credit losses and funding cost (true margin per user) |
| Screens | Funnel by channel, cohort payback, creative and keyword leaderboard, weekly AI insights | Ask-the-data chat, alerts for CAC spikes and creative fatigue |
| Feedback to platforms | 'Funded' event with its value sent to Meta, Google, TikTok, Snapchat | First-repeat and 90-day value events |
| Agency view | Read-only report on our funded data (TDMC's results fee is measured on our loan data) | Agency logins |
| Budget moves | Weekly recommendation in the AI report, a person decides | Automatic budget shifts within guardrails |

## How the data flows

&#91;embedded content: data flow · 6 ad platforms into one record per user\]

The ad platforms and the attribution tool say where each person came from; the app and the loan ledger say what they did and paid. The data store joins the two, and 'funded' with its dollar value flows back to the platforms so they bid for borrowers rather than downloads.

## What it looks like

Four screens and one weekly report, each answering one question. Every money number is shown against the A$59.67 media CAC allowance from the funnel model, and every stage rate against its benchmark.

| Screen | The question it answers | What's on it |
| --- | --- | --- |
| 1. Money view (home) | Which channels are making us money? | Per channel, this week and month: spend, downloads, signed up, funded, cost per funded, fee revenue to date, 90-day return per A$1 spent, payback in months; green / amber / red against the allowance |
| 2. Funnel | Where are we leaking people? | Impressions → clicks → website → store → download → form step 1 → signed up → bank connected → approved → KYC → funded, by channel, with drop-off at each step next to the benchmark. Live numbers here replace the Benchmarks tab in the funnel model |
| 3. Cohort payback | When does a borrower pay back what we spent to get them? | Borrowers grouped by month and channel; cumulative fee revenue per funded borrower at 30, 60, 90 and 180 days against what they cost; repeat-advance rate |
| 4. Ads and keywords leaderboard | Which ads, words and creators produce borrowers? | Every ad, headline and search keyword: spend, click rate, cost per download, cost per funded, 90-day revenue per A$1, its tags (angle, hook, persona, creator) and a scale / watch / stop flag that only appears once it has enough results to trust |
| 5. Weekly AI insights | What should we change on Monday? | One page: what's working, what isn't, three changes to make, and new creator briefs (see AI layer) |

In v1 these can be dashboards in an off-the-shelf BI tool over our own data store; a custom front end can wait until the numbers have proven useful.

## AI layer: what resonates and what doesn't

The AI tags every video, headline and search term, then ranks the tags on cost per funded borrower and 90-day fees. Off-the-shelf creative tools (Motion, Segwise, Superside Pro) tag the same way, but they stop at installs because they never see loans; our edge is the join to the ledger.

1. **Tag.** A vision and language model watches each video and reads each headline and search term, then applies the tags below. A marketer checks and corrects them in a 10-minute weekly review.
2. **Score.** Tags are joined to funded borrowers and fees in the data store, within the same channel and audience.
3. **Report.** One page every Monday (below).
4. **Feed back.** Winning tags become Influee creator briefs (persona, angle, hook line, do-not-say list, required fee wording) and draft search headlines. Every AI draft passes a compliance check and a human sign-off before it runs.

| Tag group | Paid2Day tags |
| --- | --- |
| Angle | Bills before payday; surprise expense (car, vet, school); fixed fee, no interest (only with the fee shown); speed; budgeting and control; cheaper than overdraft or card fees |
| Persona on screen | Nurse or aged care; teacher; police or emergency services; transport or logistics; cleaner or security; parent |
| Hook (first 3 seconds) | Question; pain call-out ("Rent's due Thursday, pay's Friday"); skit or POV; app screen recording; testimonial; number-led |
| Format and length | Talking head, green screen, app demo; under 15s, 15–30s, over 30s |
| Other | Creator, call to action, on-screen text, tone (relief, control, frustration) |
| Search keywords | Theme (brand, competitor, "pay advance", "cash before payday", "emergency money") and match type |

**The Monday report:** best and worst three tags by cost per funded borrower, shown as a range; creatives showing fatigue; search terms to add or block, ranked on funded borrowers rather than installs; three changes to make and the new creator briefs; and a list of tags without enough data yet.

**What an insight reads like** (illustrative wording, not results):

- "Nurse persona + 'bills before payday': A$38 per funded borrower vs A$61 average (72 funded, 4 videos, Meta). Commission 3 more with new hooks."
- "'Speed' hooks win on click rate but fund 30% fewer applicants – they pull ineligible people. Deprioritise."
- "Search term 'loan no credit check': 46 sign-ups, 0 funded, and a compliance risk. Block it."

**Rules that stop false conclusions:**

- No verdict on a tag until it has 30–50 funded borrowers across at least two creatives; otherwise you are judging one video.
- Compare only within the same channel and audience, and confirm winners with a proper A/B test: the platforms' algorithms don't spread spend randomly.
- Read funded-within-7-days early; judge revenue only on 90-day cohorts.
- Never rank a creative 'best' if its borrowers show higher arrears, hardship requests or unusually frequent advances. The optimiser must not learn to find vulnerable repeat borrowers.

**What decides:** cost per funded borrower, 90-day fees per borrower and payback. Hook rate, click rate and cost per download only explain why. At the funnel model's numbers (A$65 all-in CAC, \~A$140 of fees a year), payback is about 5.6 months before credit losses.

## Build vs buy

Buy the plumbing, build the join and the AI. Tools cost about A$0–150 a month at launch and A$300–600 a month once attribution billing starts, plus an estimated 60–92 engineer-days from the existing Paytime team (about 6–9 weeks for two engineers; detail in the Build scope tab). Enterprise analytics suites (Improvado from US$20k a year, Adverity \~US$54k) are not worth it at A$1.3m of media.

| Layer | Pick | Cost (vendor list prices, to confirm) | Why, and the fallback |
| --- | --- | --- | --- |
| Attribution (MMP) | [Singular](https://singular.net/pricing) | Free to 15k paid conversions, then US$0.05 each (\~US$2–4k a year at our volume, estimate) | Ad cost and creative reporting included on every plan; takes server events with revenue. Fallback [Airbridge](https://www.airbridge.io/en/pricing) Core US$40/month, but no Snapchat cost. [AppsFlyer](https://appsflyer.com/pricing) charges extra (ROI360) for cost data |
| Ad data into the store | [Fivetran](https://fivetran.com/pricing) free plan | Free to 500k monthly rows | Connectors for Meta, Google, TikTok, Snapchat and Apple Search Ads, including ad text. Fallback [Windsor.ai](https://windsor.ai/documentation/reference/pricing/) US$99/month |
| Data store | BigQuery | Tens of dollars a month (estimate) | Google's warehouse; Fivetran and Looker Studio plug straight in |
| Screens | Looker Studio | Free | Good enough for four screens; build a custom front end only once they've proven useful |
| AI layer | Build: a scheduled Claude job | Tens of dollars a month (estimate) | Replaces [Superside Pro](https://www.superads.ai/blog/superads-is-now-superside-pro) (US$499/month) or [Segwise](https://segwise.ai/blog/choosing-creative-intelligence-tools-for-apps-and-dtc-brands) (US$999/month), and sees funded loans, which they can't |
| Nudges | HubSpot (existing Paytime portal) | Already paid for | Emails and SMS to people who stall, triggered by funnel stage |

**What Paytime builds:**

1. Pass each user's Paytime ID to the attribution tool at sign-up, so every ad maps to one borrower record.
2. Send server events from the Paytime backend: sign-up, bank connected, approved, KYC passed, first advance funded (with the fee as revenue), repeat advance.
3. Warehouse models: cohort fees, payback and return per A$1 by channel, campaign, ad, keyword and creative, later net of losses.
4. A monthly CSV upload for affiliates and Finder (paid per lead or per click, no API).
5. The weekly AI job.

## Platform rules, tracking limits and compliance

The biggest risk to this plan is not data: as published, the rules of Apple's App Store, Meta, TikTok, Google and Snapchat all appear to exclude a short pay advance repaid at next payday for a \~5% fee. Beforepay and others operate in this market, so the reading may differ depending on how the product is structured. Paytime's lawyer and the platform reps need to confirm before any spend or build.

| Platform | Published rule | What it means for Paid2Day |
| --- | --- | --- |
| [Apple App Store](https://developer.apple.com/app-store/review/guidelines/) (listing) | Loan apps can't charge over 36% APR including fees, or require full repayment in 60 days or less (guideline 3.2.2(ix)) | A 5% fee repaid in about two weeks is far above 36% a year. This is a listing risk, not just an ad risk. Google Play not checked |
| [Meta](https://transparency.meta.com/policies/ad-standards/restricted-goods-services/financial-services/) | Bans payday loans, paycheck advances and loans of 90 days or less | Meta was 42% of the funnel model's media |
| [TikTok](https://ads.tiktok.com/help/article/tiktok-ads-policy-financial-services) | Australia: payday loans, pay slip advances, wage advance and pay-on-demand services not allowed | Out |
| [Google Ads](https://support.google.com/adspolicy/answer/15188216) | Personal-loan ads only where full repayment takes 61 days or longer; cash advance and payday loans are named | Search and app campaigns at risk; Australia also requires financial-services verification |
| [Snapchat](https://values.snap.com/policy/ads-category-requirements/financial-products-services) | Prohibits payday or predatory lending; loan ads must show APR, repayment period and fees | Likely out or heavily constrained |

Routes to test with counsel, not assume: product terms that sit outside these definitions (which changes the unit economics); leading with the budgeting and savings features (platforms may treat this as circumvention); and channels the platforms don't control: comparison sites, SEO and AI-answer visibility for paid2day.com.au, referrals and partner distribution.

**Tracking limits**

- Only about 35% of iPhone users agree to tracking ([Adjust, Q2 2025](https://www.adjust.com/blog/att-opt-in-rates-2025)). The rest are measured through Apple's anonymised reporting at campaign level, so their results are labelled 'modelled'.
- Apple Search Ads passes the keyword and ad to the app on first open, but takes no conversions back: it can't optimise to funded borrowers.
- Meta only accepts web events up to 7 days old. Send bank connected straight away and funded later through app events. Name events neutrally ('Purchase' with a value): Meta has blocked custom conversions that signal financial status since September 2025.
- About 30% of traffic goes through paid2day.com.au, so the site captures every click ID and UTM, passes them into the app through the attribution tool's link, and saves them against the sign-up as a backup.

**Compliance guardrails**

- **Open banking data never leaves Paytime.** It can't be used for direct marketing without express consent, and ad platforms aren't accredited recipients ([OAIC Privacy Safeguard 7](https://oaic.gov.au/__data/assets/pdf_file/0007/24001/Chapter-7.PDF)). Values sent to platforms come from the loan ledger (fees). Whether events derived from credit decisions are safe to send is for counsel.
- **Privacy Act:** from 10 December 2026, privacy policies must disclose automated decisions with a significant effect, such as credit decisioning ([OAIC](https://www.oaic.gov.au/news/media-centre/new-ai-transparency-rule-gives-australians-greater-control-over-their-data)). Uploading hashed emails or phones to ad platforms needs a privacy notice and an opt-out.
- **Spam Act:** HubSpot nudges need consent, sender identification and an unsubscribe.
- **ASIC:** advertising guidance RG 234 was updated on 9 June 2026 ([ASIC](https://www.asic.gov.au/about-asic/news-centre/news-items/asic-updates-guidance-on-advertising-financial-products-and-services/)). Fundo Loans paid a A$19,800 infringement notice over a 'no credit check loans' claim ([ASIC 26-224MR](https://www.asic.gov.au/about-asic/news-centre/find-a-media-release/2026-releases/26-224mr-fundo-loans-pays-19-800-infringement-notice-over-no-credit-check-loans-claim)). The AI layer blocks that phrase, never says 'free', and shows the fee wherever 'no interest' appears.

## Rollout

&#91;embedded content: rollout · 4 phases, 3 gates\]

The build (weeks 2–8) can start while legal review finishes, since attribution and the data store are needed whichever channels survive; only the channel connectors wait on the first gate.

## Decisions needed

One decision gates the rest: a written legal view on how Paid2Day's fee, term and interest sit against the App Store and ad-platform rules. The V22 model carries a 5% fee plus 24% APR over about 10 days.

- [ ] Legal opinion on App Store guideline 3.2.2(ix) and the Meta, Google, TikTok and Snapchat lending rules (David and Steven, with counsel)
- [ ] Written classification from the Meta, Google and Apple reps
- [ ] If channels close: re-run the funnel model's mix around the channels that stay open (comparison sites, SEO, referrals, partners)
- [ ] Attribution tool: start on Singular's free tier, after confirming what counts as a billable conversion
- [ ] Two Paytime engineers for about 6–9 weeks: user ID into the attribution tool, server events, ad data into the store
- [ ] Make reporting on our funded data a condition of the agency contract (TDMC's outline already measures on our loan data)
- [ ] Name the person who signs off every creative and AI-drafted ad before it runs

Per-platform build scope and the persona layer: Build scope
