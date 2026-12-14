-- Cohort payback: funded month x channel. A window column is null until every borrower in
-- the cohort is old enough (as of the latest advance in the ledger).
{% set windows = [30, 60, 90, 180] %}
with as_of as (
    select max(disbursed_on) as as_of from {{ ref('int_advance_value') }}
),

spend as (
    select cast({{ dbt.date_trunc('month', 'date_day') }} as date) as cohort_month, channel,
        sum(spend) as spend
    from {{ ref('int_ad_performance_daily') }} group by 1, 2
    union all
    select month_start, 'organic', sum(cost) from {{ ref('stg_seo_cost__monthly') }} group by 1
),

cohorts as (
    select cohort_month, channel, count(*) as funded, max(funded_on) as last_funded_on
    from {{ ref('int_borrowers') }} group by 1, 2
),

adv as (
    select
        cast({{ dbt.date_trunc('month', 'funded_on') }} as date) as cohort_month,
        channel,
        {% for w in windows %}
        sum(case when days_after_funded < {{ w }} then fee else 0 end) as fees_{{ w }}d,
        sum(case when days_after_funded < {{ w }} then net_value else 0 end) as net_{{ w }}d,
        {% endfor %}
        count(distinct case when advance_seq = 2 and days_after_funded < 60 then borrower_id end)
            as second_advance_60d,
        count(distinct case when is_in_arrears then borrower_id end) as in_arrears
    from {{ ref('int_advance_value') }} group by 1, 2
)

select
    c.cohort_month,
    c.channel,
    c.funded,
    s.spend / c.funded + {{ var('fixed_cost_per_funded') }} as all_in_cost_per_funded,
    {% for w in windows %}
    case when {{ dbt.dateadd('day', w, 'c.last_funded_on') }} <= o.as_of
        then a.fees_{{ w }}d / c.funded end as fees_per_funded_{{ w }}d,
    case when {{ dbt.dateadd('day', w, 'c.last_funded_on') }} <= o.as_of
        then a.net_{{ w }}d / c.funded end as net_per_funded_{{ w }}d,
    {% endfor %}
    case when {{ dbt.dateadd('day', 60, 'c.last_funded_on') }} <= o.as_of
        then a.second_advance_60d * 1.0 / c.funded end as second_advance_60d_rate,
    a.in_arrears * 1.0 / c.funded as arrears_rate
from cohorts as c
cross join as_of as o
left join spend as s on c.cohort_month = s.cohort_month and c.channel = s.channel
left join adv as a on c.cohort_month = a.cohort_month and c.channel = a.channel
