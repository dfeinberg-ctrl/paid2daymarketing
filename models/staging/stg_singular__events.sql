-- One row per attributed event. Channel keys match the money view.
-- shortcut: column names are ours until the real Singular export is checked in step 6.
select
    cast(event_utc_timestamp as timestamp) as event_at,
    {{ sydney_date('cast(event_utc_timestamp as timestamp)') }} as date_day,  -- UTC in, Sydney day out
    case when event_name = '__INSTALL__' then 'install' else event_name end as event_name,
    device_id,
    nullif(cast(custom_user_id as {{ dbt.type_string() }}), '') as borrower_id,
    platform,
    case
        when cast(is_organic as {{ dbt.type_boolean() }}) then 'organic'
        when partner_name = 'AdWords' and campaign_name like '%Search%' then 'google_search'
        when partner_name = 'AdWords' then 'google_app'
        when partner_name = 'Apple Search Ads' then 'apple_search_ads'
        when partner_name = 'Facebook' then 'meta'
        when partner_name = 'TikTok' then 'tiktok'
        when partner_name = 'Snapchat' then 'snapchat'
        when partner_name = 'Affiliates' then 'affiliates'
        else 'other'
    end as channel,
    nullif(campaign_name, '') as campaign_name,
    nullif(cast(ad_id as {{ dbt.type_string() }}), '') as ad_id,
    nullif(ad_name, '') as ad_name,
    nullif(keyword, '') as keyword,
    nullif(search_term, '') as search_term,
    cast(is_organic as {{ dbt.type_boolean() }}) as is_organic,
    cast(is_modelled as {{ dbt.type_boolean() }}) as is_modelled,
    nullif(referrer, '') as referrer
from {{ source('singular', 'attributed_events') }}
