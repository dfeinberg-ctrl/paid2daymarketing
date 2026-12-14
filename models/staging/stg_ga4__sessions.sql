-- shortcut: fixture is one flat row per session; the real GA4 export is nested events (step 5).
{% set d = "cast(event_date as " ~ dbt.type_string() ~ ")" %}
select
    cast(concat(substr({{ d }}, 1, 4), '-', substr({{ d }}, 5, 2), '-', substr({{ d }}, 7, 2)) as date)
        as date_day,
    session_source,
    session_medium,
    landing_page,
    cast(store_badge_click as {{ dbt.type_boolean() }}) as store_badge_click
from {{ source('ga4', 'sessions') }}
