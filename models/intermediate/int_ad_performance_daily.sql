-- Every paid channel in one shape, at the lowest grain where its spend is complete:
-- Google Search by keyword, Google App by ad, social by ad, Apple Search Ads by keyword,
-- affiliates by partner (monthly statement spread evenly over the month's days). Summing spend by channel never double counts.
with google_search as (
    select
        s.date_day, 'google_search' as channel, c.campaign_name,
        cast(null as {{ dbt.type_string() }}) as ad_id,
        cast(null as {{ dbt.type_string() }}) as ad_name,
        cast(null as {{ dbt.type_string() }}) as ad_text,
        s.keyword_id, k.keyword, s.spend, s.impressions, s.clicks
    from {{ ref('stg_google_ads__keyword_stats') }} as s
    inner join {{ ref('stg_google_ads__keywords') }} as k on s.keyword_id = k.keyword_id
    inner join {{ ref('stg_google_ads__campaigns') }} as c on s.campaign_id = c.campaign_id
    where c.channel = 'google_search'
),

google_app as (
    select
        s.date_day, 'google_app' as channel, c.campaign_name,
        s.ad_id, cast(null as {{ dbt.type_string() }}) as ad_name, a.headlines as ad_text,
        cast(null as {{ dbt.type_string() }}) as keyword_id,
        cast(null as {{ dbt.type_string() }}) as keyword,
        s.spend, s.impressions, s.clicks
    from {{ ref('stg_google_ads__ad_stats') }} as s
    inner join {{ ref('stg_google_ads__ads') }} as a on s.ad_id = a.ad_id
    inner join {{ ref('stg_google_ads__campaigns') }} as c on s.campaign_id = c.campaign_id
    where a.ad_type = 'APP_AD'
),

social as (
    select date_day, 'meta' as channel, ad_id, ad_name,
        cast(null as {{ dbt.type_string() }}) as ad_text, spend, impressions, clicks
    from {{ ref('stg_meta__ad_stats') }}
    union all
    select date_day, 'tiktok', ad_id, ad_name, ad_text, spend, impressions, clicks
    from {{ ref('stg_tiktok__ad_stats') }}
    union all
    select date_day, 'snapchat', ad_id, ad_name, cast(null as {{ dbt.type_string() }}),
        spend, impressions, clicks
    from {{ ref('stg_snapchat__ad_stats') }}
)

select * from google_search
union all
select * from google_app
union all
select
    date_day, channel, cast(null as {{ dbt.type_string() }}) as campaign_name,
    ad_id, ad_name, ad_text,
    cast(null as {{ dbt.type_string() }}), cast(null as {{ dbt.type_string() }}),
    spend, impressions, clicks
from social
union all
select
    date_day, 'apple_search_ads', cast(null as {{ dbt.type_string() }}),
    cast(null as {{ dbt.type_string() }}), cast(null as {{ dbt.type_string() }}),
    cast(null as {{ dbt.type_string() }}),
    keyword_id, keyword, spend, impressions, clicks
from {{ ref('stg_apple_search_ads__keyword_stats') }}
union all
select
    d.date_day, 'affiliates', a.partner,
    cast(null as {{ dbt.type_string() }}), cast(null as {{ dbt.type_string() }}),
    cast(null as {{ dbt.type_string() }}), cast(null as {{ dbt.type_string() }}),
    cast(null as {{ dbt.type_string() }}),
    a.spend / d.days_in_month,
    a.impressions * 1.0 / d.days_in_month,
    a.clicks * 1.0 / d.days_in_month
from {{ ref('stg_affiliates__monthly') }} as a
inner join {{ ref('int_month_days') }} as d on a.month_start = d.month_start
