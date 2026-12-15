-- Keywords: Google Search and Apple Search Ads.
with perf as (
    select channel, keyword, sum(spend) as spend, sum(impressions) as impressions,
        sum(clicks) as clicks
    from {{ ref('int_ad_performance_daily') }}
    where keyword is not null group by 1, 2
),

conv as (
    select channel, keyword, count(install_on) as downloads, count(signed_up_on) as signed_up,
        count(first_advance_funded_on) as funded
    from {{ ref('int_attribution') }} where keyword is not null group by 1, 2
),

value as (
    select t.channel, t.keyword, sum(b.fees) as fees, sum(b.net_value) as net_value
    from {{ ref('int_borrowers') }} as b
    inner join {{ ref('int_borrower_attribution') }} as t on b.borrower_id = t.borrower_id
    where t.keyword is not null group by 1, 2
)

select
    p.channel,
    p.keyword,
    {{ is_brand('p.keyword') }} as is_brand,
    p.spend,
    p.impressions,
    p.clicks,
    c.downloads,
    c.signed_up,
    c.funded,
    p.spend / nullif(c.funded, 0) as cost_per_funded,
    v.fees,
    v.net_value
from perf as p
left join conv as c on p.channel = c.channel and p.keyword = c.keyword
left join value as v on p.channel = v.channel and p.keyword = v.keyword
