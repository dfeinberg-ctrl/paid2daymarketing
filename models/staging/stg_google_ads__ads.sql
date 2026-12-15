-- The transfer re-writes this table daily; keep only the newest copy, or spend multiplies.
select
    cast(ad_group_ad_ad_id as {{ dbt.type_string() }}) as ad_id,
    cast(campaign_id as {{ dbt.type_string() }}) as campaign_id,
    ad_group_ad_ad_type as ad_type,
    coalesce(
        ad_group_ad_ad_responsive_search_ad_headlines, ad_group_ad_ad_app_ad_headlines
    ) as headlines
from {{ source('google_ads', 'ads_Ad') }}
where _DATA_DATE = _LATEST_DATE
