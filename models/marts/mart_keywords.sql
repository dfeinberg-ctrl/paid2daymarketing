-- Keywords: Google Search and Apple Search Ads, one row per keyword per month.
-- Conversions count in the month they happened; fees in the borrower's funded month.
with perf as (
    select cast({{ dbt.date_trunc('month', 'date_day') }} as date) as month_start, channel, keyword, sum(spend) as spend,
        sum(impressions) as impressions, sum(clicks) as clicks
    from {{ ref('int_ad_performance_daily') }}
    where keyword is not null group by 1, 2, 3
),

events as (
    select cast({{ dbt.date_trunc('month', 'install_on') }} as date) as month_start, channel, keyword, 1 as downloads, 0 as signed_up,
        0 as funded
    from {{ ref('int_attribution') }} where keyword is not null and install_on is not null
    union all
    select cast({{ dbt.date_trunc('month', 'signed_up_on') }} as date), channel, keyword, 0, 1, 0
    from {{ ref('int_attribution') }} where keyword is not null and signed_up_on is not null
    union all
    select cast({{ dbt.date_trunc('month', 'first_advance_funded_on') }} as date), channel, keyword, 0, 0, 1
    from {{ ref('int_attribution') }}
    where keyword is not null and first_advance_funded_on is not null
),

conv as (
    select month_start, channel, keyword, sum(downloads) as downloads,
        sum(signed_up) as signed_up, sum(funded) as funded
    from events group by 1, 2, 3
),

value as (
    select b.cohort_month as month_start, t.channel, t.keyword, sum(b.fees) as fees,
        sum(b.net_value) as net_value
    from {{ ref('int_borrowers') }} as b
    inner join {{ ref('int_borrower_attribution') }} as t on b.borrower_id = t.borrower_id
    where t.keyword is not null group by 1, 2, 3
)

select
    p.month_start,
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
left join conv as c
    on p.month_start = c.month_start and p.channel = c.channel and p.keyword = c.keyword
left join value as v
    on p.month_start = v.month_start and p.channel = v.channel and p.keyword = v.keyword
