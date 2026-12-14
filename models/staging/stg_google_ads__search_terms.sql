-- The criterion resource name ends in <ad_group_id>~<criterion_id>.
select
    cast(segments_date as date) as date_day,
    cast(campaign_id as {{ dbt.type_string() }}) as campaign_id,
    search_term_view_search_term as search_term,
    {{ dbt.split_part('segments_keyword_ad_group_criterion', "'~'", 2) }} as keyword_id,
    cast(metrics_cost_micros as {{ dbt.type_float() }}) / 1000000 as spend,
    metrics_impressions as impressions,
    metrics_clicks as clicks
from {{ source('google_ads', 'ads_SearchQueryStats') }}
