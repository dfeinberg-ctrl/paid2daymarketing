"use client";

import { useState } from "react";
import { BTN, GHOST } from "./data";

const PRIMARY = { ...BTN, border: "none", background: "var(--blue)", color: "#fff" } as const;

// Rule 5: the decision is recorded on this page only; nothing reaches an ad platform.
export function Changes({ changes }: { changes: string[] }) {
  const [done, setDone] = useState<Record<number, "Approved" | "Skipped">>({});
  return (
    <>
      {changes.map((c, i) => (
        <div
          key={i}
          style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, padding: "12px 0", borderTop: "1px solid #f1f5f9" }}
        >
          <span style={{ flex: "1 1 420px", fontSize: 14 }}>
            {i + 1}. {c}
          </span>
          {done[i] ? (
            <span role="status" className={done[i] === "Approved" ? "badge b-good" : "badge b-grey"}>
              {done[i]} (recorded on this page only: nothing changes)
            </span>
          ) : (
            <>
              <button type="button" style={PRIMARY} onClick={() => setDone({ ...done, [i]: "Approved" })}>
                Approve
              </button>
              <button type="button" style={GHOST} onClick={() => setDone({ ...done, [i]: "Skipped" })}>
                Skip
              </button>
            </>
          )}
        </div>
      ))}
    </>
  );
}
