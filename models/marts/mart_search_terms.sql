-- Search terms behind each keyword, one row per term per month. Funded is known for Google
-- Search only: Singular carries no search term for Apple Search Ads.
with google as (
    select cast({{ dbt.date_trunc('month', 's.date_day') }} as date) as month_start, 'google_search' as channel, k.keyword,
        s.search_term, sum(s.spend) as spend, sum(s.impressions) as impressions,
        sum(s.clicks) as clicks
    from {{ ref('stg_google_ads__search_terms') }} as s
    inner join {{ ref('stg_google_ads__keywords') }} as k on s.keyword_id = k.keyword_id
    group by 1, 2, 3, 4
),

events as (
    select cast({{ dbt.date_trunc('month', 'install_on') }} as date) as month_start, keyword, search_term, 1 as downloads,
        0 as signed_up, 0 as funded
    from {{ ref('int_attribution') }}
    where channel = 'google_search' and search_term is not null and install_on is not null
    union all
    select cast({{ dbt.date_trunc('month', 'signed_up_on') }} as date), keyword, search_term, 0, 1, 0
    from {{ ref('int_attribution') }}
    where channel = 'google_search' and search_term is not null and signed_up_on is not null
    union all
    select cast({{ dbt.date_trunc('month', 'first_advance_funded_on') }} as date), keyword, search_term, 0, 0, 1
    from {{ ref('int_attribution') }}
    where channel = 'google_search' and search_term is not null
        and first_advance_funded_on is not null
),

google_conv as (
    select month_start, keyword, search_term, sum(downloads) as downloads,
        sum(signed_up) as signed_up, sum(funded) as funded
    from events group by 1, 2, 3
),

asa as (
    select cast({{ dbt.date_trunc('month', 'date_day') }} as date) as month_start, 'apple_search_ads' as channel, keyword,
        search_term, sum(spend) as spend, sum(impressions) as impressions,
        sum(clicks) as clicks, sum(downloads) as downloads
    from {{ ref('stg_apple_search_ads__search_terms') }} group by 1, 2, 3, 4
)

select
    g.month_start, g.channel, g.keyword, g.search_term,
    {{ is_brand('g.search_term') }} as is_brand,
    g.spend, g.impressions, g.clicks, c.downloads, c.signed_up, c.funded,
    g.spend / nullif(c.funded, 0) as cost_per_funded
from google as g
left join google_conv as c
    on g.month_start = c.month_start and g.keyword = c.keyword
    and g.search_term = c.search_term
union all
select
    month_start, channel, keyword, search_term, {{ is_brand('search_term') }},
    spend, impressions, clicks, downloads,
    cast(null as {{ dbt.type_int() }}), cast(null as {{ dbt.type_int() }}),
    cast(null as {{ dbt.type_float() }})
from asa
