// Fixed references the business chose. Same values as the vars in dbt_project.yml;
// tests/config.test.ts fails if the two drift apart.
export const MEDIA_ALLOWANCE = 59.67; // media_cac_allowance: A$65 all-in less A$5.33 fixed
export const ALL_IN_TARGET = 65;
export const MONTHLY_FEES_PER_FUNDED = 11.67; // monthly_fees_per_funded
export const PERSONA_MIN_SHOW = 30; // rule 2: hide groups under 30 funded borrowers
export const PERSONA_MIN_RECOMMEND = 50; // rule 2: no recommendation under 50
