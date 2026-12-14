-- Money view: one row per channel, paid and organic. Organic spend = SEO cost.
-- Returns and payback use expected net revenue (rule 8); fees are shown alongside.
with spend as (
    select channel, sum(spend) as spend
    from {{ ref('int_ad_performance_daily') }}
    group by channel
    union all
    select 'organic', sum(cost) from {{ ref('stg_seo_cost__monthly') }}
),

funnel as (
    select
        channel,
        count(install_on) as downloads,
        count(signed_up_on) as signed_up,
        count(first_advance_funded_on) as funded,
        sum(case when is_modelled and install_on is not null then 1 else 0 end) as modelled_downloads
    from {{ ref('int_attribution') }}
    group by channel
),

value as (
    select
        channel,
        sum(fees) as fees,
        sum(net_value) as net_value,
        sum(fees_90d) as fees_90d,
        sum(net_value_90d) as net_value_90d,
        sum(case when has_arrears then 1 else 0 end) as borrowers_in_arrears,
        sum(case when is_hardship then 1 else 0 end) as borrowers_in_hardship
    from {{ ref('int_borrowers') }}
    group by channel
)

select
    f.channel,
    f.channel = 'organic' as is_organic,
    s.spend,
    f.downloads,
    f.signed_up,
    f.funded,
    f.modelled_downloads,
    s.spend / nullif(f.funded, 0) as cost_per_funded,
    s.spend / nullif(f.funded, 0) <= {{ var('media_cac_allowance') }} as within_allowance,
    v.fees,
    v.net_value,
    v.net_value_90d / nullif(s.spend, 0) as net_return_90d_per_aud,
    -- shortcut: monthly fees per borrower is an assumption until cohorts are 3+ months old.
    (s.spend / nullif(f.funded, 0))
        / nullif({{ var('monthly_fees_per_funded') }} * v.net_value / nullif(v.fees, 0), 0)
        as payback_months_net,
    v.borrowers_in_arrears * 1.0 / nullif(f.funded, 0) as arrears_rate,
    v.borrowers_in_hardship * 1.0 / nullif(f.funded, 0) as hardship_rate
from funnel as f
left join spend as s on f.channel = s.channel
left join value as v on f.channel = v.channel
