-- Marts add back up to the raw sources: nothing dropped or double counted on the way.
with checks as (
    select 'paid spend' as check_name,
        (select sum(spend) from {{ ref('mart_money_view') }} where is_paid) as mart,
        (select sum(spend) from {{ ref('stg_google_ads__keyword_stats') }})
        + (select sum(s.spend) from {{ ref('stg_google_ads__ad_stats') }} as s
           inner join {{ ref('stg_google_ads__ads') }} as a on s.ad_id = a.ad_id
           where a.ad_type = 'APP_AD')
        + (select sum(spend) from {{ ref('stg_meta__ad_stats') }})
        + (select sum(spend) from {{ ref('stg_tiktok__ad_stats') }})
        + (select sum(spend) from {{ ref('stg_snapchat__ad_stats') }})
        + (select sum(spend) from {{ ref('stg_apple_search_ads__keyword_stats') }})
        + (select sum(spend) from {{ ref('stg_affiliates__monthly') }}) as source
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
        (select sum(spend) from {{ ref('int_ad_performance_daily') }} where ad_id is not null)
    union all
    select 'keyword spend',
        (select sum(spend) from {{ ref('mart_keywords') }}),
        (select sum(spend) from {{ ref('int_ad_performance_daily') }} where keyword is not null)
)

select * from checks where abs(coalesce(mart, -1) - coalesce(source, -2)) > 0.01
