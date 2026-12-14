select
    cast(data_date as date) as date_day,
    replace(url, 'https://paid2day.com.au', '') as landing_page,
    nullif(query, '') as query,
    device,
    impressions,
    clicks,
    case
        when nullif(query, '') is null then 'anonymised'
        when {{ is_brand('query') }} then 'brand'
        when {% for t in var('persona_terms') %}lower(query) like '%{{ t }}%'{% if not loop.last %} or {% endif %}{% endfor %}
            then 'persona'
        else 'non_brand'
    end as query_group
from {{ source('search_console', 'searchdata_url_impression') }}
where search_type = 'WEB'
