"""Fake fixtures for two months: November 2026 reproduces the mockup's Base case; August 2026
is an older month, so its borrowers are 90+ days old by the ledger's as-of date.

Run: uv run python -m fixtures.generate   (writes CSVs under fixtures/<source>/)

Every table copies the name and columns of the real landing table, so step 7 swaps the
source and the dbt models do not change. No real people: borrower IDs are random masked IDs.
Organic numbers are invented (no mockup screen shows them).
"""

from __future__ import annotations

import csv
import random
import uuid
import zlib
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from pathlib import Path

SEED = 20261130
OUT = Path(__file__).resolve().parent
AS_OF = date(2026, 11, 30)  # the loan ledger's as-of date, for every month
FEE_RATE = 0.05
FEES_PER_FUNDED = 26  # Main.dc.html: fees to date = A$26 x funded, every channel

# Funnel.dc.html, all paid channels, last 30 days.
TOTALS = {
    "impressions": 4_943_986,
    "clicks": 53_358,
    "sign_up_started": 9_533,
    "account_created": 8_103,
    "bank_connected": 4_213,
    "approved": 2_398,
    "kyc_passed": 2_206,
}
STAGES = [
    "install",
    "sign_up_started",
    "account_created",
    "signed_up",
    "bank_connected",
    "approved",
    "kyc_passed",
    "first_advance_funded",
]


@dataclass
class Unit:
    """One ad, asset group, keyword or affiliate partner: the grain spend and installs meet."""

    id: str
    name: str
    spend: int
    funded: int
    downloads: int | None = None
    signed_up: int | None = None
    ctr: float | None = None  # only where the mockup fixes it
    match_type: str = ""
    theme: str = ""
    search_terms: list[tuple[str, int, int, int]] = field(default_factory=list)
    clicks: int = 0
    impressions: int = 0


@dataclass
class Channel:
    key: str
    name: str
    network: str  # Singular network name
    spend: int
    downloads: int
    signed_up: int
    funded: int
    bank_to_approved: float  # Funnel.dc.html drop-off table
    ctr: float  # assumed; only the total impressions are in the mockup
    ios_share: float
    units: list[Unit]


def _ad(id_, name, spend, funded, downloads=None, ctr=None):
    return Unit(id_, name, spend, funded, downloads=downloads, ctr=ctr)


def _kw(id_, text, theme, match, spend, signed_up, funded, terms=()):
    return Unit(
        id_,
        text,
        spend,
        funded,
        signed_up=signed_up,
        match_type=match,
        theme=theme,
        search_terms=list(terms),
    )


