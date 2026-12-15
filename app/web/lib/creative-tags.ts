// Plain values shared by the creative queries (server) and the Creative library (client).

/** Tags under this confidence go to human review (the tagger's 0–1 confidence). */
export const REVIEW_BELOW = 0.7;
export const GROUP_LABEL: Record<string, string> = {
  angle: "Angle", persona: "Persona", hook: "Hook", format: "Format", length: "Length", tone: "Tone",
};
