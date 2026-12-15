"""Platform-shaped fixture tables: same table and column names as the real landing tables.

Each function turns the business truth from generate.py into one source's tables.
Names checked against the official docs on 2026-12-14 (see docs/CHANGELOG.md, step 1).
"""

from __future__ import annotations

import random
import uuid
import zlib
from collections import Counter
from datetime import UTC, timedelta
from zoneinfo import ZoneInfo

from fixtures import generate as g
from fixtures.generate import (
    STAGES,
    Channel,
    Person,
    Unit,
    apportion,
    day,
)

GOOGLE_CUSTOMER_ID = 1234567890
# Ad, keyword and campaign tables: kept from the first month only, as the real snapshots and
# history tables hold one current copy rather than one per month.
DIMENSION_TABLES = {
    "google_ads/ads_Campaign",
    "google_ads/ads_Ad",
    "google_ads/ads_Keyword",
    "facebook_ads/ad_history",
    "facebook_ads/creative_history",
    "tiktok_ads/ad_history",
    "snapchat_ads/ad_history",
    "snapchat_ads/creative_history",
    "apple_search_ads/keyword_history",
}
APP_APPLE_ID = 6400000000
PLAY_PACKAGE = "au.com.paytime.paid2day"
SITE = "https://paid2day.com.au"


def tables(rng: random.Random, channels: list[Channel], people: list[Person]) -> dict:
    ch = {c.key: c for c in channels}
    out: dict[str, list[dict]] = {}
    out |= google_ads(rng, ch["google_search"], ch["google_app"])
    out |= meta(rng, ch["meta"])
    out |= tiktok(rng, ch["tiktok"])
    out |= snapchat(rng, ch["snapchat"])
    out |= apple_search_ads(rng, ch["apple_search_ads"])
    out |= affiliates(ch["affiliates"])
    out |= singular(rng, people)
    out |= search_console(rng)
    out |= ga4_sessions(rng, people)
    out |= app_store(rng, people)
    out |= google_play(rng, people)
    out |= seo_cost()
    return out


def platform_id(unit_id: str, digits: int) -> str:
    """Stable fake numeric ID for a unit, shared by platform tables and Singular."""
    return str(10 ** (digits - 1) + zlib.crc32(unit_id.encode()) * 7919 % 10 ** (digits - 1))


AD_ID_DIGITS = {"google_app": 12, "google_search": 12, "meta": 18, "tiktok": 19}


def ad_id(channel: str, u: Unit) -> str:
    """The platform's ad ID for a unit; Singular reports the same ID."""
    if channel == "snapchat":
        return _snap_uuid(u.id)
    return platform_id(u.id, AD_ID_DIGITS[channel])


def _daily(rng: random.Random, total: int) -> list[int]:
    """Split a monthly integer total into uneven daily parts that sum exactly."""
    return apportion(total, [rng.uniform(0.6, 1.4) for _ in range(g.MONTH.days)])


def _unit_days(rng, u: Unit, spend_scale: int):
    """Yield (date, spend in scale units, impressions, clicks) per day for one unit."""
    spend = _daily(rng, u.spend * spend_scale)
    imps = _daily(rng, u.impressions)
    clicks = _daily(rng, u.clicks)
    for d in range(g.MONTH.days):
        yield day(d), spend[d], imps[d], clicks[d]


def _money(cents: int) -> str:
    return f"{cents / 100:.2f}"


# --- Google Ads: BigQuery Data Transfer (tables p_ads_<Table>_<customer_id>) ----------------


