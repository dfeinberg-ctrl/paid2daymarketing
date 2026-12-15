-- shortcut: spend assumed to be in dollars, not cents; check on the first real Fivetran sync.
-- ad_history holds one row per edit: join only the latest, or spend multiplies.
with h as (
    select
        *,
        row_number() over (partition by ad_id order by updated_at desc) as version_rank
    from {{ source('tiktok_ads', 'ad_history') }}
)

select
    cast(r.ad_id as {{ dbt.type_string() }}) as ad_id,
    cast(cast(r.stat_time_day as timestamp) as date) as date_day,
    h.ad_name,
    h.ad_text,
    cast(r.spend as {{ dbt.type_float() }}) as spend,
    r.impressions,
    r.clicks
from {{ source('tiktok_ads', 'ad_report_daily') }} as r
left join h on r.ad_id = h.ad_id and h.version_rank = 1
