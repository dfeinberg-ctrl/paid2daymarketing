select
    cast(ad_group_criterion_criterion_id as {{ dbt.type_string() }}) as keyword_id,
    cast(campaign_id as {{ dbt.type_string() }}) as campaign_id,
    ad_group_criterion_keyword_text as keyword,
    ad_group_criterion_keyword_match_type as match_type
from {{ source('google_ads', 'ads_Keyword') }}
