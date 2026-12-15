-- Rule 2, checked against a fresh count from int_borrowers, not the mart's own numbers.
{% set dims = ['age_band', 'sa4_name', 'anzsco_group', 'employer_industry', 'pay_cycle'] %}
{% set min_show = var('persona_min_show') %}
{% set min_rate = var('persona_min_rate_count') %}
with recount as (
    {% for d in dims %}
    select
        '{{ d }}' as dimension,
        {{ d }} as value,
        count(*) as n,
        sum(case when is_hardship then 1 else 0 end) as hardship_n,
        sum(case when has_arrears then 1 else 0 end) as arrears_n
    from {{ ref('int_borrowers') }}
    group by {{ d }}
    {% if not loop.last %}union all{% endif %}
    {% endfor %}
),

m as (
    select r.dimension, r.value, r.n, r.hardship_n, r.arrears_n, p.is_hidden, p.can_recommend,
        p.funded, p.organic_funded, p.cost_per_funded, p.fees_90d_per_funded,
        p.net_90d_per_funded, p.arrears_rate, p.hardship_rate, p.share_of_funded,
        p.dimension is null as is_missing
    from recount as r
    left join {{ ref('mart_personas') }} as p on r.dimension = p.dimension and r.value = p.value
)

select dimension, value, 'missing from mart' as problem from m where is_missing
union all
select dimension, value, 'group under {{ min_show }} shown' from m where n < {{ min_show }} and not is_hidden
union all
select dimension, value, 'hidden group shows a figure' from m
where is_hidden and coalesce(funded, organic_funded, cost_per_funded, fees_90d_per_funded,
    net_90d_per_funded, arrears_rate, hardship_rate, share_of_funded) is not null
union all
select dimension, value, 'funded differs from recount' from m where not is_hidden and funded != n
union all
select dimension, value, 'recommended while hidden or small' from m
where can_recommend and (is_hidden or n < {{ var('persona_min_recommend') }})
union all
select dimension, value, 'organic sub-count under {{ min_show }}' from m
where organic_funded < {{ min_show }}
union all
select dimension, value, 'hardship rate on a tiny count' from m
where hardship_rate is not null and hardship_n between 1 and {{ min_rate - 1 }}
union all
select dimension, value, 'arrears rate on a tiny count' from m
where arrears_rate is not null and arrears_n between 1 and {{ min_rate - 1 }}
union all
-- Hidden groups' combined size must be 0 or 30+, or it can be worked out by subtraction.
select dimension, cast(null as {{ dbt.type_string() }}), 'hidden total recoverable' from m
group by dimension
having sum(case when is_hidden then n else 0 end) between 1 and {{ min_show - 1 }}
