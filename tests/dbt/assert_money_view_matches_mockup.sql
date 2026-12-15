-- November's paid channels reconcile to docs/mockup/Main.dc.html (spend, downloads, signed up,
-- funded, fees). The August fixture month is left out.
-- Fixture-only: delete or re-baseline when real data replaces the fixtures.
with expected as (
    -- union all rather than VALUES, which BigQuery doesn't support.
    select 'apple_search_ads' as channel, 7423 as spend, 1361 as downloads, 844 as signed_up,
        276 as funded, 7176 as fees
    union all select 'google_app', 15907, 3608, 1615, 382, 9932
    union all select 'meta', 44541, 4521, 2613, 797, 20722
    union all select 'tiktok', 8484, 833, 444, 125, 3250
    union all select 'snapchat', 8484, 902, 451, 119, 3094
    union all select 'affiliates', 5302, 215, 142, 49, 1274
    union all select 'google_search', 15907, 577, 373, 127, 3302
),

m as (
    select channel, sum(spend) as spend, sum(downloads) as downloads,
        sum(signed_up) as signed_up, sum(funded) as funded, sum(fees) as fees
    from {{ ref('mart_money_view') }}
    where date_day between '2026-11-01' and '2026-11-30'
    group by 1
)

select e.channel, m.spend, m.downloads, m.signed_up, m.funded, m.fees
from expected as e
left join m on e.channel = m.channel
where m.channel is null
    or round(m.spend, 2) != e.spend
    or m.downloads != e.downloads
    or m.signed_up != e.signed_up
    or m.funded != e.funded
    or round(m.fees, 2) != e.fees
