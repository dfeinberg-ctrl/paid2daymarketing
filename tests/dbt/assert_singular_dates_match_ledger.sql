-- S1: Singular is UTC; the ledger and ad platforms use the Sydney day. If staging takes the UTC
-- date, about half of funded events land a day early. Allow 1% for real-world timing noise.
with singular as (
    select borrower_id, min(date_day) as funded_on
    from {{ ref('stg_singular__events') }}
    where event_name = 'first_advance_funded'
    group by 1
)

select count(*) as borrowers, sum(case when s.funded_on != b.funded_on then 1 else 0 end) as off
from singular as s
inner join {{ ref('stg_loan_ledger__borrowers') }} as b on s.borrower_id = b.borrower_id
having sum(case when s.funded_on != b.funded_on then 1 else 0 end) > 0.01 * count(*)
