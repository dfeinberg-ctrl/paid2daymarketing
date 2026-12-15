-- The transfer re-writes this table daily; keep only the newest copy, or spend multiplies.
select
    cast(campaign_id as {{ dbt.type_string() }}) as campaign_id,
    campaign_name,
    campaign_advertising_channel_type as channel_type,
    case when campaign_advertising_channel_type = 'SEARCH' then 'google_search' else 'google_app' end
        as channel
from {{ source('google_ads', 'ads_Campaign') }}
where _DATA_DATE = _LATEST_DATE
