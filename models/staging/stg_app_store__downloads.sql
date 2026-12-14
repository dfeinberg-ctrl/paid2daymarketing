select
    cast({{ adapter.quote('Date') }} as date) as date_day,
    {{ adapter.quote('Source Type') }} as source_type,
    {{ adapter.quote('Counts') }} as downloads
from {{ source('app_store', 'app_downloads_standard') }}
where {{ adapter.quote('Download Type') }} = 'First-time Download'
