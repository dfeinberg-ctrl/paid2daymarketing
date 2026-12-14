-- One row per funded borrower: persona fields, channel, value and guardrail flags.
with v as (
    select
        borrower_id,
        count(*) as advances,
        sum(fee) as fees,
        sum(net_value) as net_value,
        sum(case when days_after_funded < 90 then fee else 0 end) as fees_90d,
        sum(case when days_after_funded < 90 then net_value else 0 end) as net_value_90d,
        max(case when is_in_arrears then 1 else 0 end) = 1 as has_arrears,
        max(consecutive_advance_n) as max_consecutive_advances
    from {{ ref('int_advance_value') }}
    group by borrower_id
)

select
    b.borrower_id,
    b.funded_on,
    cast({{ dbt.date_trunc('month', 'b.funded_on') }} as date) as cohort_month,
    coalesce(t.channel, 'unattributed') as channel,
    coalesce(t.is_modelled, false) as is_modelled,
    b.age_band,
    b.sa4_name,
    b.anzsco_group,
    b.employer_industry,
    b.pay_cycle,
    b.is_hardship,
    v.advances,
    v.fees,
    v.net_value,
    v.fees_90d,
    v.net_value_90d,
    v.has_arrears,
    -- Rule 6: never target or win back these borrowers.
    b.is_hardship or v.max_consecutive_advances >= 3 as is_excluded_from_marketing
from {{ ref('stg_loan_ledger__borrowers') }} as b
inner join v on b.borrower_id = v.borrower_id
left join {{ ref('int_attribution') }} as t on b.borrower_id = t.borrower_id
