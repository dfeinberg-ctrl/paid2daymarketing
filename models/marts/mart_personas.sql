-- Personas: one row per dimension value. Aggregates only (rule 2):
-- groups under persona_min_show funded borrowers show no figures at all;
-- groups under persona_min_recommend are shown but never recommended on.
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
        avg(case when has_arrears then 1.0 else 0 end) as arrears_rate,
        avg(case when is_hardship then 1.0 else 0 end) as hardship_rate
    from b
    group by {{ d }}
    {% if not loop.last %}union all{% endif %}
    {% endfor %}
)

select
    g.dimension,
    g.value,
    g.funded < {{ var('persona_min_show') }} as is_hidden,
    g.funded >= {{ var('persona_min_recommend') }}
        and g.funded >= {{ var('persona_min_show') }} as can_recommend,
    {% for col in ['funded', 'organic_funded', 'cost_per_funded', 'fees_90d_per_funded',
                   'net_90d_per_funded', 'arrears_rate', 'hardship_rate'] %}
    case when g.funded >= {{ var('persona_min_show') }} then g.{{ col }} end as {{ col }},
    {% endfor %}
    case when g.funded >= {{ var('persona_min_show') }} then g.funded * 1.0 / t.n end
        as share_of_funded
from grouped as g
cross join total as t
