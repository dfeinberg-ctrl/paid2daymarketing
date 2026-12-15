-- Organic installs, sign-ups, funded and fees by day and source (docs/03-seo-organic.md).
-- Installs come from the store reports with paid installs taken out:
--   App Store search minus Apple Search Ads; web referrers minus Google Search and affiliates,
--   iOS from the App Store's web bucket and Android from Play's third-party referrals;
--   the web remainder split into SEO and referral by GA4 store-badge clicks; direct is what's left.
-- Sign-ups, funded and fees are organic totals split by each source's share of that month's
-- organic installs (and that month's GA4 SEO share): always a modelled split.
-- shortcut: Android SEO installs carry a referrer and could be matched exactly; not done yet.
with ios as (
    select date_day, source_type, sum(downloads) as n
    from {{ ref('stg_app_store__downloads') }} group by 1, 2
),

play as (
    select date_day, traffic_source, sum(installs) as n
    from {{ ref('stg_google_play__traffic_source') }} group by 1, 2
),

singular as (
    select
        install_on as date_day,
        sum(case when channel = 'organic' then 1 else 0 end) as organic,
        sum(case when channel = 'apple_search_ads' then 1 else 0 end) as asa,
        sum(case when channel in ('google_search', 'affiliates') and platform = 'ios'
            then 1 else 0 end) as paid_web_ios,
        sum(case when channel in ('google_search', 'affiliates') and platform = 'android'
            then 1 else 0 end) as paid_web_android
    from {{ ref('int_attribution') }}
    where install_on is not null  -- a sign-in on a second phone is not an install
    group by 1
),

ga4 as (
    select
        cast({{ dbt.date_trunc('month', 'date_day') }} as date) as month_start,
        sum(case when session_medium = 'organic' then 1 else 0 end) * 1.0
        / nullif(sum(case when session_medium in ('organic', 'referral') then 1 else 0 end), 0)
            as seo_share
    from {{ ref('stg_ga4__sessions') }}
    where store_badge_click
    group by 1
),

days as (
    select
        s.date_day,
        s.organic,
        coalesce(max(case when i.source_type = 'App Store search' then i.n end), 0) - s.asa
            as app_store_search,
        coalesce(max(case when i.source_type = 'App Store browse' then i.n end), 0)
            as app_store_browse,
        coalesce(max(case when i.source_type = 'Web referrer' then i.n end), 0) - s.paid_web_ios
            as web,
        s.paid_web_android
    from singular as s
    left join ios as i on s.date_day = i.date_day
    group by s.date_day, s.organic, s.asa, s.paid_web_ios, s.paid_web_android
),

installs as (
    select
        d.date_day,
        d.organic,
        d.app_store_search,
        d.app_store_browse,
        coalesce(max(case when p.traffic_source = 'Google Play search' then p.n end), 0)
            as play_search,
        coalesce(max(case when p.traffic_source = 'Google Play explore' then p.n end), 0)
            as play_explore,
        d.web + coalesce(max(case when p.traffic_source = 'Third-party referrals' then p.n end), 0)
            - d.paid_web_android as web
    from days as d
    left join play as p on d.date_day = p.date_day
    group by d.date_day, d.organic, d.app_store_search, d.app_store_browse, d.web, d.paid_web_android
),

by_source as (
    {% set sources = {
        'seo_web': 'i.web * g.seo_share',
        'app_store_search': 'i.app_store_search',
        'app_store_browse': 'i.app_store_browse',
        'play_search': 'i.play_search',
        'play_explore': 'i.play_explore',
        'referral': 'i.web * (1 - g.seo_share)',
        'direct': 'i.organic - i.web - i.app_store_search - i.app_store_browse'
                  ' - i.play_search - i.play_explore',
    } %}
    {% for name, expr in sources.items() %}
    select i.date_day, '{{ name }}' as source, {{ expr }} as installs,
        {{ name in ['seo_web', 'referral', 'direct'] }} as installs_modelled
    from installs as i
    inner join ga4 as g
        on cast({{ dbt.date_trunc('month', 'i.date_day') }} as date) = g.month_start
    {% if not loop.last %}union all{% endif %}
    {% endfor %}
),

shares as (
    select
        cast({{ dbt.date_trunc('month', 'date_day') }} as date) as month_start,
        source,
        sum(installs) * 1.0
            / sum(sum(installs)) over (partition by cast({{ dbt.date_trunc('month', 'date_day') }} as date))
            as share
    from by_source group by 1, 2
),

organic_daily as (
    select
        d.date_day,
        coalesce(su.n, 0) as signed_up,
        coalesce(fu.n, 0) as funded,
        coalesce(fu.fees, 0) as fees,
        coalesce(fu.net_value, 0) as net_value
    from (select distinct date_day from by_source) as d
    left join (
        select signed_up_on as date_day, count(*) as n from {{ ref('int_attribution') }}
        where channel = 'organic' and signed_up_on is not null group by 1
    ) as su on d.date_day = su.date_day
    left join (
        select funded_on as date_day, count(*) as n, sum(fees) as fees, sum(net_value) as net_value
        from {{ ref('int_borrowers') }} where channel = 'organic' group by 1
    ) as fu on d.date_day = fu.date_day
)

select
    b.date_day,
    b.source,
    b.installs,
    b.installs_modelled,
    o.signed_up * s.share as signed_up,
    o.funded * s.share as funded,
    o.fees * s.share as fees,
    o.net_value * s.share as net_value,
    true as conversions_modelled,
    -- SEO cost sits on the seo_web rows only: SEO cost per funded = SUM(cost) / SUM(funded).
    case when b.source = 'seo_web' then coalesce(c.cost, 0) else 0 end as cost
from by_source as b
inner join shares as s
    on b.source = s.source
    and cast({{ dbt.date_trunc('month', 'b.date_day') }} as date) = s.month_start
inner join organic_daily as o on b.date_day = o.date_day
left join (
    select d.date_day, sum(m.cost / d.days_in_month) as cost
    from {{ ref('stg_seo_cost__monthly') }} as m
    inner join {{ ref('int_month_days') }} as d on m.month_start = d.month_start
    group by 1
) as c on b.date_day = c.date_day
