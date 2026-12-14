select
    cast(ad_group_criterion_criterion_id as {{ dbt.type_string() }}) as keyword_id,
    cast(campaign_id as {{ dbt.type_string() }}) as campaign_id,
    cast(segments_date as date) as date_day,
    cast(metrics_cost_micros as {{ dbt.type_float() }}) / 1000000 as spend,
    metrics_impressions as impressions,
    metrics_clicks as clicks
from {{ source('google_ads', 'ads_KeywordBasicStats') }}
