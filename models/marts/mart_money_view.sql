-- Money view: day x channel, paid and organic. Plain totals only, so any date range adds up;
-- ratios (cost per funded, return, payback, status) are worked out in the dashboard.
-- Downloads, sign-ups and funded count on the day they happened. Fees and net value belong to
-- the day the borrower was first funded. Organic spend = SEO cost, spread over the month.
-- Value = expected net revenue (rule 8); fees are shown alongside.
with facts as (
    select date_day, channel, spend, impressions, clicks,
        0 as downloads, 0 as modelled_downloads, 0 as signed_up, 0 as funded,
        0 as fees, 0 as net_value, 0 as fees_90d, 0 as net_value_90d,
        0 as borrowers_in_arrears, 0 as borrowers_in_hardship
    from {{ ref('int_ad_performance_daily') }}

    union all
    select d.date_day, 'organic', s.cost / d.days_in_month, 0, 0,
        0, 0, 0, 0, 0, 0, 0, 0, 0, 0
    from {{ ref('stg_seo_cost__monthly') }} as s
    inner join {{ ref('int_month_days') }} as d on s.month_start = d.month_start

    union all
    select install_on, channel, 0, 0, 0,
        1, case when is_modelled then 1 else 0 end, 0, 0, 0, 0, 0, 0, 0, 0
    from {{ ref('int_attribution') }} where install_on is not null

    union all
    select signed_up_on, channel, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0
    from {{ ref('int_attribution') }} where signed_up_on is not null

    union all
    select funded_on, channel, 0, 0, 0, 0, 0, 0, 1,
        fees, net_value, fees_90d, net_value_90d,
        case when has_arrears then 1 else 0 end,
        case when is_hardship then 1 else 0 end
    from {{ ref('int_borrowers') }}
)

select
    f.date_day,
    f.channel,
    c.channel_name,
    c.sort_order,
    c.is_paid,
    -- 90-day value is null on days less than 90 days old; return per A$1 uses spend on mature days only.
    {{ is_90d_mature('f.date_day') }} as is_90d_mature,
    {% for col in ['spend', 'impressions', 'clicks', 'downloads', 'modelled_downloads',
                   'signed_up', 'funded', 'fees', 'net_value',
                   'borrowers_in_arrears', 'borrowers_in_hardship'] %}
    sum(f.{{ col }}) as {{ col }},
    {% endfor %}
    case when {{ is_90d_mature('f.date_day') }} then sum(f.fees_90d) end as fees_90d,
    case when {{ is_90d_mature('f.date_day') }} then sum(f.net_value_90d) end as net_value_90d
from facts as f
inner join {{ ref('channels') }} as c on f.channel = c.channel
group by 1, 2, 3, 4, 5, 6
