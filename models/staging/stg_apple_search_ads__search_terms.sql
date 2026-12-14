select
    cast(date as date) as date_day,
    cast(keyword_id as {{ dbt.type_string() }}) as keyword_id,
    keyword,
    search_term_text as search_term,
    cast(local_spend_amount as {{ dbt.type_float() }}) as spend,
    impressions,
    taps as clicks,
    new_downloads as downloads
from {{ source('apple_search_ads', 'search_term_report') }}
