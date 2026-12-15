-- One row per grain in every mart, so dashboards never sum a row twice.
{% set grains = {
    'mart_money_view': 'date_day, channel',
    'mart_funnel': 'date_day, channel, stage',
    'mart_organic_daily': 'date_day, source',
    'mart_blended_cac': 'date_day',
    'mart_ads': 'month_start, channel, ad_id',
    'mart_keywords': 'month_start, channel, keyword',
    'mart_search_terms': 'month_start, channel, keyword, search_term',
    'mart_seo_pages': 'month_start, landing_page, query_group',
    'mart_cohort_payback': 'cohort_month, channel',
    'mart_retention': 'cohort_month, channel, month_number',
    'mart_personas': 'dimension, value',
} %}
{% for mart, grain in grains.items() %}
select '{{ mart }}' as mart, count(*) as n from {{ ref(mart) }}
group by {{ grain }} having count(*) > 1
{% if not loop.last %}union all{% endif %}
{% endfor %}
