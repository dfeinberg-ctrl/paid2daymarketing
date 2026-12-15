-- Ads leaderboard: one row per ad per month (Google App, Meta, TikTok, Snapchat).
-- Downloads, sign-ups and funded count in the month they happened, as on the money view; fees
-- and net value belong to the month the borrower was first funded.
with perf as (
    select cast({{ dbt.date_trunc('month', 'date_day') }} as date) as month_start, channel, ad_id, max(ad_name) as ad_name,
        max(ad_text) as ad_text, sum(spend) as spend, sum(impressions) as impressions,
        sum(clicks) as clicks,
        sum(case when {{ is_90d_mature('date_day') }} then spend end) as spend_90d_mature
    from {{ ref('int_ad_performance_daily') }}
    where ad_id is not null
    group by 1, 2, 3
),

events as (
    select cast({{ dbt.date_trunc('month', 'install_on') }} as date) as month_start, ad_id, ad_name, 1 as downloads, 0 as signed_up,
        0 as funded
    from {{ ref('int_attribution') }} where ad_id is not null and install_on is not null
    union all
    select cast({{ dbt.date_trunc('month', 'signed_up_on') }} as date), ad_id, ad_name, 0, 1, 0
    from {{ ref('int_attribution') }} where ad_id is not null and signed_up_on is not null
    union all
    select cast({{ dbt.date_trunc('month', 'first_advance_funded_on') }} as date), ad_id, ad_name, 0, 0, 1
    from {{ ref('int_attribution') }}
    where ad_id is not null and first_advance_funded_on is not null
),

conv as (
    select month_start, ad_id, max(ad_name) as ad_name, sum(downloads) as downloads,
        sum(signed_up) as signed_up, sum(funded) as funded
    from events group by 1, 2
),

value as (
    select b.cohort_month as month_start, t.ad_id, sum(b.fees) as fees,
        sum(b.net_value) as net_value, sum(b.net_value_90d) as net_value_90d
    from {{ ref('int_borrowers') }} as b
    inner join {{ ref('int_borrower_attribution') }} as t on b.borrower_id = t.borrower_id
    where t.ad_id is not null group by 1, 2
)

select
    p.month_start,
    p.channel,
    p.ad_id,
    coalesce(p.ad_name, c.ad_name) as ad_name,
    p.ad_text,
    p.spend,
    p.impressions,
    p.clicks,
    p.clicks * 1.0 / nullif(p.impressions, 0) as ctr,
    c.downloads,
    c.signed_up,
    c.funded,
    p.spend / nullif(c.downloads, 0) as cost_per_download,
    p.spend / nullif(c.funded, 0) as cost_per_funded,
    v.fees,
    v.net_value,
    -- Null until some spend is 90+ days old (net_value_90d is null for younger borrowers).
    v.net_value_90d / nullif(p.spend_90d_mature, 0) as net_return_90d_per_aud
from perf as p
left join conv as c on p.month_start = c.month_start and p.ad_id = c.ad_id
left join value as v on p.month_start = v.month_start and p.ad_id = v.ad_id
