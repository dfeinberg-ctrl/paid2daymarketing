{# True when a date is 90+ days before the ledger's latest advance, so a full 90-day window has passed.
   shortcut: "as of" is the latest disbursement; use the ledger export's snapshot date in step 6. #}
{% macro is_90d_mature(date_col) %}
    {{ date_col }} <= cast({{ dbt.dateadd('day', -90,
        "(select max(disbursed_on) from " ~ ref('stg_loan_ledger__advances') ~ ")") }} as date)
{% endmacro %}
