"""The one place the AI layer calls Claude. Only ad text and aggregate tag figures are sent,
never borrower data (rules 1-4). Credentials: `ant auth login`, or ANTHROPIC_API_KEY in .env
and `uv run --env-file .env ...`.
"""

import json

MODEL = "claude-opus-5-5"


def ask_json(prompt: str, schema: dict, effort: str = "medium", max_tokens: int = 8000) -> dict:
    """One structured-output request; returns the parsed JSON or raises RuntimeError."""
    import anthropic  # imported here so the offline modes and tests need no client

    client = anthropic.Anthropic()
    try:
        resp = client.beta.messages.create(
            model=MODEL,
            max_tokens=max_tokens,
            # Server-side fallback: a refused request is retried on a fallback model.
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
            output_config={"effort": effort, "format": {"type": "json_schema", "schema": schema}},
            messages=[{"role": "user", "content": prompt}],
        )
    except anthropic.RateLimitError as e:
        raise RuntimeError("Claude rate limit; try again later") from e
    except anthropic.APIStatusError as e:
        raise RuntimeError(f"Claude API error {e.status_code}") from e
    except anthropic.APIConnectionError as e:
        raise RuntimeError("could not reach the Claude API") from e
    if resp.stop_reason == "refusal":
        raise RuntimeError("Claude declined the request")
    if resp.stop_reason == "max_tokens":
        raise RuntimeError("Claude's answer was cut off (max_tokens)")
    text = next(b.text for b in resp.content if b.type == "text")
    return json.loads(text)
