"""The fixtures reproduce the mockup's Base case and hold no personal data.

Expected numbers are copied from docs/mockup/*.dc.html, not from the generator.
"""

import re
from collections import Counter, defaultdict
from decimal import Decimal

import pytest

from fixtures import generate

# Main.dc.html: spend, downloads, signed up, funded, fees to date
MAIN = {
    "apple_search_ads": (7_423, 1_361, 844, 276, 7_176),
    "google_app": (15_907, 3_608, 1_615, 382, 9_932),
    "meta": (44_541, 4_521, 2_613, 797, 20_722),
    "tiktok": (8_484, 833, 444, 125, 3_250),
    "snapchat": (8_484, 902, 451, 119, 3_094),
    "affiliates": (5_302, 215, 142, 49, 1_274),
    "google_search": (15_907, 577, 373, 127, 3_302),
}
# Funnel.dc.html, all paid channels
FUNNEL = {
    "__INSTALL__": 12_017,
    "sign_up_started": 9_533,
    "account_created": 8_103,
    "signed_up": 6_482,
    "bank_connected": 4_213,
    "approved": 2_398,
    "kyc_passed": 2_206,
    "first_advance_funded": 1_875,
}
PERSONAL = re.compile(
    r"first_name|last_name|full_name|surname|dob|birth|address|street|email|phone|mobile"
    r"|postcode|passport|licence|tax_file|employer_name|income",
    re.I,
)
PEOPLE_TABLES = ("loan_ledger/", "singular/")  # here even a bare "name" column is a person


@pytest.fixture(scope="module")
def t():
    """November alone: the month the mockup's numbers describe."""
    return generate.build([generate.NOVEMBER])


def channel_of(row) -> str | None:
    """Our channel key for a Singular row (Google splits by campaign)."""
    p = row["partner_name"]
    if p == "AdWords":
        return "google_search" if "Search" in row["campaign_name"] else "google_app"
    return {
        "Apple Search Ads": "apple_search_ads",
        "Facebook": "meta",
        "TikTok": "tiktok",
        "Snapchat": "snapchat",
        "Affiliates": "affiliates",
    }.get(p)


def _sum(rows, col, scale=1) -> Decimal:
    return sum(Decimal(str(r[col])) for r in rows) / scale


def test_spend_per_channel_matches_money_view(t):
    g_ads = t["google_ads/ads_AdBasicStats"]
    app_ads = {
        r["ad_group_ad_ad_id"]
        for r in t["google_ads/ads_Ad"]
        if r["ad_group_ad_ad_type"] == "APP_AD"
    }
    spend = {
        "google_search": _sum(t["google_ads/ads_KeywordBasicStats"], "metrics_cost_micros", 10**6),
        "google_app": _sum(
            [r for r in g_ads if r["ad_group_ad_ad_id"] in app_ads], "metrics_cost_micros", 10**6
        ),
        "meta": _sum(t["facebook_ads/basic_ad"], "spend"),
        "tiktok": _sum(t["tiktok_ads/ad_report_daily"], "spend"),
        "snapchat": _sum(t["snapchat_ads/ad_daily_report"], "spend", 10**6),
        "apple_search_ads": _sum(t["apple_search_ads/keyword_report"], "local_spend_amount"),
        "affiliates": _sum(t["affiliates/monthly_upload"], "spend_aud"),
    }
    assert spend == {k: v[0] for k, v in MAIN.items()}
    assert sum(spend.values()) == 106_048
    campaign_total = _sum(t["google_ads/ads_CampaignBasicStats"], "metrics_cost_micros", 10**6)
    assert campaign_total == spend["google_search"] + spend["google_app"]


