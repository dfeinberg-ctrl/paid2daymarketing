{# Rule 4: a masked borrower ID is P2D- and exactly five digits. #}
{% macro is_masked_id(col) %}{{ return(adapter.dispatch('is_masked_id')(col)) }}{% endmacro %}

{% macro bigquery__is_masked_id(col) %}regexp_contains({{ col }}, r'^P2D-[0-9]{5}$'){% endmacro %}

{% macro default__is_masked_id(col) %}regexp_full_match({{ col }}, '^P2D-[0-9]{5}$'){% endmacro %}
