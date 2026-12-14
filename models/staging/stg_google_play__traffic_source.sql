select
    cast({{ adapter.quote('Date') }} as date) as date_day,
    {{ adapter.quote('Traffic source') }} as traffic_source,
    {{ adapter.quote('Store listing acquisitions') }} as installs,
    {{ adapter.quote('Store listing visitors') }} as visitors
from {{ source('google_play', 'traffic_source') }}
