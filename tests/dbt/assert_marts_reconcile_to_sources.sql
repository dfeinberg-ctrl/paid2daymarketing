-- Marts add back up to the RAW source tables, not staging, so a fan-out inside staging shows.
-- Spend is summed straight from each platform's daily report, with no joins to history tables.
with raw_spend as (
    select
        (select sum(metrics_cost_micros) / 1000000.0
         from {{ source('google_ads', 'ads_KeywordBasicStats') }}) as google_search,
        -- App = ad spend in non-Search campaigns (staging picks App by ad type, so this is independent).
        (select sum(metrics_cost_micros) / 1000000.0
         from {{ source('google_ads', 'ads_AdBasicStats') }}
         where campaign_id in (
            select campaign_id from {{ source('google_ads', 'ads_Campaign') }}
            where campaign_advertising_channel_type != 'SEARCH')) as google_app,
        (select sum(cast(spend as {{ dbt.type_float() }}))
         from {{ source('facebook_ads', 'basic_ad') }}) as meta,
        (select sum(cast(spend as {{ dbt.type_float() }}))
         from {{ source('tiktok_ads', 'ad_report_daily') }}) as tiktok,
        (select sum(spend) / 1000000.0 from {{ source('snapchat_ads', 'ad_daily_report') }})
            as snapchat,
        (select sum(cast(local_spend_amount as {{ dbt.type_float() }}))
         from {{ source('apple_search_ads', 'keyword_report') }}) as apple_search_ads,
        (select sum(cast(spend_aud as {{ dbt.type_float() }}))
         from {{ source('affiliates', 'monthly_upload') }}) as affiliates
),

checks as (
    select 'paid spend' as check_name,
        (select sum(spend) from {{ ref('mart_money_view') }} where is_paid) as mart,
        (select google_search + google_app + meta + tiktok + snapchat + apple_search_ads
            + affiliates from raw_spend) as source
    union all
    select 'downloads (every install, unknown partners included)',
        (select sum(downloads) from {{ ref('mart_money_view') }}),
        (select count(distinct device_id) from {{ source('singular', 'attributed_events') }}
         where event_name = '__INSTALL__')
    union all
    select 'fees',
        (select sum(fees) from {{ ref('mart_money_view') }}),
        (select sum(fee) from {{ ref('stg_loan_ledger__advances') }})
    union all
    select 'funded',
        (select sum(funded) from {{ ref('mart_money_view') }}),
        (select count(*) from {{ ref('stg_loan_ledger__borrowers') }})
    union all
    select 'organic installs',
        (select sum(installs) from {{ ref('mart_organic_daily') }}),
        (select count(*) from {{ ref('stg_singular__events') }}
         where event_name = 'install' and channel = 'organic')
    union all
    select 'organic funded',
        (select sum(funded) from {{ ref('mart_organic_daily') }}),
        (select sum(funded) from {{ ref('mart_money_view') }} where channel = 'organic')
    union all
    select 'seo page clicks',
        (select sum(clicks) from {{ ref('mart_seo_pages') }}),
        (select sum(clicks) from {{ ref('stg_search_console__pages') }})
    union all
    select 'blended spend',
        (select sum(paid_spend + seo_cost) from {{ ref('mart_blended_cac') }}),
        (select sum(spend) from {{ ref('mart_money_view') }})
    union all
    select 'funnel funded',
        (select sum(people) from {{ ref('mart_funnel') }} where stage = 'first_advance_funded'),
        (select count(*) from {{ ref('stg_singular__events') }}
         where event_name = 'first_advance_funded')
    union all
    select 'funnel clicks',
        (select sum(people) from {{ ref('mart_funnel') }} where stage = 'clicks'),
        (select sum(clicks) from {{ ref('int_ad_performance_daily') }})
    union all
    select 'ads spend',
        (select sum(spend) from {{ ref('mart_ads') }}),
        (select google_app + meta + tiktok + snapchat from raw_spend)
    union all
    select 'keyword spend',
        (select sum(spend) from {{ ref('mart_keywords') }}),
        (select google_search + apple_search_ads from raw_spend)
)

select * from checks where abs(coalesce(mart, -1) - coalesce(source, -2)) > 0.01
