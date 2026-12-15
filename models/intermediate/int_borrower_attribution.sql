-- One row per borrower: the device that reached first advance funded (earliest), so a borrower
-- with two phones is counted once. Join ledger data to this, never to int_attribution.
select borrower_id, channel, is_modelled, ad_id, keyword
from (
    select
        *,
        row_number() over (
            partition by borrower_id
            order by
                case when first_advance_funded_on is null then 1 else 0 end,
                first_advance_funded_on,
                device_id
        ) as device_rank
    from {{ ref('int_attribution') }}
    where borrower_id is not null
) as d
where device_rank = 1