def test_funnel_per_channel_and_total(t):
    by = defaultdict(Counter)
    for r in t["singular/attributed_events"]:
        by[channel_of(r)][r["event_name"]] += 1
    for key, (_, downloads, signed, funded, _) in MAIN.items():
        c = by[key]
        assert (c["__INSTALL__"], c["signed_up"], c["first_advance_funded"]) == (
            downloads,
            signed,
            funded,
        ), key
    paid = sum((by[k] for k in MAIN), Counter())
    assert {e: paid[e] for e in FUNNEL} == FUNNEL


def test_impressions_and_clicks_total(t):
    rows = [
        (t["google_ads/ads_AdBasicStats"], "metrics_impressions", "metrics_clicks"),
        (t["facebook_ads/basic_ad"], "impressions", "inline_link_clicks"),
        (t["tiktok_ads/ad_report_daily"], "impressions", "clicks"),
        (t["snapchat_ads/ad_daily_report"], "impressions", "swipes"),
        (t["apple_search_ads/keyword_report"], "impressions", "taps"),
    ]
    rows.append((t["affiliates/monthly_upload"], "impressions", "clicks"))
    imps = sum(_sum(r, i) for r, i, _ in rows)
    clicks = sum(_sum(r, c) for r, _, c in rows)
    assert imps == 4_943_986
    assert clicks == 53_358


def test_fees_per_channel_match_money_view(t):
    funded_channel = {
        r["custom_user_id"]: channel_of(r)
        for r in t["singular/attributed_events"]
        if r["event_name"] == "first_advance_funded"
    }
    fees = Counter()
    for a in t["loan_ledger/advances"]:
        fees[funded_channel[a["borrower_id"]]] += Decimal(a["fee_aud"])
    assert {k: fees[k] for k in MAIN} == {k: v[4] for k, v in MAIN.items()}
    assert sum(fees[k] for k in MAIN) == 48_750


# Ads.dc.html: ad name -> spend, CTR %, cost per download, funded
ADS = {
    "Rent's due Thursday, pay's Friday": (6_120, 1.42, 7.90, 148),
    "Car broke down before payday": (5_480, 1.18, 9.40, 104),
    "Skip the overdraft fee": (3_950, 1.05, 10.20, 71),
    "Cash in minutes": (4_200, 1.65, 8.10, 52),
    "Budget like a nurse": (2_860, 0.88, 9.80, 22),
}


def test_named_ads_match_leaderboard(t):
    events = Counter((r["ad_name"], r["event_name"]) for r in t["singular/attributed_events"])
    reports = {
        "facebook_ads/basic_ad": ("ad_name", "spend", 1, "inline_link_clicks"),
        "tiktok_ads/ad_report_daily": (None, "spend", 1, "clicks"),
        "snapchat_ads/ad_daily_report": (None, "spend", 10**6, "swipes"),
    }
    names = {r["ad_id"]: r["ad_name"] for r in t["singular/attributed_events"] if r["ad_id"]}
    stats = defaultdict(lambda: [Decimal(0), 0, 0])
    for table, (_, spend_col, scale, click_col) in reports.items():
        for r in t[table]:
            s = stats[names[r["ad_id"]]]
            s[0] += Decimal(str(r[spend_col])) / scale
            s[1] += r["impressions"]
            s[2] += r[click_col]
    for name, (spend, ctr, cpd, funded) in ADS.items():
        s, imps, clicks = stats[name]
        assert s == spend, name
        assert round(100 * clicks / imps, 2) == ctr, name
        assert abs(spend / events[(name, "__INSTALL__")] - cpd) <= 0.015, name
        assert events[(name, "first_advance_funded")] == funded, name


# Ads.dc.html keyword table: keyword or search term -> spend, signed up, funded
KEYWORDS = {
    ("google_search", "paid2day"): (246, 120, 41),
    ("apple_search_ads", "pay advance app"): (2_140, 236, 82),
    ("apple_search_ads", "beforepay"): (1_380, 118, 39),
    ("google_search", "cash before payday"): (3_900, 92, 30),
    ("google_search", "emergency money"): (2_600, 61, 14),
}


