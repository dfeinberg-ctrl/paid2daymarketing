-- shortcut: spend assumed to be in dollars, not cents; check on the first real Fivetran sync.
select
    cast(ad_id as {{ dbt.type_string() }}) as ad_id,
    cast(date as date) as date_day,
    ad_name,
    cast(spend as {{ dbt.type_float() }}) as spend,
    impressions,
    inline_link_clicks as clicks
from {{ source('facebook_ads', 'basic_ad') }}
