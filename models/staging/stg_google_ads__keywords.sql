-- The transfer re-writes this table daily; keep only the newest copy, or spend multiplies.
select
    cast(ad_group_criterion_criterion_id as {{ dbt.type_string() }}) as keyword_id,
    cast(campaign_id as {{ dbt.type_string() }}) as campaign_id,
    ad_group_criterion_keyword_text as keyword,
    ad_group_criterion_keyword_match_type as match_type
from {{ source('google_ads', 'ads_Keyword') }}
where _DATA_DATE = _LATEST_DATE
