-- ad_history holds one row per edit: join only the latest, or spend multiplies.
with h as (
    select
        *,
        row_number() over (partition by id order by updated_at desc) as version_rank
    from {{ source('snapchat_ads', 'ad_history') }}
)

select
    cast(r.ad_id as {{ dbt.type_string() }}) as ad_id,
    cast(r.date as date) as date_day,
    h.name as ad_name,
    cast(r.spend as {{ dbt.type_float() }}) / 1000000 as spend,
    r.impressions,
    r.swipes as clicks
from {{ source('snapchat_ads', 'ad_daily_report') }} as r
left join h on r.ad_id = h.id and h.version_rank = 1
