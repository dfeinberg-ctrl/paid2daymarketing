-- shortcut: spend assumed to be in dollars, not cents; check on the first real Fivetran sync.
select
    cast(r.ad_id as {{ dbt.type_string() }}) as ad_id,
    cast(cast(r.stat_time_day as timestamp) as date) as date_day,
    h.ad_name,
    h.ad_text,
    cast(r.spend as {{ dbt.type_float() }}) as spend,
    r.impressions,
    r.clicks
from {{ source('tiktok_ads', 'ad_report_daily') }} as r
left join {{ source('tiktok_ads', 'ad_history') }} as h on r.ad_id = h.ad_id
