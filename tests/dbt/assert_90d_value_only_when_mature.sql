-- 90-day value must be null until a full 90 days have passed, or recent periods read as low return.
select 'mart_money_view' as model, cast(date_day as {{ dbt.type_string() }}) as at_date
from {{ ref('mart_money_view') }}
where not is_90d_mature and net_value_90d is not null
union all
select 'int_borrowers', cast(funded_on as {{ dbt.type_string() }})
from {{ ref('int_borrowers') }}
where not {{ is_90d_mature('funded_on') }} and (fees_90d is not null or net_value_90d is not null)
