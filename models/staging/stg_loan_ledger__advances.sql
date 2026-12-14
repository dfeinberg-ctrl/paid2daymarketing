select
    advance_id,
    cast(borrower_id as {{ dbt.type_string() }}) as borrower_id,
    advance_seq,
    cast(disbursed_on as date) as disbursed_on,
    cast(due_on as date) as due_on,
    cast(repaid_on as date) as repaid_on,
    cast(amount_aud as {{ dbt.type_float() }}) as amount,
    cast(fee_aud as {{ dbt.type_float() }}) as fee,
    days_in_arrears,
    consecutive_advance_n
from {{ source('loan_ledger', 'advances') }}