# Main.dc.html (channel totals) and Ads.dc.html (named ads and keywords). Units without
# downloads or sign-ups get them apportioned from the channel total.
CHANNELS = [
    Channel(
        "apple_search_ads",
        "Apple Search Ads",
        "Apple Search Ads",
        7_423,
        1_361,
        844,
        276,
        0.643,
        0.07,
        1.0,
        [
            _kw("asa_kw_pay_advance_app", "pay advance app", "generic", "BROAD", 2_140, 236, 82),
            _kw("asa_kw_beforepay", "beforepay", "competitor", "EXACT", 1_380, 118, 39),
            _kw("asa_kw_paid2day", "paid2day", "brand", "EXACT", 420, 210, 88),
            _kw("asa_kw_cash_advance_app", "cash advance app", "generic", "BROAD", 1_900, 150, 38),
            _kw("asa_kw_money_app", "money app", "generic", "BROAD", 1_583, 130, 29),
        ],
    ),
    Channel(
        "google_app",
        "Google App / PMax / YouTube",
        "AdWords",
        15_907,
        3_608,
        1_615,
        382,
        0.465,
        0.009,
        0.35,
        [
            _ad(
                "gapp_ag_bills",
                'App campaign · "Bills before payday" asset group',
                7_800,
                196,
                downloads=1_814,
                ctr=0.0094,
            ),
            _ad("gapp_ag_surprise", 'App campaign · "Surprise expense" asset group', 4_600, 110),
            _ad(
                "gapp_ag_fixed_fee", 'App campaign · "Fixed fee, fee shown" asset group', 3_507, 76
            ),
        ],
    ),
    Channel(
        "meta",
        "Meta",
        "Facebook",
        44_541,
        4_521,
        2_613,
        797,
        0.600,
        0.012,
        0.45,
        [
            _ad(
                "meta_rent_due",
                "Rent's due Thursday, pay's Friday",
                6_120,
                148,
                downloads=775,
                ctr=0.0142,
            ),
            _ad(
                "meta_car_broke",
                "Car broke down before payday",
                5_480,
                104,
                downloads=583,
                ctr=0.0118,
            ),
            _ad("meta_overdraft", "Skip the overdraft fee", 3_950, 71, downloads=387, ctr=0.0105),
            _ad("meta_carousel_bills", "Bills before payday carousel", 11_200, 190),
            _ad("meta_fixed_fee", "Fixed fee, no interest (fee shown)", 9_791, 160),
            _ad("meta_school_costs", "School costs before payday", 8_000, 124),
        ],
    ),
    Channel(
        "tiktok",
        "TikTok",
        "TikTok",
        8_484,
        833,
        444,
        125,
        0.553,
        0.011,
        0.45,
        [
            _ad("tt_cash_minutes", "Cash in minutes", 4_200, 52, downloads=519, ctr=0.0165),
            _ad("tt_aged_care_day", "Day in the life: aged care", 4_284, 73),
        ],
    ),
    Channel(
        "snapchat",
        "Snapchat",
        "Snapchat",
        8_484,
        902,
        451,
        119,
        0.520,
        0.008,
        0.45,
        [
            _ad("sc_budget_nurse", "Budget like a nurse", 2_860, 22, downloads=292, ctr=0.0088),
            _ad("sc_bills_tuesday", "Payday is Friday, bills are Tuesday", 5_624, 97),
        ],
    ),
    Channel(
        "affiliates",
        "Affiliates & comparison",
        "Affiliates",
        5_302,
        215,
        142,
        49,
        0.684,
        0.015,
        0.45,
        [
            _ad("aff_finder", "Finder", 3_200, 30),
            _ad("aff_partner_b", "Comparison partner B", 2_102, 19),
        ],
    ),
    Channel(
        "google_search",
        "Google Search",
        "AdWords",
        15_907,
        577,
        373,
        127,
        0.671,
        0.05,
        0.45,
        [
            _kw("gs_kw_paid2day", "paid2day", "brand", "EXACT", 246, 120, 41),
            _kw(
                "gs_kw_cash_before_payday", "cash before payday", "generic", "PHRASE", 3_900, 92, 30
            ),
            # The risky search term sits under the broad "emergency money" keyword.
            _kw(
                "gs_kw_emergency_money",
                "emergency money",
                "urgent",
                "BROAD",
                2_600,
                61,
                14,
                terms=[("loan no credit check", 1_150, 46, 0), ("emergency money", 1_450, 15, 14)],
            ),
            _kw("gs_kw_paid_2_day", "paid 2 day", "brand", "EXACT", 210, 38, 22),
            _kw("gs_kw_paytime_app", "paytime app", "brand", "PHRASE", 150, 17, 9),
            _kw("gs_kw_pay_advance", "pay advance", "generic", "PHRASE", 4_500, 27, 7),
            _kw("gs_kw_wage_advance_app", "wage advance app", "generic", "PHRASE", 4_301, 18, 4),
        ],
    ),
]

# Invented organic installs by true source (docs/03-seo-organic.md source list).
ORGANIC = {  # source: (installs, platform: ios / android / split)
    "seo_web": (600, "split"),
    "app_store_search": (900, "ios"),
    "app_store_browse": (350, "ios"),
    "play_search": (700, "android"),
    "play_explore": (250, "android"),
    "referral": (150, "split"),
    "direct": (150, "split"),
}
# August: a different organic mix, so per-month organic shares are exercised.
ORGANIC_AUGUST = {
    "seo_web": (420, "split"),
    "app_store_search": (1_000, "ios"),
    "app_store_browse": (300, "ios"),
    "play_search": (640, "android"),
    "play_explore": (310, "android"),
    "referral": (210, "split"),
    "direct": (120, "split"),
}
ORGANIC_RATES = [0.80, 0.86, 0.66, 0.65, 0.60, 0.92, 0.85]  # install -> each next stage

