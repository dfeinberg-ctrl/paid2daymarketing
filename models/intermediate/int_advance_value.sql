-- Each advance valued at expected net revenue (CLAUDE.md rule 8):
-- fee - expected credit loss - funding cost - payment fees. Rates are vars in dbt_project.yml.
select
    a.advance_id,
    a.borrower_id,
    coalesce(t.channel, 'unattributed') as channel,
    b.funded_on,
    a.advance_seq,
    a.disbursed_on,
    {{ dbt.datediff('b.funded_on', 'a.disbursed_on', 'day') }} as days_after_funded,
    a.amount,
    a.fee,
    a.amount * {{ var('ecl_rate') }} as expected_credit_loss,
    a.amount * {{ var('funding_cost_apr') }}
        * {{ dbt.datediff('a.disbursed_on', 'a.due_on', 'day') }} / 365.0 as funding_cost,
    {{ var('payment_fee_per_advance') }} as payment_fees,
    a.fee
        - a.amount * {{ var('ecl_rate') }}
        - a.amount * {{ var('funding_cost_apr') }}
            * {{ dbt.datediff('a.disbursed_on', 'a.due_on', 'day') }} / 365.0
        - {{ var('payment_fee_per_advance') }} as net_value,
    a.days_in_arrears > 0 as is_in_arrears,
    a.consecutive_advance_n
from {{ ref('stg_loan_ledger__advances') }} as a
inner join {{ ref('stg_loan_ledger__borrowers') }} as b on a.borrower_id = b.borrower_id
left join {{ ref('int_borrower_attribution') }} as t on a.borrower_id = t.borrower_id
