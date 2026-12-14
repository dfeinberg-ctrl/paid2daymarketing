select
    cast(concat(cast(month as {{ dbt.type_string() }}), '-01') as date) as month_start,
    item,
    cast(cost_aud as {{ dbt.type_float() }}) as cost
from {{ source('seo_cost', 'monthly') }}