AGE_BANDS = [("18-24", 18), ("25-34", 38), ("35-44", 25), ("45-54", 13), ("55+", 6)]
SA4 = [  # ABS SA4 code, name
    ("125", "Sydney - Parramatta"),
    ("116", "Sydney - Blacktown"),
    ("127", "Sydney - South West"),
    ("213", "Melbourne - West"),
    ("210", "Melbourne - North West"),
    ("303", "Brisbane - South"),
    ("311", "Logan - Beaudesert"),
    ("309", "Gold Coast"),
    ("506", "Perth - South East"),
    ("402", "Adelaide - North"),
    ("111", "Newcastle and Lake Macquarie"),
    ("310", "Ipswich"),
]
ANZSCO = [  # minor/unit group code, name, typical ANZSIC division
    ("2544", "Registered Nurses", "Q Health Care and Social Assistance"),
    ("4231", "Aged and Disabled Carers", "Q Health Care and Social Assistance"),
    ("241", "School Teachers", "P Education and Training"),
    ("4413", "Police", "O Public Administration and Safety"),
    ("733", "Truck Drivers", "I Transport, Postal and Warehousing"),
    ("811", "Cleaners and Laundry Workers", "N Administrative and Support Services"),
    ("4422", "Security Officers and Guards", "N Administrative and Support Services"),
    ("621", "Sales Assistants and Salespersons", "G Retail Trade"),
    ("431", "Hospitality Workers", "H Accommodation and Food Services"),
    ("741", "Storepersons", "I Transport, Postal and Warehousing"),
]
# Rare occupations so the persona rules (CLAUDE.md rule 2) are exercised: paramedics are under 30
# funded borrowers (hidden, and hairdressers hidden with them so 9 can't be worked out by
# subtraction); hairdressers' industry is 30-49 (shown, never recommended on).
RARE_ANZSCO = [
    (5, ("4111", "Ambulance Officers and Paramedics", "Q Health Care and Social Assistance")),
    (14, ("3911", "Hairdressers", "S Other Services")),
]


@dataclass(frozen=True)
class Month:
    start: date
    days: int
    seed: int
    organic: dict

    @property
    def end(self) -> date:
        return self.start + timedelta(days=self.days - 1)


NOVEMBER = Month(date(2026, 11, 1), 30, SEED, ORGANIC)
AUGUST = Month(date(2026, 8, 1), 31, 20260831, ORGANIC_AUGUST)
# November first: its rng stream, borrower IDs and mockup numbers stay exactly as before.
MONTHS = [NOVEMBER, AUGUST]
MONTH = NOVEMBER  # the month being built; build() sets it, day() and sources read it
PAY_CYCLES = [("weekly", 30, 7), ("fortnightly", 55, 14), ("monthly", 15, 28)]


def apportion(total: int, weights: list[float]) -> list[int]:
    """Split an integer total by weights so the parts sum exactly (largest remainder)."""
    s = sum(weights)
    raw = [total * w / s for w in weights]
    parts = [int(r) for r in raw]
    for i in sorted(range(len(raw)), key=lambda i: raw[i] - parts[i], reverse=True)[
        : total - sum(parts)
    ]:
        parts[i] += 1
    return parts


def day(i: int) -> date:
    return MONTH.start + timedelta(days=i)


# --- channel and unit numbers -------------------------------------------------------------


