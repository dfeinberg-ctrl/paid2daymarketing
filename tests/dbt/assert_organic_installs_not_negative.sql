-- S4: organic installs are store installs minus paid ones; a negative means the paid
-- subtraction hit the wrong bucket (e.g. Android paid installs taken off iOS).
select date_day, source, installs from {{ ref('mart_organic_daily') }} where installs < 0
