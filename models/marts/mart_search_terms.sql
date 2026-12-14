-- Search terms behind each keyword. Funded is known for Google Search only:
-- Singular carries no search term for Apple Search Ads.
with google as (
    select 'google_search' as channel, k.keyword, s.search_term,
        sum(s.spend) as spend, sum(s.impressions) as impressions, sum(s.clicks) as clicks
    from {{ ref('stg_google_ads__search_terms') }} as s
    inner join {{ ref('stg_google_ads__keywords') }} as k on s.keyword_id = k.keyword_id
    group by 1, 2, 3
),

google_conv as (
    select keyword, search_term, count(install_on) as downloads,
        count(signed_up_on) as signed_up, count(first_advance_funded_on) as funded
    from {{ ref('int_attribution') }}
    where channel = 'google_search' and search_term is not null group by 1, 2
),

asa as (
    select 'apple_search_ads' as channel, keyword, search_term, sum(spend) as spend,
        sum(impressions) as impressions, sum(clicks) as clicks, sum(downloads) as downloads
    from {{ ref('stg_apple_search_ads__search_terms') }} group by 1, 2, 3
)

select
    g.channel, g.keyword, g.search_term, {{ is_brand('g.search_term') }} as is_brand,
    g.spend, g.impressions, g.clicks, c.downloads, c.signed_up, c.funded,
    g.spend / nullif(c.funded, 0) as cost_per_funded
from google as g
left join google_conv as c on g.keyword = c.keyword and g.search_term = c.search_term
union all
select
    channel, keyword, search_term, {{ is_brand('search_term') }},
    spend, impressions, clicks, downloads,
    cast(null as {{ dbt.type_int() }}), cast(null as {{ dbt.type_int() }}),
    cast(null as {{ dbt.type_float() }})
from asa
