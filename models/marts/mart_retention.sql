-- Retention curve: share of each funded-month cohort that took an advance in each later month.
with active as (
    select
        cast({{ dbt.date_trunc('month', 'funded_on') }} as date) as cohort_month,
        channel,
        {{ dbt.datediff(dbt.date_trunc('month', 'funded_on'), dbt.date_trunc('month', 'disbursed_on'), 'month') }}
            as month_number,
        count(distinct borrower_id) as active_borrowers
    from {{ ref('int_advance_value') }}
    group by 1, 2, 3
),

cohorts as (
    select cohort_month, channel, count(*) as cohort_size
    from {{ ref('int_borrowers') }} group by 1, 2
)

select
    a.cohort_month,
    a.channel,
    a.month_number,
    c.cohort_size,
    a.active_borrowers,
    a.active_borrowers * 1.0 / c.cohort_size as active_share
from active as a
inner join cohorts as c on a.cohort_month = c.cohort_month and a.channel = c.channel