def google_ads(rng, search: Channel, app: Channel) -> dict:
    campaigns = {"brand": 20_000_000_001, "generic": 20_000_000_002, "app": 20_000_000_003}
    camp_rows = [
        {
            "customer_id": GOOGLE_CUSTOMER_ID,
            "campaign_id": campaigns["brand"],
            "campaign_name": "P2D | Search | Brand",
            "campaign_advertising_channel_type": "SEARCH",
        },
        {
            "customer_id": GOOGLE_CUSTOMER_ID,
            "campaign_id": campaigns["generic"],
            "campaign_name": "P2D | Search | Generic",
            "campaign_advertising_channel_type": "SEARCH",
        },
        {
            "customer_id": GOOGLE_CUSTOMER_ID,
            "campaign_id": campaigns["app"],
            "campaign_name": "P2D | App | Installs",
            "campaign_advertising_channel_type": "MULTI_CHANNEL",
        },
    ]
    camp_stats: Counter = Counter()
    ads, ad_stats, kws, kw_stats, terms = [], [], [], [], []
    units = [(u, "brand" if u.theme == "brand" else "generic") for u in search.units]
    units += [(u, "app") for u in app.units]
    for u, camp in units:
        cid = campaigns[camp]
        aid = platform_id(u.id, AD_ID_DIGITS["google_app"])
        ad_group_id = platform_id(u.id + "_ag", 11)
        crit_id = platform_id(u.id + "_kw", 12)
        is_app = camp == "app"
        ads.append(
            {
                "customer_id": GOOGLE_CUSTOMER_ID,
                "campaign_id": cid,
                "ad_group_id": ad_group_id,
                "ad_group_ad_ad_id": aid,
                "ad_group_ad_ad_type": "APP_AD" if is_app else "RESPONSIVE_SEARCH_AD",
                "ad_group_ad_ad_responsive_search_ad_headlines": ""
                if is_app
                else f'["{u.name.title()}", "Fixed 5% fee, no interest", "Paid2Day"]',
                "ad_group_ad_ad_responsive_search_ad_descriptions": ""
                if is_app
                else '["Get part of your pay before payday. Fee shown up front."]',
                "ad_group_ad_ad_app_ad_headlines": f'["{u.name}"]' if is_app else "",
                "ad_group_ad_ad_app_ad_descriptions": '["A fixed 5% fee, shown before you accept."]'
                if is_app
                else "",
            }
        )
        if not is_app:
            kws.append(
                {
                    "customer_id": GOOGLE_CUSTOMER_ID,
                    "campaign_id": cid,
                    "ad_group_id": ad_group_id,
                    "ad_group_criterion_criterion_id": crit_id,
                    "ad_group_criterion_keyword_text": u.name,
                    "ad_group_criterion_keyword_match_type": u.match_type,
                }
            )
        for d, micros, imps, clicks in _unit_days(rng, u, 1_000_000):
            base = {
                "customer_id": GOOGLE_CUSTOMER_ID,
                "campaign_id": cid,
                "ad_group_id": ad_group_id,
                "segments_date": d.isoformat(),
                "metrics_cost_micros": micros,
                "metrics_impressions": imps,
                "metrics_clicks": clicks,
            }
            ad_stats.append({"ad_group_ad_ad_id": aid, **base})
            if not is_app:
                kw_stats.append({"ad_group_criterion_criterion_id": crit_id, **base})
            for metric, v in [("cost", micros), ("imps", imps), ("clicks", clicks)]:
                camp_stats[(cid, d.isoformat(), metric)] += v
        if not is_app:
            terms += _search_terms(rng, u, cid, ad_group_id, aid, crit_id)
    days = sorted({(cid, d) for cid, d, _ in camp_stats})
    campaign_stats = [
        {
            "customer_id": GOOGLE_CUSTOMER_ID,
            "campaign_id": cid,
            "segments_date": d,
            "segments_ad_network_type": "SEARCH" if cid != campaigns["app"] else "MIXED",
            "metrics_cost_micros": camp_stats[(cid, d, "cost")],
            "metrics_impressions": camp_stats[(cid, d, "imps")],
            "metrics_clicks": camp_stats[(cid, d, "clicks")],
        }
        for cid, d in days
    ]
    return {
        "google_ads/ads_Campaign": _daily_snapshots(camp_rows),
        "google_ads/ads_CampaignBasicStats": campaign_stats,
        "google_ads/ads_Ad": _daily_snapshots(ads),
        "google_ads/ads_AdBasicStats": ad_stats,
        "google_ads/ads_Keyword": _daily_snapshots(kws),
        "google_ads/ads_KeywordBasicStats": kw_stats,
        "google_ads/ads_SearchQueryStats": terms,
    }


def _daily_snapshots(rows: list[dict]) -> list[dict]:
    """The Google Ads transfer re-writes dimension tables every day; _LATEST_DATE marks the
    newest copy. Two days are enough to break any join that doesn't filter to the latest."""
    days = ("2026-11-29", "2026-11-30")
    return [{**r, "_DATA_DATE": d, "_LATEST_DATE": days[-1]} for d in days for r in rows]


