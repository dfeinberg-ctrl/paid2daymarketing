// Shared by the page and its client component (a "use client" module can't export plain values to the server).
export const BTN = { minHeight: 44, padding: "0 16px", borderRadius: 8, font: "600 14px Inter, sans-serif", cursor: "pointer" } as const;
export const GHOST = { ...BTN, border: "1px solid var(--line-2)", background: "#fff", color: "var(--ink)" } as const;
