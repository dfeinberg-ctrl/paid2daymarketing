-- Every day of every month that has a monthly cost (affiliates, SEO), to spread it evenly.
with months as (
    select distinct month_start from {{ ref('stg_affiliates__monthly') }}
    union
    select distinct month_start from {{ ref('stg_seo_cost__monthly') }}
)

select
    m.month_start,
    cast({{ dbt.dateadd('day', 'n.generated_number - 1', 'm.month_start') }} as date) as date_day,
    {{ dbt.datediff('m.month_start', dbt.dateadd('month', 1, 'm.month_start'), 'day') }}
        as days_in_month
from months as m
cross join ({{ dbt.generate_series(31) }}) as n
where {{ dbt.dateadd('day', 'n.generated_number - 1', 'm.month_start') }}
    < {{ dbt.dateadd('month', 1, 'm.month_start') }}
