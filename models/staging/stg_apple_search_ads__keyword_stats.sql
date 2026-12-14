select
    cast(r.id as {{ dbt.type_string() }}) as keyword_id,
    h.text as keyword,
    cast(h.campaign_id as {{ dbt.type_string() }}) as campaign_id,
    cast(r.date as date) as date_day,
    cast(r.local_spend_amount as {{ dbt.type_float() }}) as spend,
    r.impressions,
    r.taps as clicks,
    r.new_downloads as downloads
from {{ source('apple_search_ads', 'keyword_report') }} as r
left join {{ source('apple_search_ads', 'keyword_history') }} as h on r.id = h.id
