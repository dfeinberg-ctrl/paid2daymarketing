{# The Sydney calendar day of a UTC timestamp. Ad platforms and the ledger report Sydney days. #}
{% macro sydney_date(ts) %}{{ return(adapter.dispatch('sydney_date')(ts)) }}{% endmacro %}

{% macro bigquery__sydney_date(ts) %}date({{ ts }}, 'Australia/Sydney'){% endmacro %}

{% macro default__sydney_date(ts) %}
    cast(timezone('Australia/Sydney', timezone('UTC', {{ ts }})) as date)
{% endmacro %}