def stage_counts() -> dict[str, dict[str, int]]:
    """Per-channel count reaching each stage; columns sum to the Funnel.dc.html totals."""
    ch = CHANNELS
    started = apportion(TOTALS["sign_up_started"], [c.downloads for c in ch])
    account = apportion(
        TOTALS["account_created"], [(s + c.signed_up) / 2 for s, c in zip(started, ch, strict=True)]
    )
    bank = apportion(TOTALS["bank_connected"], [c.signed_up for c in ch])
    approved = apportion(
        TOTALS["approved"], [b * c.bank_to_approved for b, c in zip(bank, ch, strict=True)]
    )
    kyc = apportion(TOTALS["kyc_passed"], approved)
    out = {}
    for i, c in enumerate(ch):
        row = [
            c.downloads,
            started[i],
            account[i],
            c.signed_up,
            bank[i],
            approved[i],
            kyc[i],
            c.funded,
        ]
        assert row == sorted(row, reverse=True), f"{c.key} funnel not monotone: {row}"
        out[c.key] = dict(zip(STAGES, row, strict=True))
    return out


def fill_units() -> None:
    """Give every unit downloads, sign-ups, clicks and impressions that sum to its channel."""
    clicks = apportion(TOTALS["clicks"], [c.downloads / _conv(c) for c in CHANNELS])
    imps = apportion(
        TOTALS["impressions"], [k / c.ctr for k, c in zip(clicks, CHANNELS, strict=True)]
    )
    for c, c_clicks, c_imps in zip(CHANNELS, clicks, imps, strict=True):
        u = c.units
        _fill(u, "downloads", c.downloads, [x.signed_up or x.spend for x in u])
        _fill(u, "signed_up", c.signed_up, [x.downloads for x in u])
        fixed = [x for x in u if x.ctr]
        for x in fixed:  # mockup ads: keep their CTR exactly
            x.clicks = round(x.downloads * c_clicks / c.downloads)
            x.impressions = round(x.clicks / x.ctr)
        rest = [x for x in u if not x.ctr]
        for x, k in zip(
            rest,
            apportion(c_clicks - sum(x.clicks for x in fixed), [x.downloads for x in rest]),
            strict=True,
        ):
            x.clicks = k
        for x, k in zip(
            rest,
            apportion(c_imps - sum(x.impressions for x in fixed), [x.clicks for x in rest]),
            strict=True,
        ):
            x.impressions = k
        for x in u:
            assert x.funded <= x.signed_up <= x.downloads <= x.clicks <= x.impressions, x


def _conv(c: Channel) -> float:
    """Assumed click -> download rate (Funnel.dc.html: ~55% search, 25-30% cold)."""
    return {
        "apple_search_ads": 0.55,
        "google_search": 0.12,
        "affiliates": 0.10,
        "google_app": 0.32,
        "meta": 0.25,
        "tiktok": 0.20,
        "snapchat": 0.22,
    }[c.key]


def _fill(units: list[Unit], attr: str, total: int, weights: list[float]) -> None:
    open_ = [(x, w) for x, w in zip(units, weights, strict=True) if getattr(x, attr) is None]
    left = total - sum(getattr(x, attr) for x in units if getattr(x, attr) is not None)
    for (x, _), v in zip(open_, apportion(left, [w for _, w in open_]), strict=True):
        setattr(x, attr, v)


# --- people ---------------------------------------------------------------------------------


@dataclass
class Person:
    device_id: str
    platform: str
    network: str  # Singular network, "Organic" for organic
    channel: str  # our channel key, or organic_<source>
    unit: Unit | None
    depth: int  # index into STAGES of the last stage reached
    search_term: str = ""
    user_id: str = ""  # masked ID, set at sign-up
    times: list[datetime] = field(default_factory=list)


