-- A borrower with two phones must still be one row, or their fees count twice.
select borrower_id, count(*) as devices
from {{ ref('int_borrower_attribution') }}
group by borrower_id
having count(*) > 1
