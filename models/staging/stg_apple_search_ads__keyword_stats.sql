-- keyword_history holds one row per edit: join only the latest, or spend multiplies.
with h as (
    select
        *,
        row_number() over (partition by id order by modification_time desc) as version_rank
    from {{ source('apple_search_ads', 'keyword_history') }}
)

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
left join h on r.id = h.id and h.version_rank = 1
