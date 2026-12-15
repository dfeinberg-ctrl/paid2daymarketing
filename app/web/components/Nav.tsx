"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SECTIONS } from "@/lib/nav";

export function Nav() {
  const path = usePathname();
  return (
    <nav aria-label="Sections" className="side">
      <div className="brand">Paid2Day</div>
      <div className="brand-sub">Growth intelligence</div>
      {SECTIONS.map((s) => (
        <div key={s.title}>
          <div className="navh">{s.title}</div>
          {s.screens.map((sc) => (
            <Link
              key={sc.href}
              href={sc.href}
              className="nav"
              aria-current={path === sc.href ? "page" : undefined}
            >
              <span>{sc.label}</span>
              {!sc.live && <span className="nav-tag">Sample</span>}
            </Link>
          ))}
        </div>
      ))}
      <div className="side-foot">
        Fake data: November and August 2026
        <br />
        Built from the dbt marts on your machine
      </div>
    </nav>
  );
}
