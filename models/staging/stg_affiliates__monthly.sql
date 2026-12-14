select
    cast(concat(cast(month as {{ dbt.type_string() }}), '-01') as date) as month_start,
    partner,
    cast(spend_aud as {{ dbt.type_float() }}) as spend,
    impressions,
    clicks,
    leads
from {{ source('affiliates', 'monthly_upload') }}
