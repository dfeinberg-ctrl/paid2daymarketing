-- SEO landing pages x query group (brand / non_brand / persona / anonymised), per month.
-- Store clicks: the page's GA4 store-badge clicks, split across query groups by Search Console
-- clicks. Installs, funded and fees: the month's SEO totals split by store clicks. Modelled.
with sc as (
    select cast({{ dbt.date_trunc('month', 'date_day') }} as date) as month_start, landing_page, query_group,
        sum(impressions) as impressions, sum(clicks) as clicks
    from {{ ref('stg_search_console__pages') }} group by 1, 2, 3
),

badge as (
    select cast({{ dbt.date_trunc('month', 'date_day') }} as date) as month_start, landing_page, count(*) as store_clicks
    from {{ ref('stg_ga4__sessions') }}
    where store_badge_click and session_medium = 'organic'
    group by 1, 2
),

rows_ as (
    select
        sc.month_start,
        sc.landing_page,
        sc.query_group,
        sc.impressions,
        sc.clicks,
        coalesce(b.store_clicks, 0) * sc.clicks * 1.0
            / nullif(sum(sc.clicks) over (partition by sc.month_start, sc.landing_page), 0)
            as store_clicks
    from sc
    left join badge as b on sc.month_start = b.month_start and sc.landing_page = b.landing_page
),

seo as (
    select cast({{ dbt.date_trunc('month', 'date_day') }} as date) as month_start, sum(installs) as installs, sum(funded) as funded,
        sum(fees) as fees, sum(net_value) as net_value
    from {{ ref('mart_organic_daily') }} where source = 'seo_web'
    group by 1
)

select
    r.month_start,
    r.landing_page,
    r.query_group,
    r.impressions,
    r.clicks,
    r.store_clicks,
    {% for c in ['installs', 'funded', 'fees', 'net_value'] %}
    s.{{ c }} * r.store_clicks
        / nullif(sum(r.store_clicks) over (partition by r.month_start), 0) as {{ c }},
    {% endfor %}
    true as is_modelled
from rows_ as r
inner join seo as s on r.month_start = s.month_start
