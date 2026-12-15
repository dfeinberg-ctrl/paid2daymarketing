-- S6: an advance repaid after its due date was funded for longer, so it must cost more than
-- funding to the due date alone.
select advance_id
from {{ ref('int_advance_value') }}
where repaid_on > due_on
    and funding_cost <= amount * {{ var('funding_cost_apr') }}
        * {{ dbt.datediff('disbursed_on', 'due_on', 'day') }} / 365.0
