-- Every borrower ID reaching the models is masked as P2D-##### (rule 4).
select borrower_id from {{ ref('stg_loan_ledger__borrowers') }}
where not (borrower_id like 'P2D-%' and {{ dbt.length('borrower_id') }} = 9)
union all
select borrower_id from {{ ref('stg_singular__events') }}
where borrower_id is not null
    and not (borrower_id like 'P2D-%' and {{ dbt.length('borrower_id') }} = 9)
