{# True when a date is 90+ days before the ledger's as-of date, so a full 90-day window has passed. #}
{% macro is_90d_mature(date_col) %}
    {{ date_col }} <= cast({{ dbt.dateadd('day', -90, ledger_as_of()) }} as date)
{% endmacro %}