def _older_version(rows: list[dict], at_key: str, at: str, name_key: str) -> list[dict]:
    """Fivetran history tables keep one row per edit. Prepend an older version of the first
    row, renamed, so any join that doesn't pick the latest version double counts spend."""
    old = {**rows[0], at_key: at, name_key: f"{rows[0][name_key]} (old)"}
    return [old, *rows]


def _search_terms(rng, u: Unit, cid, ad_group_id, aid, crit_id) -> list[dict]:
    terms = u.search_terms or [(u.name, u.spend, u.signed_up, u.funded)]
    spends = [s for _, s, _, _ in terms]
    rows = []
    for (term, spend, _, _), clicks, imps in zip(
        terms, apportion(u.clicks, spends), apportion(u.impressions, spends), strict=True
    ):
        t = Unit(term, term, spend, 0, clicks=clicks, impressions=imps)
        for d, micros, i, k in _unit_days(rng, t, 1_000_000):
            rows.append(
                {
                    "customer_id": GOOGLE_CUSTOMER_ID,
                    "campaign_id": cid,
                    "ad_group_id": ad_group_id,
                    "ad_group_ad_ad_id": aid,
                    "segments_date": d.isoformat(),
                    "search_term_view_search_term": term,
                    "search_term_view_status": "NONE",
                    "segments_search_term_match_type": u.match_type,
                    "segments_keyword_ad_group_criterion": (
                        f"customers/{GOOGLE_CUSTOMER_ID}/adGroupCriteria/{ad_group_id}~{crit_id}"
                    ),
                    "metrics_cost_micros": micros,
                    "metrics_impressions": i,
                    "metrics_clicks": k,
                }
            )
    return rows


# --- Fivetran: Meta, TikTok, Snapchat --------------------------------------------------------


def meta(rng, c: Channel) -> dict:
    """Fivetran facebook_ads. shortcut: spend as decimal A$; Fivetran's docs don't state the
    unit for report spend, so confirm on the first real sync (step 7)."""
    report, ads, creatives = [], [], []
    for u in c.units:
        aid, creative_id = ad_id("meta", u), platform_id(u.id + "_cr", 18)
        ads.append(
            {
                "id": aid,
                "updated_time": "2026-10-28T09:00:00+0000",
                "name": u.name,
                "creative_id": creative_id,
                "ad_set_id": "120200000000000001",
                "campaign_id": "120200000000000000",
            }
        )
        creatives.append(
            {
                "id": creative_id,
                "name": u.name,
                "title": u.name,
                "body": f"{u.name}. A fixed 5% fee, shown before you accept.",
            }
        )
        for d, cents, imps, clicks in _unit_days(rng, u, 100):
            report.append(
                {
                    "ad_id": aid,
                    "date": d.isoformat(),
                    "account_id": "act_1000000001",
                    "ad_name": u.name,
                    "adset_name": "AU | 18+ | Employed",
                    "spend": _money(cents),
                    "impressions": imps,
                    "inline_link_clicks": clicks,
                }
            )
    return {
        "facebook_ads/basic_ad": report,
        "facebook_ads/ad_history": ads,
        "facebook_ads/creative_history": creatives,
    }


def tiktok(rng, c: Channel) -> dict:
    """Fivetran tiktok_ads. shortcut: spend as decimal A$ (unit not stated in docs)."""
    report, ads = [], []
    for u in c.units:
        aid = ad_id("tiktok", u)
        ads.append(
            {
                "ad_id": aid,
                "updated_at": "2026-10-28 09:00:00",
                "ad_name": u.name,
                "ad_text": f"{u.name}. Fixed 5% fee.",
                "call_to_action": "DOWNLOAD_NOW",
                "adgroup_id": "1800000000000000001",
                "campaign_id": "1800000000000000000",
            }
        )
        for d, cents, imps, clicks in _unit_days(rng, u, 100):
            report.append(
                {
                    "ad_id": aid,
                    "stat_time_day": f"{d.isoformat()} 00:00:00",
                    "spend": _money(cents),
                    "impressions": imps,
                    "clicks": clicks,
                }
            )
    return {
        "tiktok_ads/ad_report_daily": report,
        "tiktok_ads/ad_history": _older_version(
            ads, "updated_at", "2026-10-20 09:00:00", "ad_name"
        ),
    }