def make_people(rng: random.Random, taken: set[str] = frozenset()) -> list[Person]:
    counts = stage_counts()
    # Drop IDs an earlier month used; the draw itself is unchanged so November stays put.
    ids = (i for i in rng.sample(range(10_000, 100_000), 20_000) if f"P2D-{i}" not in taken)
    people: list[Person] = []
    for c in CHANNELS:
        pre_signup, post_signup, chan = [], [], []
        for u in c.units:
            terms = u.search_terms or [(u.name if u.match_type else "", 0, u.signed_up, u.funded)]
            # funded and signed-up people per search term; downloads-only people on the unit
            for term, _, t_signed, t_funded in terms:
                for _ in range(t_funded):
                    chan.append(_person(rng, c, u, 7, term))
                for _ in range(t_signed - t_funded):
                    post_signup.append(_person(rng, c, u, 3, term))
            for _ in range(u.downloads - u.signed_up):
                pre_signup.append(_person(rng, c, u, 0, terms[-1][0]))
        k = counts[c.key]
        _deepen(
            rng,
            post_signup,
            [
                k["kyc_passed"] - c.funded,
                k["approved"] - k["kyc_passed"],
                k["bank_connected"] - k["approved"],
            ],
            [6, 5, 4],
        )
        _deepen(
            rng,
            pre_signup,
            [k["account_created"] - c.signed_up, k["sign_up_started"] - k["account_created"]],
            [2, 1],
        )
        people += chan + post_signup + pre_signup
    for source, (n, plat) in MONTH.organic.items():
        for i in range(n):
            platform = plat if plat != "split" else ("ios" if i % 2 else "android")
            p = Person(_uuid(rng), platform, "Organic", f"organic_{source}", None, 0)
            for rate in ORGANIC_RATES:
                if rng.random() >= rate:
                    break
                p.depth += 1
            people.append(p)
    for p in people:
        if p.depth >= 3:
            p.user_id = f"P2D-{next(ids)}"
        _times(rng, p)
    return people


def _person(rng, c: Channel, u: Unit, depth: int, term: str) -> Person:
    platform = "ios" if rng.random() < c.ios_share else "android"
    return Person(_uuid(rng), platform, c.network, c.key, u, depth, search_term=term)


def _deepen(rng, pool: list[Person], sizes: list[int], depths: list[int]) -> None:
    """Move exact numbers of people deeper into the funnel, chosen at random."""
    rng.shuffle(pool)
    i = 0
    for size, depth in zip(sizes, depths, strict=True):
        for p in pool[i : i + size]:
            p.depth = depth
        i += size
    assert i <= len(pool)


def _uuid(rng) -> str:
    return str(uuid.UUID(int=rng.getrandbits(128), version=4)).upper()


def _times(rng, p: Person) -> None:
    """Install time and one time per later stage; everything lands inside the month."""
    lags = [timedelta(minutes=rng.randint(2, 30))] * min(p.depth, 3)
    lags += [timedelta(hours=rng.randint(1, 30)) for _ in range(max(p.depth - 3, 0))]
    span = sum(lags, timedelta())
    latest = datetime.combine(MONTH.end, datetime.max.time()) - span
    start = datetime.combine(MONTH.start, datetime.min.time())
    t = start + (latest - start) * rng.random()
    p.times = [t]
    for lag in lags:
        t += lag
        p.times.append(t)


# --- loan ledger ----------------------------------------------------------------------------


def make_ledger(rng: random.Random, people: list[Person]):
    borrowers, advances = [], []
    funded = [p for p in people if p.depth == 7]
    by_channel: dict[str, list[dict]] = {}
    for p in funded:
        occ = rng.choice(ANZSCO)  # always draw, so the rng stream doesn't shift
        occ = _rare_occupation(p.user_id) or occ
        cycle, _, term = rng.choices(PAY_CYCLES, weights=[w for _, w, _ in PAY_CYCLES])[0]
        sa4 = rng.choice(SA4)
        hardship = rng.random() < 0.015
        borrowers.append(
            {
                "borrower_id": p.user_id,
                "funded_at": p.times[-1].isoformat(timespec="seconds"),
                "age_band": rng.choices([a for a, _ in AGE_BANDS], [w for _, w in AGE_BANDS])[0],
                "sa4_code": sa4[0],
                "sa4_name": sa4[1],
                "anzsco_code": occ[0],
                "anzsco_group": occ[1],
                "employer_industry_anzsic": occ[2],
                "pay_cycle": cycle,
                "hardship_flag": hardship,
            }
        )
        mine = _advances(rng, p, term, hardship)
        by_channel.setdefault(p.channel, []).extend(mine)
        advances += mine
    for key, rows in by_channel.items():  # November's paid channels: fees hit Main.dc.html
        chan = next((c for c in CHANNELS if c.key == key), None)
        if chan and MONTH is NOVEMBER:
            _set_total_amount(rows, round(FEES_PER_FUNDED / FEE_RATE) * chan.funded)
    for a in advances:
        a["fee_aud"] = f"{a['amount_aud'] * FEE_RATE:.2f}"
    return borrowers, advances


