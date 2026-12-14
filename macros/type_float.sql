{# DuckDB's FLOAT is 32-bit and drifts by cents; use DOUBLE like BigQuery's FLOAT64. #}
{% macro duckdb__type_float() %}double{% endmacro %}