def snapchat(rng, c: Channel) -> dict:
    """Fivetran snapchat_ads. Spend is in micro-dollars."""
    report, ads, creatives = [], [], []
    for u in c.units:
        aid, creative_id = ad_id("snapchat", u), _snap_uuid(u.id + "_cr")
        ads.append(
            {
                "id": aid,
                "updated_at": "2026-10-28 09:00:00",
                "name": u.name,
                "creative_id": creative_id,
                "ad_squad_id": _snap_uuid("squad"),
            }
        )
        creatives.append(
            {
                "id": creative_id,
                "name": u.name,
                "headline": u.name[:34],
                "call_to_action": "INSTALL_NOW",
                "brand_name": "Paid2Day",
            }
        )
        for d, micros, imps, swipes in _unit_days(rng, u, 1_000_000):
            report.append(
                {
                    "ad_id": aid,
                    "date": d.isoformat(),
                    "spend": micros,
                    "impressions": imps,
                    "swipes": swipes,
                }
            )
    return {
        "snapchat_ads/ad_daily_report": report,
        "snapchat_ads/ad_history": _older_version(ads, "updated_at", "2026-10-20 09:00:00", "name"),
        "snapchat_ads/creative_history": creatives,
    }


def _snap_uuid(key: str) -> str:
    return str(uuid.uuid5(uuid.NAMESPACE_URL, f"snap/{key}"))


# --- Apple Search Ads (Fivetran apple_search_ads) ---------------------------------------------


def apple_search_ads(rng, c: Channel) -> dict:
    keywords, report, terms = [], [], []
    for u in c.units:
        kw_id = platform_id(u.id, 10)
        keywords.append(
            {
                "id": kw_id,
                "modification_time": "2026-10-28T09:00:00.000",
                "text": u.name,
                "match_type": u.match_type,
                "ad_group_id": "1500000001",
                "campaign_id": "1400000001",
            }
        )
        installs = _daily(rng, u.downloads)
        for (d, cents, imps, taps), dl in zip(_unit_days(rng, u, 100), installs, strict=True):
            metrics = {
                "local_spend_amount": _money(cents),
                "local_spend_currency": "AUD",
                "impressions": imps,
                "taps": taps,
                "tap_installs": dl,
                "new_downloads": dl,
                "redownloads": 0,
            }
            report.append({"id": kw_id, "date": d.isoformat(), **metrics})
            terms.append(
                {
                    "date": d.isoformat(),
                    "campaign_id": "1400000001",
                    "ad_group_id": "1500000001",
                    "keyword_id": kw_id,
                    "keyword": u.name,
                    "match_type": u.match_type,
                    "search_term_text": u.name,
                    "search_term_source": "TARGETED",
                    **metrics,
                }
            )
    return {
        "apple_search_ads/keyword_history": _older_version(
            keywords, "modification_time", "2026-10-20T09:00:00.000", "text"
        ),
        "apple_search_ads/keyword_report": report,
        "apple_search_ads/search_term_report": terms,
    }


def affiliates(c: Channel) -> dict:
    """Monthly CSV uploaded by hand (no affiliate API in v1)."""
    return {
        "affiliates/monthly_upload": [
            {
                "month": f"{g.MONTH.start:%Y-%m}",
                "partner": u.name,
                "spend_aud": f"{u.spend:.2f}",
                "impressions": u.impressions,
                "clicks": u.clicks,
                "leads": u.signed_up,
            }
            for u in c.units
        ]
    }


# --- Singular ---------------------------------------------------------------------------------

EVENT_NAMES = [
    "__INSTALL__",
    "sign_up_started",
    "account_created",
    "signed_up",
    "bank_connected",
    "approved",
    "kyc_passed",
    "first_advance_funded",
]


SYDNEY = ZoneInfo("Australia/Sydney")


def _utc(t) -> str:
    """People's times are Sydney local; Singular exports UTC."""
    return t.replace(tzinfo=SYDNEY).astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%S")


