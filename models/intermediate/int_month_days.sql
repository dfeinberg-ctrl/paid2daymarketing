-- Every day of every month that has a monthly cost (affiliates, SEO), to spread it evenly.
with months as (
    select distinct month_start from {{ ref('stg_affiliates__monthly') }}
    union distinct  -- BigQuery has no bare UNION
    select distinct month_start from {{ ref('stg_seo_cost__monthly') }}
)

select
    m.month_start,
    cast({{ dbt.dateadd('day', 'cast(n.generated_number as ' ~ dbt.type_int() ~ ') - 1', 'm.month_start') }} as date) as date_day,
    {{ dbt.datediff('m.month_start', dbt.dateadd('month', 1, 'm.month_start'), 'day') }}
        as days_in_month
from months as m
cross join ({{ dbt.generate_series(31) }}) as n
where {{ dbt.dateadd('day', 'cast(n.generated_number as ' ~ dbt.type_int() ~ ') - 1', 'm.month_start') }}
    < {{ dbt.dateadd('month', 1, 'm.month_start') }}
