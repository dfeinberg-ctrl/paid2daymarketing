-- Paid vs blended CAC inputs by day. Dashboard ratios:
--   paid CAC = SUM(paid_spend) / SUM(paid_funded)
--   blended CAC = (SUM(paid_spend) + SUM(seo_cost)) / (SUM(paid_funded) + SUM(organic_funded))
select
    date_day,
    sum(case when is_paid then spend else 0 end) as paid_spend,
    sum(case when channel = 'organic' then spend else 0 end) as seo_cost,
    sum(case when is_paid then funded else 0 end) as paid_funded,
    sum(case when channel = 'organic' then funded else 0 end) as organic_funded
from {{ ref('mart_money_view') }}
group by 1