def singular(rng, people: list[Person]) -> dict:
    """One row per attributed event.

    shortcut: column names are ours; Singular's ETL schema page could not be fetched.
    Check against the real export in step 6 and rename here.
    """
    rows = []
    for p in people:
        u = p.unit
        aid = ad_id(p.channel, u) if u and not u.match_type and p.channel != "affiliates" else ""
        modelled = (
            p.platform == "ios"
            and p.channel not in ("apple_search_ads",)
            and (p.network != "Organic")
            and zlib.crc32(p.device_id.encode()) % 100 < 65
        )
        for i, t in enumerate(p.times):
            rows.append(
                {
                    "event_utc_timestamp": _utc(t),
                    "event_name": EVENT_NAMES[i],
                    "device_id": p.device_id,
                    "custom_user_id": p.user_id if i >= STAGES.index("signed_up") else "",
                    "platform": p.platform,
                    "partner_name": p.network,
                    "campaign_name": _campaign_name(p),
                    "ad_id": aid,
                    "ad_name": u.name if u and not u.match_type else "",
                    "keyword": u.name if u and u.match_type else "",
                    "search_term": p.search_term if p.channel == "google_search" else "",
                    "is_organic": p.network == "Organic",
                    "is_modelled": modelled,
                    "referrer": "paid2day.com.au"
                    if p.channel == "organic_seo_web" and p.platform == "android"
                    else "",
                }
            )
        if len(p.times) == len(EVENT_NAMES) and zlib.crc32(p.device_id.encode()) % 40 == 0:
            rows.append(_second_phone(p))
    if g.MONTH is g.NOVEMBER:
        rows += _unknown_partner_installs()
    return {"singular/attributed_events": rows}


def _unknown_partner_installs() -> list[dict]:
    """Three installs from a network the channel mapping doesn't know, so they must surface as
    channel "other" rather than drop out of the money view and funnel."""
    return [
        {
            "event_utc_timestamp": f"2026-11-{10 + i}T02:00:00",
            "event_name": "__INSTALL__",
            "device_id": str(uuid.uuid5(uuid.NAMESPACE_URL, f"unknown-partner/{i}")),
            "custom_user_id": "",
            "platform": "android",
            "partner_name": "NewNetwork",
            "campaign_name": "NN | Test",
            "ad_id": "",
            "ad_name": "",
            "keyword": "",
            "search_term": "",
            "is_organic": False,
            "is_modelled": False,
            "referrer": "",
        }
        for i in range(3)
    ]


def _second_phone(p: Person) -> dict:
    """A funded borrower who later signs in on a new phone: a second device with the same
    borrower ID, so ledger joins must pick one device per borrower.
    shortcut: "login" is our event name; check the app's real event names in step 6."""
    return {
        "event_utc_timestamp": _utc(p.times[-1] + timedelta(days=1)),
        "event_name": "login",
        "device_id": str(uuid.uuid5(uuid.NAMESPACE_URL, f"second-phone/{p.device_id}")),
        "custom_user_id": p.user_id,
        "platform": p.platform,
        "partner_name": "Organic",
        "campaign_name": "",
        "ad_id": "",
        "ad_name": "",
        "keyword": "",
        "search_term": "",
        "is_organic": True,
        "is_modelled": False,
        "referrer": "",
    }


def _campaign_name(p: Person) -> str:
    return {
        "google_search": "P2D | Search | Brand"
        if p.unit and p.unit.theme == "brand"
        else "P2D | Search | Generic",
        "google_app": "P2D | App | Installs",
        "meta": "P2D | Meta | Installs",
        "tiktok": "P2D | TikTok | Installs",
        "snapchat": "P2D | Snap | Installs",
        "apple_search_ads": "P2D | ASA | Search",
        "affiliates": p.unit.name if p.unit else "",
    }.get(p.channel, "")


# --- Organic: Search Console, GA4, App Store, Google Play, SEO cost --------------------------

SEO_QUERIES = [  # query, page, monthly impressions, clicks, average position
    ("paid2day", "/", 9_000, 3_150, 1.1),
    ("paid 2 day", "/", 2_400, 760, 1.3),
    ("paid2day app", "/", 1_500, 540, 1.2),
    ("paytime pay advance", "/how-it-works", 900, 260, 1.8),
    ("pay advance app", "/pay-advance", 41_000, 980, 6.4),
    ("pay advance for nurses", "/pay-advance-for-nurses", 3_200, 310, 3.2),
    ("cash before payday", "/blog/bills-before-payday", 18_000, 520, 8.1),
    ("how to get paid early", "/blog/bills-before-payday", 12_500, 410, 7.5),
    ("wage advance australia", "/pay-advance", 9_800, 290, 9.3),
    ("beforepay alternative", "/pay-advance", 4_100, 230, 5.6),
    ("pay advance fees", "/fees", 3_300, 260, 4.2),
    ("advance on pay no interest", "/fees", 5_200, 150, 11.4),
]


