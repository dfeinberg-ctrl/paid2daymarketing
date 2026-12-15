-- One row per ad over the trailing window (var creative_window_days, ending on the latest spend
-- day): spend and clicks, funnel counts, and the value and guardrail flags of the borrowers it
-- funded. Aggregates only; no borrower ids leave this model.
with bounds as (
    select max(date_day) as end_day,
        {{ dbt.dateadd('day', -var('creative_window_days'), 'max(date_day)') }} as start_day
    from {{ ref('int_ad_performance_daily') }}
),

perf as (
    select p.channel, p.ad_id, max(p.ad_name) as ad_name, max(p.ad_text) as ad_text,
        sum(p.spend) as spend, sum(p.impressions) as impressions, sum(p.clicks) as clicks
    from {{ ref('int_ad_performance_daily') }} as p, bounds as w
    where p.ad_id is not null and p.date_day > w.start_day and p.date_day <= w.end_day
    group by 1, 2
),

conv as (
    select a.ad_id,
        sum(case when a.install_on > w.start_day and a.install_on <= w.end_day then 1 else 0 end) as downloads,
        sum(case when a.signed_up_on > w.start_day and a.signed_up_on <= w.end_day then 1 else 0 end) as signed_up,
        sum(case when a.first_advance_funded_on > w.start_day
            and a.first_advance_funded_on <= w.end_day then 1 else 0 end) as funded
    from {{ ref('int_attribution') }} as a, bounds as w
    where a.ad_id is not null
    group by 1
),

borrowers as (
    select t.ad_id,
        count(*) as borrowers,
        sum(b.net_value) as net_value,
        sum(b.fees) as fees,
        sum(case when b.advances >= 2 then 1 else 0 end) as repeat_borrowers,
        sum(case when b.has_arrears then 1 else 0 end) as in_arrears,
        sum(case when b.is_excluded_from_marketing then 1 else 0 end) as excluded
    from {{ ref('int_borrowers') }} as b
    inner join {{ ref('int_borrower_attribution') }} as t on b.borrower_id = t.borrower_id,
        bounds as w
    where t.ad_id is not null and b.funded_on > w.start_day and b.funded_on <= w.end_day
    group by 1
)

select
    p.channel, p.ad_id, p.ad_name, p.ad_text, p.spend, p.impressions, p.clicks,
    coalesce(c.downloads, 0) as downloads,
    coalesce(c.signed_up, 0) as signed_up,
    coalesce(c.funded, 0) as funded,
    coalesce(b.borrowers, 0) as borrowers,
    coalesce(b.fees, 0) as fees,
    coalesce(b.net_value, 0) as net_value,
    coalesce(b.repeat_borrowers, 0) as repeat_borrowers,
    coalesce(b.in_arrears, 0) as in_arrears,
    coalesce(b.excluded, 0) as excluded
from perf as p
left join conv as c on p.ad_id = c.ad_id
left join borrowers as b on p.ad_id = b.ad_id
