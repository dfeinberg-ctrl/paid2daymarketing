-- Rule 2: a persona group under 30 funded borrowers shows no figure; a shown group has 30+.
select * from {{ ref('mart_personas') }}
where (is_hidden and coalesce(funded, organic_funded, cost_per_funded, fees_90d_per_funded,
        net_90d_per_funded, arrears_rate, hardship_rate, share_of_funded) is not null)
    or (not is_hidden and funded < {{ var('persona_min_show') }})
    or (can_recommend and is_hidden)
