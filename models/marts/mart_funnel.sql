-- Funnel: day x channel x stage. Each row also carries the previous stage's count and the
-- day's clicks, so step rates and share of clicks add up over any date range:
--   step rate = SUM(people) / SUM(previous_stage_people); share = SUM(people) / SUM(clicks).
{% set stages = ['impressions', 'clicks', 'install', 'sign_up_started', 'account_created',
                 'signed_up', 'bank_connected', 'approved', 'kyc_passed',
                 'first_advance_funded'] %}
with facts as (
    select date_day, channel, impressions, clicks
        {% for s in stages[2:] %}, 0 as {{ s }}{% endfor %}
    from {{ ref('int_ad_performance_daily') }}
    {% for s in stages[2:] %}
    union all
    select {{ s }}_on, channel, 0, 0
        {% for t in stages[2:] %}, {{ 1 if t == s else 0 }}{% endfor %}
    from {{ ref('int_attribution') }} where {{ s }}_on is not null
    {% endfor %}
),

wide as (
    select date_day, channel
        {% for s in stages %}, sum({{ s }}) as {{ s }}{% endfor %}
    from facts group by 1, 2
)

{% for s in stages %}
select
    w.date_day,
    w.channel,
    c.channel_name,
    c.sort_order,
    {{ loop.index }} as stage_order,
    '{{ s }}' as stage,
    b.stage_label,
    w.{{ s }} as people,
    {% if loop.first %}cast(null as {{ dbt.type_float() }}){% else %}w.{{ loop.previtem }}{% endif %}
        as previous_stage_people,
    w.clicks,
    b.benchmark_low,
    b.benchmark_high
from wide as w
inner join {{ ref('channels') }} as c on w.channel = c.channel
inner join {{ ref('funnel_benchmarks') }} as b on b.stage = '{{ s }}'
{% if not loop.last %}union all{% endif %}
{% endfor %}
