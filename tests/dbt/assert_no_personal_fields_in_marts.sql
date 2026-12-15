-- No mart carries a personal field or a borrower-level ID (rules 1, 2 and 4).
-- Same name check as tests/test_fixtures.py, plus borrower_id / device_id.
-- Every mart, so dbt builds them before this test (add new marts here):
-- depends_on: {{ ref('mart_ads') }}
-- depends_on: {{ ref('mart_blended_cac') }}
-- depends_on: {{ ref('mart_cohort_payback') }}
-- depends_on: {{ ref('mart_funnel') }}
-- depends_on: {{ ref('mart_keywords') }}
-- depends_on: {{ ref('mart_money_view') }}
-- depends_on: {{ ref('mart_organic_daily') }}
-- depends_on: {{ ref('mart_personas') }}
-- depends_on: {{ ref('mart_retention') }}
-- depends_on: {{ ref('mart_search_terms') }}
-- depends_on: {{ ref('mart_seo_pages') }}
-- depends_on: {{ ref('mart_creative_tags') }}
-- depends_on: {{ ref('mart_creative_performance') }}
-- depends_on: {{ ref('mart_tag_performance') }}
-- depends_on: {{ ref('mart_creative_fatigue') }}
{% set bad = ['first_name', 'last_name', 'full_name', 'surname', 'dob', 'birth', 'address',
              'street', 'email', 'phone', 'mobile', 'postcode', 'passport', 'licence',
              'tax_file', 'employer_name', 'income', 'borrower_id', 'device_id', 'user_id'] %}
{% set found = [] %}
{% if execute %}
    {% for node in graph.nodes.values()
        if node.resource_type == 'model' and node.fqn[1] == 'marts' %}
        {% for col in adapter.get_columns_in_relation(ref(node.name)) %}
            {% for b in bad if b in col.name | lower %}
                {% do found.append((node.name, col.name)) %}
            {% endfor %}
        {% endfor %}
    {% endfor %}
{% endif %}
{% for model, col in found %}
select '{{ model }}' as model, '{{ col }}' as column_name
{% if not loop.last %}union all{% endif %}
{% else %}
select null as model, null as column_name where 1 = 0
{% endfor %}