def search_console(rng) -> dict:
    """Search Console bulk export, table searchdata_url_impression."""
    rows = []
    entries = [(q, page, imps, clicks, pos) for q, page, imps, clicks, pos in SEO_QUERIES]
    entries.append(("", "/pay-advance", 14_000, 300, 9.0))  # anonymised queries
    for q, page, imps, clicks, pos in entries:
        for device, share in [("MOBILE", 0.78), ("DESKTOP", 0.22)]:
            di, dc = _daily(rng, round(imps * share)), _daily(rng, round(clicks * share))
            for d in range(g.MONTH.days):
                rows.append(
                    {
                        "data_date": day(d).isoformat(),
                        "site_url": "sc-domain:paid2day.com.au",
                        "url": SITE + page,
                        "query": q,
                        "is_anonymized_query": q == "",
                        "is_anonymized_discover": False,
                        "country": "aus",
                        "search_type": "WEB",
                        "device": device,
                        "impressions": di[d],
                        "clicks": min(dc[d], di[d]),
                        "sum_position": round((pos - 1) * di[d]),
                    }
                )
    return {"search_console/searchdata_url_impression": rows}


def ga4_sessions(rng, people: list[Person]) -> dict:
    """GA4 website sessions with store-badge clicks.

    shortcut: one flat row per session; the real GA4 export is nested events
    (events_YYYYMMDD with event_params), so staging is rewritten in step 5.
    """
    web_installs = Counter(p.channel for p in people)
    pages = sorted({page for _, page, *_ in SEO_QUERIES})
    rows = []
    for source, medium, sessions, installs in [
        ("google", "organic", 7_400, web_installs["organic_seo_web"]),
        ("finder.com.au", "referral", 1_300, web_installs["organic_referral"]),
        ("(direct)", "(none)", 2_100, 300),
        ("google", "cpc", 4_700, web_installs["google_search"]),
    ]:
        badge = installs * 2  # about half of store-badge clicks turn into an install
        for i in range(sessions):
            clicked = i < badge
            rows.append(
                {
                    "event_date": day(rng.randrange(g.MONTH.days)).strftime("%Y%m%d"),
                    "user_pseudo_id": f"{rng.getrandbits(31)}.{rng.getrandbits(31)}",
                    "ga_session_id": rng.getrandbits(31),
                    "session_source": source,
                    "session_medium": medium,
                    "landing_page": rng.choice(pages),
                    "store_badge_click": clicked,
                    "click_id": f"p2d_{rng.getrandbits(48):012x}" if clicked else "",
                }
            )
    return {"ga4/sessions": rows}


# Which store source a paid or organic install shows up under in the store's own report.
IOS_SOURCE = {
    "apple_search_ads": "App Store search",
    "organic_app_store_search": "App Store search",
    "organic_app_store_browse": "App Store browse",
    "organic_seo_web": "Web referrer",
    "organic_referral": "Web referrer",
    "google_search": "Web referrer",
    "affiliates": "Web referrer",
    "organic_direct": "Unavailable",
}
PLAY_SOURCE = {
    "organic_play_search": "Google Play search",
    "organic_play_explore": "Google Play explore",
    "organic_seo_web": "Third-party referrals",
    "organic_referral": "Third-party referrals",
    "google_search": "Third-party referrals",
    "affiliates": "Third-party referrals",
}


def app_store(rng, people: list[Person]) -> dict:
    """App Store Connect Analytics Reports: App Downloads, standard report (first-time only)."""
    counts = Counter(
        (IOS_SOURCE.get(p.channel, "App referrer"), p.times[0].date())
        for p in people
        if p.platform == "ios"
    )
    rows = [
        {
            "Date": d.isoformat(),
            "App Name": "Paid2Day",
            "App Apple Identifier": APP_APPLE_ID,
            "Download Type": "First-time Download",
            "App Version": "3.4.0",
            "Device": "iPhone",
            "Platform Version": "iOS 26.1",
            "Source Type": src,
            "Page Type": "Product page",
            "Pre-Order": "",
            "Territory": "AU",
            "Counts": n,
        }
        for (src, d), n in sorted(counts.items(), key=lambda kv: (kv[0][1], kv[0][0]))
    ]
    return {"app_store/app_downloads_standard": rows}


