-- Personas: one row per dimension value. Aggregates only (rule 2):
-- groups under persona_min_show funded borrowers show no figures at all, and if the hidden groups
-- in a dimension add up to fewer than that, the next-smallest group is hidden too, so no hidden
-- group can be worked out by subtraction. Groups under persona_min_recommend are never recommended.
-- Sub-counts under persona_min_show and rates on 1 to persona_min_rate_count-1 borrowers are blank.
-- Inputs are ledger persona fields only; no credit-bureau or bank (CDR) data (rule 3).
{% set dims = ['age_band', 'sa4_name', 'anzsco_group', 'employer_industry', 'pay_cycle'] %}
with cpf as (
    select channel, sum(spend) / nullif(sum(funded), 0) as cost_per_funded
    from {{ ref('mart_money_view') }} where is_paid group by 1
),

b as (
    select i.*, c.cost_per_funded as acquisition_cost
    from {{ ref('int_borrowers') }} as i
    left join cpf as c on i.channel = c.channel
),

total as (select count(*) as n from b),

grouped as (
    {% for d in dims %}
    select
        '{{ d }}' as dimension,
        {{ d }} as value,
        count(*) as funded,
        sum(case when channel = 'organic' then 1 else 0 end) as organic_funded,
        sum(acquisition_cost) / nullif(count(acquisition_cost), 0) as cost_per_funded,
        avg(fees_90d) as fees_90d_per_funded,
        avg(net_value_90d) as net_90d_per_funded,
        sum(case when has_arrears then 1 else 0 end) as arrears_n,
        sum(case when is_hardship then 1 else 0 end) as hardship_n
    from b
    group by {{ d }}
    {% if not loop.last %}union all{% endif %}
    {% endfor %}
),

flagged as (
    select
        *,
        funded < {{ var('persona_min_show') }} as is_small,
        sum(case when funded < {{ var('persona_min_show') }} then funded else 0 end)
            over (partition by dimension) as small_total,
        -- Funded in the visible groups smaller than this one.
        coalesce(sum(case when funded >= {{ var('persona_min_show') }} then funded end) over (
            partition by dimension
            order by case when funded < {{ var('persona_min_show') }} then 0 else 1 end, funded, value
            rows between unbounded preceding and 1 preceding
        ), 0) as smaller_visible
    from grouped
),

g as (
    select
        *,
        is_small or (
            small_total > 0 and small_total + smaller_visible < {{ var('persona_min_show') }}
        ) as is_hidden
    from flagged
)

{% set min_rate = var('persona_min_rate_count') %}
select
    g.dimension,
    g.value,
    g.is_hidden,
    not g.is_hidden and g.funded >= {{ var('persona_min_recommend') }} as can_recommend,
    case when not g.is_hidden then g.funded end as funded,
    case when not g.is_hidden and g.organic_funded >= {{ var('persona_min_show') }}
        then g.organic_funded end as organic_funded,
    case when not g.is_hidden then g.cost_per_funded end as cost_per_funded,
    case when not g.is_hidden then g.fees_90d_per_funded end as fees_90d_per_funded,
    case when not g.is_hidden then g.net_90d_per_funded end as net_90d_per_funded,
    case when not g.is_hidden and (g.arrears_n = 0 or g.arrears_n >= {{ min_rate }})
        then g.arrears_n * 1.0 / g.funded end as arrears_rate,
    case when not g.is_hidden and (g.hardship_n = 0 or g.hardship_n >= {{ min_rate }})
        then g.hardship_n * 1.0 / g.funded end as hardship_rate,
    case when not g.is_hidden then g.funded * 1.0 / t.n end as share_of_funded
from g
cross join total as t
