select
    cast(r.ad_id as {{ dbt.type_string() }}) as ad_id,
    cast(r.date as date) as date_day,
    h.name as ad_name,
    cast(r.spend as {{ dbt.type_float() }}) / 1000000 as spend,
    r.impressions,
    r.swipes as clicks
from {{ source('snapchat_ads', 'ad_daily_report') }} as r
left join {{ source('snapchat_ads', 'ad_history') }} as h on r.ad_id = h.id
