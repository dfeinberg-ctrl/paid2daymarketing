-- Funnel: channel x stage, impressions through first advance funded.
{% set stages = ['install', 'sign_up_started', 'account_created', 'signed_up',
                 'bank_connected', 'approved', 'kyc_passed', 'first_advance_funded'] %}
with counts as (
    select channel, 1 as stage_order, 'impressions' as stage, sum(impressions) as people
    from {{ ref('int_ad_performance_daily') }} group by channel
    union all
    select channel, 2, 'clicks', sum(clicks)
    from {{ ref('int_ad_performance_daily') }} group by channel
    {% for s in stages %}
    union all
    select channel, {{ loop.index + 2 }}, '{{ s }}', count({{ s }}_on)
    from {{ ref('int_attribution') }} group by channel
    {% endfor %}
)

select
    channel,
    stage_order,
    stage,
    people,
    people * 1.0 / nullif(lag(people) over (partition by channel order by stage_order), 0)
        as rate_from_previous
from counts
