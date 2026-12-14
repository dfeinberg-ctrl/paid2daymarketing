-- Paid channels reconcile to docs/mockup/Main.dc.html (spend, downloads, signed up, funded, fees).
-- Fixture-only: delete or re-baseline when real data replaces the fixtures.
with expected as (
    select * from (values
        ('apple_search_ads', 7423, 1361, 844, 276, 7176),
        ('google_app', 15907, 3608, 1615, 382, 9932),
        ('meta', 44541, 4521, 2613, 797, 20722),
        ('tiktok', 8484, 833, 444, 125, 3250),
        ('snapchat', 8484, 902, 451, 119, 3094),
        ('affiliates', 5302, 215, 142, 49, 1274),
        ('google_search', 15907, 577, 373, 127, 3302)
    ) as t (channel, spend, downloads, signed_up, funded, fees)
),

m as (
    select channel, sum(spend) as spend, sum(downloads) as downloads,
        sum(signed_up) as signed_up, sum(funded) as funded, sum(fees) as fees
    from {{ ref('mart_money_view') }} group by 1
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
