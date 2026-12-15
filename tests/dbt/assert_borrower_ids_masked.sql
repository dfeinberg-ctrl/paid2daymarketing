-- Every borrower ID reaching the models is masked as P2D-##### (rule 4). P2D-ABCDE fails.
select borrower_id from {{ ref('stg_loan_ledger__borrowers') }}
where not {{ is_masked_id('borrower_id') }}
union all
select borrower_id from {{ ref('stg_singular__events') }}
where borrower_id is not null and not {{ is_masked_id('borrower_id') }}
