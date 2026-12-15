{# The date the ledger is "as of": its latest advance.
   shortcut: use the ledger export's snapshot date once the real export lands (step 6). #}
{% macro ledger_as_of() %}
    (select max(disbursed_on) from {{ ref('stg_loan_ledger__advances') }})
{% endmacro %}
