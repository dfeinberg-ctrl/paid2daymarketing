{#
  Learning rules for the creative engine (one place, used per ad and per tag):
  - 80% range on cost per funded from a Poisson count: spend / (f +- 1.28 sqrt f).
  - Shrunk cost per funded: as if var tag_prior_funded more borrowers came at the baseline's cost.
  - Verdict: no call under var creative_min_funded funded (or min_creatives creatives);
    Barred if its borrowers show worse arrears or hardship / 3+ advances than the baseline
    (rule 6); Scale if the whole range beats the baseline; Stop if the whole range is worse.
#}
{% macro cpf_low(spend, funded) %}
    {{ spend }} / nullif({{ funded }} + 1.28 * sqrt({{ funded }}), 0)
{% endmacro %}

{% macro cpf_high(spend, funded) %}
    {{ spend }} / greatest({{ funded }} - 1.28 * sqrt({{ funded }}), 1)
{% endmacro %}

{% macro cpf_shrunk(spend, funded, base_cpf) %}
    ({{ spend }} + {{ var('tag_prior_funded') }} * {{ base_cpf }})
        / nullif({{ funded }} + {{ var('tag_prior_funded') }}, 0)
{% endmacro %}

{% macro creative_verdict(spend, funded, base_cpf, arrears_rate, base_arrears_rate,
                          excluded_rate, base_excluded_rate, n_creatives=none) %}
    case
        when {{ funded }} < {{ var('creative_min_funded') }}
            {% if n_creatives %} or {{ n_creatives }} < 2 {% endif %} then 'Not enough data'
        when {{ arrears_rate }} > {{ base_arrears_rate }} + {{ var('guardrail_arrears_pts') }}
            or {{ excluded_rate }} > {{ base_excluded_rate }} + {{ var('guardrail_excluded_pts') }}
            then 'Barred'
        when {{ cpf_high(spend, funded) }} < {{ base_cpf }} then 'Scale'
        when {{ cpf_low(spend, funded) }} > {{ base_cpf }} then 'Stop'
        else 'Keep'
    end
{% endmacro %}
