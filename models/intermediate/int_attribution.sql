-- One row per device: where it came from and how far it got.
{% set stages = ['install', 'sign_up_started', 'account_created', 'signed_up',
                 'bank_connected', 'approved', 'kyc_passed', 'first_advance_funded'] %}
select
    device_id,
    max(borrower_id) as borrower_id,
    max(channel) as channel,
    max(platform) as platform,
    max(campaign_name) as campaign_name,
    max(ad_id) as ad_id,
    max(ad_name) as ad_name,
    max(keyword) as keyword,
    max(search_term) as search_term,
    max(case when is_modelled then 1 else 0 end) = 1 as is_modelled,
    {% for s in stages %}
    min(case when event_name = '{{ s }}' then date_day end) as {{ s }}_on{% if not loop.last %},{% endif %}
    {% endfor %}
from {{ ref('stg_singular__events') }}
group by device_id
