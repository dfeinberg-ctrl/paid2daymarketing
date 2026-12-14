{# True when the text contains a brand term (CLAUDE.md: paid2day, paid 2 day, paytime). #}
{% macro is_brand(col) -%}
    ({% for t in var('brand_terms') %}lower({{ col }}) like '%{{ t }}%'{% if not loop.last %} or {% endif %}{% endfor %})
{%- endmacro %}
