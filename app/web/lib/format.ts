const n0 = new Intl.NumberFormat("en-AU", { maximumFractionDigits: 0 });
const n1 = new Intl.NumberFormat("en-AU", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const n2 = new Intl.NumberFormat("en-AU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type N = number | null | undefined;
const ok = (v: N): v is number => v !== null && v !== undefined && Number.isFinite(v);

export const int = (v: N, empty = "–") => (ok(v) ? n0.format(v) : empty);
export const dec1 = (v: N, empty = "–") => (ok(v) ? n1.format(v) : empty);
export const aud0 = (v: N, empty = "–") => (ok(v) ? `A$${n0.format(v)}` : empty);
export const aud2 = (v: N, empty = "–") => (ok(v) ? `A$${n2.format(v)}` : empty);
export const pct = (v: N, digits = 1, empty = "–") =>
  ok(v) ? `${(v * 100).toFixed(digits)}%` : empty;
export const ratio = (a: N, b: N): number | null => (ok(a) && ok(b) && b !== 0 ? a / b : null);
