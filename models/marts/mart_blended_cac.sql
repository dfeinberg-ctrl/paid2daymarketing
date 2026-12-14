-- Paid vs blended CAC by day. Monthly costs (affiliates, SEO) are spread evenly over the month.
{% set days_in_month = dbt.datediff('m.month_start', dbt.dateadd('month', 1, 'm.month_start'), 'day') %}
with days as (
    select distinct date_day, cast({{ dbt.date_trunc('month', 'date_day') }} as date) as month_start
    from {{ ref('int_ad_performance_daily') }}
    where channel != 'affiliates'
),

monthly as (
    select date_day as month_start, sum(spend) as cost, 'paid' as kind
    from {{ ref('int_ad_performance_daily') }} where channel = 'affiliates' group by 1
    union all
    select month_start, sum(cost), 'seo' from {{ ref('stg_seo_cost__monthly') }} group by 1
),

spread as (
    select d.date_day,
        sum(case when m.kind = 'paid' then m.cost / {{ days_in_month }} else 0 end) as paid,
        sum(case when m.kind = 'seo' then m.cost / {{ days_in_month }} else 0 end) as seo
    from days as d inner join monthly as m on d.month_start = m.month_start
    group by 1
),

daily_paid as (
    select date_day, sum(spend) as spend from {{ ref('int_ad_performance_daily') }}
    where channel != 'affiliates' group by 1
),

funded as (
    select funded_on as date_day,
        sum(case when channel = 'organic' then 0 else 1 end) as paid_funded,
        sum(case when channel = 'organic' then 1 else 0 end) as organic_funded
    from {{ ref('int_borrowers') }} group by 1
)

select
    d.date_day,
    p.spend + coalesce(s.paid, 0) as paid_spend,
    coalesce(s.seo, 0) as seo_cost,
    coalesce(f.paid_funded, 0) as paid_funded,
    coalesce(f.organic_funded, 0) as organic_funded,
    (p.spend + coalesce(s.paid, 0)) / nullif(f.paid_funded, 0) as paid_cac,
    (p.spend + coalesce(s.paid, 0) + coalesce(s.seo, 0))
        / nullif(f.paid_funded + f.organic_funded, 0) as blended_cac
from days as d
left join daily_paid as p on d.date_day = p.date_day
left join spread as s on d.date_day = s.date_day
left join funded as f on d.date_day = f.date_day