def google_play(rng, people: list[Person]) -> dict:
    """Play Console store_performance_<package>_<yyyyMM>_traffic_source.csv."""
    counts = Counter(
        (PLAY_SOURCE.get(p.channel, "Other"), p.times[0].date())
        for p in people
        if p.platform == "android"
    )
    rows = []
    for (src, d), n in sorted(counts.items(), key=lambda kv: (kv[0][1], kv[0][0])):
        visitors = round(n / rng.uniform(0.25, 0.4))
        rows.append(
            {
                "Date": d.isoformat(),
                "Package name": PLAY_PACKAGE,
                "Traffic source": src,
                "Search term": "",
                "UTM source": "",
                "UTM campaign": "",
                "Store listing acquisitions": n,
                "Store listing visitors": visitors,
                "Store listing conversion rate": f"{n / visitors:.4f}",
            }
        )
    return {
        f"google_play/store_performance_{PLAY_PACKAGE}_{g.MONTH.start:%Y%m}_traffic_source": rows
    }


def seo_cost() -> dict:
    """Monthly SEO spend from a Google Sheet, so SEO gets a cost per funded."""
    month = f"{g.MONTH.start:%Y-%m}"
    return {
        "seo_cost/monthly": [
            {"month": month, "item": "Content writing", "cost_aud": "3000.00"},
            {"month": month, "item": "SEO agency retainer", "cost_aud": "2500.00"},
            {"month": month, "item": "SEO tools", "cost_aud": "400.00"},
        ]
    }


# --- AI tagger output ----------------------------------------------------------------------
# What ai/tagging.py would write for each ad, so the scoring models have tags to rank. One tag
# per group (ai/taxonomy.py): angle, persona, hook, format, length, tone.
FAKE_TAGS = {
    "gapp_ag_bills": "bills_before_payday none pain_callout asset_group not_video relief",
    "gapp_ag_surprise": "surprise_expense none question asset_group not_video relief",
    "gapp_ag_fixed_fee": "fixed_fee none number_led asset_group not_video control",
    "meta_rent_due": "bills_before_payday parent pain_callout talking_head under_15s relief",
    "meta_car_broke": (
        "surprise_expense transport_logistics skit_pov talking_head 15_30s frustration"
    ),
    "meta_overdraft": "cheaper_than_overdraft none question talking_head 15_30s frustration",
    "meta_carousel_bills": "bills_before_payday none number_led carousel not_video control",
    "meta_fixed_fee": "fixed_fee none number_led static_image not_video control",
    "meta_school_costs": "surprise_expense parent pain_callout talking_head 15_30s relief",
    "tt_cash_minutes": "speed none screen_recording app_demo under_15s relief",
    "tt_aged_care_day": "budgeting_control nurse_aged_care skit_pov talking_head over_30s control",
    "sc_budget_nurse": "budgeting_control nurse_aged_care testimonial green_screen 15_30s control",
    "sc_bills_tuesday": "bills_before_payday none pain_callout talking_head under_15s frustration",
}
TAG_GROUPS = ("angle", "persona", "hook", "format", "length", "tone")


def ai_tables(channels: list[Channel]) -> dict:
    """The tagger's output for every ad, and one reviewer correction to show they override."""
    from ai.taxonomy import TAXONOMY

    tags = []
    for c in channels:
        for u in c.units:
            if u.id not in FAKE_TAGS:
                continue
            for i, (group, tag) in enumerate(zip(TAG_GROUPS, FAKE_TAGS[u.id].split(), strict=True)):
                assert tag in TAXONOMY[group], (u.id, group, tag)
                tags.append(
                    {
                        "ad_id": ad_id(c.key, u),
                        "channel": c.key,
                        "tag_group": group,
                        "tag": tag,
                        "confidence": f"{0.95 - 0.05 * (i % 4):.2f}",
                        "model": "fixture",
                        "tagged_at": "2026-12-01 09:00:00",
                    }
                )
    snap = next(c for c in channels if c.key == "snapchat")
    bills = next(u for u in snap.units if u.id == "sc_bills_tuesday")
    corrections = [
        {
            "ad_id": ad_id("snapchat", bills),
            "tag_group": "tone",
            "tag": "relief",
            "corrected_by": "Growth marketer",
            "corrected_at": "2026-12-02 10:00:00",
            "note": "Ends on the relief beat, not the frustration",
        }
    ]
    return {"ai/creative_tags": tags, "ai/tag_corrections": corrections}
