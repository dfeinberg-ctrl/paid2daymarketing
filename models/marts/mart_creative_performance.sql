-- One row per ad over the trailing window, scored against its channel (macros/creative_verdict.sql).
with w as (select * from {{ ref('int_creative_window') }}),

base as (
    select channel,
        sum(spend) / nullif(sum(funded), 0) as base_cpf,
        sum(in_arrears) * 1.0 / nullif(sum(borrowers), 0) as base_arrears_rate,
        sum(excluded) * 1.0 / nullif(sum(borrowers), 0) as base_excluded_rate
    from w group by 1
),

scored as (
    select
        w.*,
        w.clicks * 1.0 / nullif(w.impressions, 0) as ctr,
        w.downloads * 1.0 / nullif(w.clicks, 0) as click_to_download,
        w.funded * 1.0 / nullif(w.downloads, 0) as download_to_funded,
        w.spend / nullif(w.funded, 0) as cost_per_funded,
        {{ cpf_low('w.spend', 'w.funded') }} as cpf_low,
        {{ cpf_high('w.spend', 'w.funded') }} as cpf_high,
        w.net_value / nullif(w.borrowers, 0) as net_value_per_funded,
        w.repeat_borrowers * 1.0 / nullif(w.borrowers, 0) as repeat_rate,
        w.in_arrears * 1.0 / nullif(w.borrowers, 0) as arrears_rate,
        w.excluded * 1.0 / nullif(w.borrowers, 0) as excluded_rate,
        b.base_cpf, b.base_arrears_rate, b.base_excluded_rate
    from w inner join base as b on w.channel = b.channel
)

select
    s.*,
    {{ creative_verdict('spend', 'funded', 'base_cpf', 'coalesce(arrears_rate, 0)',
        'coalesce(base_arrears_rate, 0)', 'coalesce(excluded_rate, 0)',
        'coalesce(base_excluded_rate, 0)') }} as verdict,
    f.is_fatigued,
    f.ctr_change
from scored as s
left join {{ ref('mart_creative_fatigue') }} as f on s.ad_id = f.ad_id