def test_keywords_and_risky_search_term(t):
    ev = Counter(
        (channel_of(r), r["keyword"], r["event_name"]) for r in t["singular/attributed_events"]
    )
    g_ids = {
        r["ad_group_criterion_criterion_id"]: r["ad_group_criterion_keyword_text"]
        for r in t["google_ads/ads_Keyword"]
    }
    spend = Counter()
    for r in t["google_ads/ads_KeywordBasicStats"]:
        spend[("google_search", g_ids[r["ad_group_criterion_criterion_id"]])] += (
            Decimal(r["metrics_cost_micros"]) / 10**6
        )
    a_ids = {r["id"]: r["text"] for r in t["apple_search_ads/keyword_history"]}
    for r in t["apple_search_ads/keyword_report"]:
        spend[("apple_search_ads", a_ids[r["id"]])] += Decimal(r["local_spend_amount"])
    for (ch, kw), (s, signed, funded) in KEYWORDS.items():
        assert spend[(ch, kw)] == s, kw
        assert (ev[(ch, kw, "signed_up")], ev[(ch, kw, "first_advance_funded")]) == (
            signed,
            funded,
        ), kw

    term = "loan no credit check"
    term_spend = sum(
        Decimal(r["metrics_cost_micros"]) / 10**6
        for r in t["google_ads/ads_SearchQueryStats"]
        if r["search_term_view_search_term"] == term
    )
    st = Counter(
        r["event_name"] for r in t["singular/attributed_events"] if r["search_term"] == term
    )
    assert (term_spend, st["signed_up"], st["first_advance_funded"]) == (1_150, 46, 0)


def test_no_personal_fields_and_ids_masked(t):
    for name, rows in t.items():
        for col in rows[0]:
            assert not PERSONAL.search(col), f"{name}.{col}"
            assert not (name.startswith(PEOPLE_TABLES) and col.lower() == "name"), name
    masked = re.compile(r"^P2D-\d{5}$")
    ids = [r["borrower_id"] for r in t["loan_ledger/borrowers"]]
    ids += [r["custom_user_id"] for r in t["singular/attributed_events"] if r["custom_user_id"]]
    assert ids and all(masked.match(i) for i in ids)


def test_ledger_has_cases_the_guardrails_need(t):
    borrowers = t["loan_ledger/borrowers"]
    adv = t["loan_ledger/advances"]
    assert len({b["borrower_id"] for b in borrowers}) == len(borrowers)
    assert {a["borrower_id"] for a in adv if a["advance_seq"] == 1} == {
        b["borrower_id"] for b in borrowers
    }
    assert any(a["consecutive_advance_n"] >= 3 for a in adv)  # rule 6
    assert any(a["days_in_arrears"] > 0 for a in adv)
    assert any(b["hardship_flag"] for b in borrowers)
    for col in ("age_band", "sa4_name", "anzsco_group", "employer_industry_anzsic", "pay_cycle"):
        assert all(b[col] for b in borrowers), col


def test_app_store_search_minus_search_ads_is_organic_search(t):
    store_search = sum(
        r["Counts"]
        for r in t["app_store/app_downloads_standard"]
        if r["Source Type"] == "App Store search"
    )
    asa = sum(r["new_downloads"] for r in t["apple_search_ads/keyword_report"])
    assert store_search - asa == generate.ORGANIC["app_store_search"][0]


def test_both_months_build_with_unique_borrowers():
    full = generate.build()
    ids = [b["borrower_id"] for b in full["loan_ledger/borrowers"]]
    assert len(ids) == len(set(ids))
    months = {b["funded_at"][:7] for b in full["loan_ledger/borrowers"]}
    assert months == {"2026-08", "2026-11"}
    # Dimension tables keep one copy, from November.
    nov = generate.build([generate.NOVEMBER])
    assert full["google_ads/ads_Ad"] == nov["google_ads/ads_Ad"]
