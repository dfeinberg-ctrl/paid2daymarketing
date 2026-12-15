-- One row per ad per tag group: the tagger's tag, unless a reviewer corrected it (corrections win;
-- the latest correction per ad and group counts).
with tags as (
    select cast(ad_id as {{ dbt.type_string() }}) as ad_id, channel, tag_group, tag,
        cast(confidence as {{ dbt.type_float() }}) as confidence, model, cast(tagged_at as timestamp) as tagged_at
    from {{ source('ai', 'creative_tags') }}
),

fixes as (
    select ad_id, tag_group, tag, corrected_by, corrected_at
    from (
        select cast(ad_id as {{ dbt.type_string() }}) as ad_id, tag_group, tag, corrected_by,
            cast(corrected_at as timestamp) as corrected_at,
            row_number() over (partition by ad_id, tag_group order by corrected_at desc) as n
        from {{ source('ai', 'tag_corrections') }}
    ) as c
    where n = 1
)

select
    t.ad_id,
    t.channel,
    t.tag_group,
    coalesce(f.tag, t.tag) as tag,
    x.label as tag_label,
    t.tag as ai_tag,
    case when f.tag is null then t.confidence else 1.0 end as confidence,
    f.tag is not null as is_corrected,
    f.corrected_by,
    t.model,
    t.tagged_at
from tags as t
left join fixes as f on t.ad_id = f.ad_id and t.tag_group = f.tag_group
left join {{ ref('creative_taxonomy') }} as x
    on t.tag_group = x.tag_group and coalesce(f.tag, t.tag) = x.tag