def _rare_occupation(user_id: str):
    """Hash-based, so it draws nothing from rng and every other fixture value stays put."""
    bucket = zlib.crc32(user_id.encode()) % 1000
    return next((occ for upto, occ in RARE_ANZSCO if bucket < upto), None)


def _advances(rng, p: Person, term: int, hardship: bool) -> list[dict]:
    rows, seq, consecutive = [], 1, 1
    when = p.times[-1].date()
    while True:
        due = when + timedelta(days=term)
        roll = rng.random()
        if due > AS_OF:
            repaid, arrears = None, 0
        elif roll < 0.93:
            repaid, arrears = due, 0
        elif roll < 0.97:
            late = due + timedelta(days=rng.randint(1, 6))
            repaid, arrears = (late, 0) if late <= AS_OF else (None, (AS_OF - due).days)
        else:
            repaid, arrears = None, (AS_OF - due).days
        rows.append(
            {
                "advance_id": f"ADV-{rng.getrandbits(40):010X}",
                "borrower_id": p.user_id,
                "advance_seq": seq,
                "disbursed_on": when.isoformat(),
                "amount_aud": rng.randrange(200, 610, 10),
                "due_on": due.isoformat(),
                "repaid_on": repaid.isoformat() if repaid else "",
                "days_in_arrears": arrears,
                "consecutive_advance_n": consecutive,
            }
        )
        if repaid is None or hardship or rng.random() > 0.55:
            return rows
        seq, consecutive, when = seq + 1, consecutive + 1, repaid


def _set_total_amount(rows: list[dict], target: int) -> None:
    diff = target - sum(r["amount_aud"] for r in rows)
    for r, d in zip(rows, apportion(abs(diff), [1] * len(rows)), strict=True):
        r["amount_aud"] += d if diff > 0 else -d
        assert 100 <= r["amount_aud"] <= 1_000, r


# --- build and write ------------------------------------------------------------------------


def build(months: list[Month] = MONTHS) -> dict[str, list[dict]]:
    """All fixture tables as {"<source>/<table>": rows}, every month's rows appended.
    Deterministic: each month has its own seed. Paid channels repeat November's totals."""
    global MONTH
    from fixtures import sources  # platform-shaped tables live apart from the business logic

    fill_units()
    tables: dict[str, list[dict]] = {}
    taken: set[str] = set()
    for m in months:
        MONTH = m
        rng = random.Random(m.seed)
        people = make_people(rng, taken)
        taken |= {p.user_id for p in people if p.user_id}
        borrowers, advances = make_ledger(rng, people)
        month = {"loan_ledger/borrowers": borrowers, "loan_ledger/advances": advances}
        month |= sources.tables(rng, CHANNELS, people)
        for name, rows in month.items():
            if name in tables and name in sources.DIMENSION_TABLES:
                continue  # one copy of each ad, keyword and campaign, from the first month
            tables.setdefault(name, []).extend(rows)
    MONTH = NOVEMBER
    tables |= sources.ai_tables(CHANNELS)
    return tables


def write(tables: dict[str, list[dict]], out: Path = OUT) -> None:
    for name, rows in tables.items():
        path = out / f"{name}.csv"
        path.parent.mkdir(parents=True, exist_ok=True)
        with path.open("w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=list(rows[0]))
            w.writeheader()
            w.writerows(rows)


if __name__ == "__main__":
    # `python -m` runs this file as __main__, a second copy beside the fixtures.generate that
    # fixtures.sources imports; use that copy so both see the same MONTH.
    from fixtures import generate as g

    t = g.build()
    g.write(t)
    print(f"wrote {len(t)} tables, {sum(map(len, t.values())):,} rows to {OUT}")
