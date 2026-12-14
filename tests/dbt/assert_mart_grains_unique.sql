-- One row per grain in the marts the dashboards sum over.
select 'mart_money_view' as mart, count(*) as n from {{ ref('mart_money_view') }}
group by date_day, channel having count(*) > 1
union all
select 'mart_funnel', count(*) from {{ ref('mart_funnel') }}
group by date_day, channel, stage having count(*) > 1
union all
select 'mart_organic_daily', count(*) from {{ ref('mart_organic_daily') }}
group by date_day, source having count(*) > 1
