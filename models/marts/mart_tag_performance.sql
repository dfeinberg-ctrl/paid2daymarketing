-- What resonates: one row per tag per channel (and channel 'all'), over the trailing window.
-- Each creative's numbers count once per tag it carries; shrunk to the channel and given a range
-- so a tag on one lucky ad doesn't top the list (macros/creative_verdict.sql).
with w as (select * from {{ ref('int_creative_window') }}),

tagged as (
    select t.tag_group, t.tag, w.*
    from w inner join {{ ref('mart_creative_tags') }} as t on w.ad_id = t.ad_id
),

by_channel as (
    select tag_group, tag, channel, count(*) as n_creatives, sum(spend) as spend,
        sum(impressions) as impressions, sum(clicks) as clicks, sum(downloads) as downloads,
        sum(funded) as funded, sum(borrowers) as borrowers, sum(net_value) as net_value,
        sum(repeat_borrowers) as repeat_borrowers, sum(in_arrears) as in_arrears,
        sum(excluded) as excluded
    from tagged group by 1, 2, 3
    union all
    select tag_group, tag, 'all', count(*), sum(spend), sum(impressions), sum(clicks),
        sum(downloads), sum(funded), sum(borrowers), sum(net_value), sum(repeat_borrowers),
        sum(in_arrears), sum(excluded)
    from tagged group by 1, 2
),

base as (
    select channel, sum(spend) / nullif(sum(funded), 0) as base_cpf,
        sum(in_arrears) * 1.0 / nullif(sum(borrowers), 0) as base_arrears_rate,
        sum(excluded) * 1.0 / nullif(sum(borrowers), 0) as base_excluded_rate
    from w group by 1
    union all
    select 'all', sum(spend) / nullif(sum(funded), 0),
        sum(in_arrears) * 1.0 / nullif(sum(borrowers), 0),
        sum(excluded) * 1.0 / nullif(sum(borrowers), 0)
    from w
),

scored as (
    select
        c.*,
        c.clicks * 1.0 / nullif(c.impressions, 0) as ctr,
        c.downloads * 1.0 / nullif(c.clicks, 0) as click_to_download,
        c.funded * 1.0 / nullif(c.downloads, 0) as download_to_funded,
        c.spend / nullif(c.funded, 0) as cost_per_funded,
        {{ cpf_shrunk('c.spend', 'c.funded', 'b.base_cpf') }} as cpf_shrunk,
        {{ cpf_low('c.spend', 'c.funded') }} as cpf_low,
        {{ cpf_high('c.spend', 'c.funded') }} as cpf_high,
        c.net_value / nullif(c.borrowers, 0) as net_value_per_funded,
        c.repeat_borrowers * 1.0 / nullif(c.borrowers, 0) as repeat_rate,
        c.in_arrears * 1.0 / nullif(c.borrowers, 0) as arrears_rate,
        c.excluded * 1.0 / nullif(c.borrowers, 0) as excluded_rate,
        b.base_cpf, b.base_arrears_rate, b.base_excluded_rate
    from by_channel as c inner join base as b on c.channel = b.channel
)

select
    s.*,
    x.label as tag_label,
    {{ creative_verdict('spend', 'funded', 'base_cpf', 'coalesce(arrears_rate, 0)',
        'coalesce(base_arrears_rate, 0)', 'coalesce(excluded_rate, 0)',
        'coalesce(base_excluded_rate, 0)', 'n_creatives') }} as verdict
from scored as s
left join {{ ref('creative_taxonomy') }} as x on s.tag_group = x.tag_group and s.tag = x.tag
