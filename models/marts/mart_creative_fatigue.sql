-- Fatigue: click-through in the last 14 days against the 14 before, per ad. Flagged when it fell
-- 20%+ on at least 2,000 impressions in each half.
with bounds as (
    select max(date_day) as end_day from {{ ref('int_ad_performance_daily') }}
),

halves as (
    select p.ad_id, max(p.channel) as channel,
        sum(case when p.date_day > {{ dbt.dateadd('day', -14, 'w.end_day') }} then p.impressions else 0 end) as imp_recent,
        sum(case when p.date_day > {{ dbt.dateadd('day', -14, 'w.end_day') }} then p.clicks else 0 end) as clk_recent,
        sum(case when p.date_day <= {{ dbt.dateadd('day', -14, 'w.end_day') }} then p.impressions else 0 end) as imp_prior,
        sum(case when p.date_day <= {{ dbt.dateadd('day', -14, 'w.end_day') }} then p.clicks else 0 end) as clk_prior
    from {{ ref('int_ad_performance_daily') }} as p, bounds as w
    where p.ad_id is not null and p.date_day > {{ dbt.dateadd('day', -28, 'w.end_day') }}
    group by 1
)

select
    ad_id, channel,
    clk_prior * 1.0 / nullif(imp_prior, 0) as ctr_prior,
    clk_recent * 1.0 / nullif(imp_recent, 0) as ctr_recent,
    (clk_recent * 1.0 / nullif(imp_recent, 0)) / nullif(clk_prior * 1.0 / nullif(imp_prior, 0), 0) - 1
        as ctr_change,
    coalesce(
        imp_recent >= 2000 and imp_prior >= 2000
        and (clk_recent * 1.0 / nullif(imp_recent, 0))
            <= 0.8 * (clk_prior * 1.0 / nullif(imp_prior, 0)),
        false
    ) as is_fatigued
from halves
