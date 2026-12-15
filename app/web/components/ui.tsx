import Link from "next/link";
import type { Month } from "@/lib/period";
import type { Status } from "@/lib/status";
import { screen } from "@/lib/nav";

/** Title, subtitle and the month picker (?month=YYYY-MM) every live screen shares. */
export function PageHeader({
  title,
  subtitle,
  href,
  month,
  months,
  children,
}: {
  title: string;
  subtitle: string;
  href?: string;
  month?: Month;
  months?: Month[];
  children?: React.ReactNode;
}) {
  return (
    <div className="head">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      <div className="pills">
        {href &&
          months?.map((m) => (
            <Link
              key={m.key}
              className="pill"
              href={`${href}?month=${m.key}`}
              aria-current={m.key === month?.key ? "true" : undefined}
            >
              {m.label}
            </Link>
          ))}
        {children}
      </div>
    </div>
  );
}

export function FakeDataNote({ children }: { children?: React.ReactNode }) {
  return (
    <div role="note" className="note">
      Fake data from the repo&apos;s fixtures, built by dbt. No real borrowers or spend.
      {children ? <> {children}</> : null}
    </div>
  );
}

/** Banner for screens that still show the mockup's sample numbers. */
export function SampleNote({ href }: { href: string }) {
  const s = screen(href);
  return (
    <div role="note" className="note">
      <strong>Sample screen.</strong> These figures are the mockup&apos;s sample numbers (
      {s.mockup}), not computed from data. This screen becomes real in step {s.step} of
      PROMPTS.md.
    </div>
  );
}

export function Kpi({
  label,
  value,
  sub,
  hero,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  hero?: boolean;
}) {
  return (
    <div className={hero ? "kpi kpi-hero" : "kpi"}>
      <div className="kpi-label">{label}</div>
      <div className="kpi-value">{value}</div>
      {sub ? <div className="kpi-sub">{sub}</div> : null}
    </div>
  );
}

const STATUS_CLASS: Record<Status, string> = {
  Within: "b-within",
  "Up to 25% over": "b-near",
  Over: "b-over",
};

export function StatusBadge({ status }: { status: Status | null }) {
  if (!status) return <span className="badge b-grey">–</span>;
  return <span className={`badge ${STATUS_CLASS[status]}`}>{status}</span>;
}

/** Horizontal bars with an optional dashed reference line (e.g. the media allowance). */
export function BarChart({
  rows,
  format,
  reference,
  label,
}: {
  rows: { label: string; value: number; color?: string; title?: string }[];
  format: (v: number) => string;
  reference?: { value: number; label: string };
  label: string;
}) {
  const max = Math.max(...rows.map((r) => r.value), reference?.value ?? 0, 1) * 1.05;
  const at = (v: number) => `${(100 * v) / max}%`;
  return (
    <div className="bars" role="img" aria-label={label}>
      {rows.map((r) => (
        <div className="bar-row" key={r.label} title={r.title}>
          <span className="bar-label">{r.label}</span>
          <div className="bar-track">
            <div className="bar" style={{ width: at(r.value), background: r.color }} />
            {reference ? (
              <div className="bar-ref" style={{ left: at(reference.value), top: 0 }} aria-hidden />
            ) : null}
          </div>
          <span className="bar-val">{format(r.value)}</span>
        </div>
      ))}
      {reference ? (
        <div className="bar-row" aria-hidden style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
          <span className="bar-label" />
          <div className="bar-track">
            <span className="bar-ref-label" style={{ left: at(reference.value) }}>
              {reference.label}
            </span>
          </div>
          <span className="bar-val" />
        </div>
      ) : null}
    </div>
  );
}
