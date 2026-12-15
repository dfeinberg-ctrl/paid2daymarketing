-- Persona fields only. No name, DOB, address, contact, employer name or income (rule 4).
-- Credit-bureau and bank (CDR) data are never selected here (rule 3).
select
    cast(borrower_id as {{ dbt.type_string() }}) as borrower_id,
    cast(funded_at as timestamp) as funded_at,
    -- shortcut: funded_at assumed Sydney local time; confirm the ledger's time zone in step 6.
    cast(cast(funded_at as timestamp) as date) as funded_on,
    age_band,
    cast(sa4_code as {{ dbt.type_string() }}) as sa4_code,
    sa4_name,
    anzsco_group,
    employer_industry_anzsic as employer_industry,
    pay_cycle,
    cast(hardship_flag as {{ dbt.type_boolean() }}) as is_hardship
from {{ source('loan_ledger', 'borrowers') }}
