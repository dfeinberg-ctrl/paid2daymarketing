"use client";

import { useState } from "react";
import s from "./settings.module.css";
import { PLATFORMS, ROLE_CLASS, TABS, USERS, type Tab } from "./data";

function Field({ id, label, value, hint }: { id: string; label: string; value: string; hint?: string }) {
  return (
    <div>
      <label className={s.lb} htmlFor={id}>{label}</label>
      <input className={s.in} id={id} type="text" defaultValue={value} />
      {hint ? <div className={s.mu}>{hint}</div> : null}
    </div>
  );
}

function Switch({ label, on, onFlip, onText }: { label: string; on: boolean; onFlip: () => void; onText: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} className={s.sw} onClick={onFlip}>
      <span className={s.trk} style={{ background: on ? "var(--blue)" : "var(--ink-3)" }}>
        <span className={s.knb} style={on ? { marginLeft: 20 } : undefined} />
      </span>
      <span style={{ color: on ? "var(--blue-ink)" : "var(--ink-2)", fontWeight: 600 }}>{on ? onText : "Off"}</span>
    </button>
  );
}

function Check({ label }: { label: string }) {
  return (
    <label className={s.chk}>
      <input type="checkbox" defaultChecked /> {label}
    </label>
  );
}

// Everything here is page state only: nothing is saved, and no connection is opened or closed.
// Credentials are never shown or typed here (CLAUDE.md rule 7); the app only reports where they live.
export function Settings() {
  const [tab, setTab] = useState<Tab>("targets");
  const [on, setOn] = useState<Record<string, boolean>>(Object.fromEntries(PLATFORMS.map((p) => [p.id, true])));
  const [autoTag, setAutoTag] = useState(true);
  const connected = PLATFORMS.filter((p) => on[p.id]).length;

  return (
    <>
      <div role="group" aria-label="Settings sections" style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        {TABS.map(([id, label]) => (
          <button
            key={id}
            className="pill"
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            style={tab === id ? { minHeight: 44, background: "var(--ink)", color: "#fff", borderColor: "var(--ink)" } : { minHeight: 44 }}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "targets" && (
        <>
          <section aria-labelledby="tg-h" className="card">
            <h2 id="tg-h" style={{ marginBottom: 4 }}>Targets</h2>
            <p className={s.mu} style={{ margin: "0 0 16px" }}>Every verdict and payback figure is measured against these.</p>
            <div className={s.grid}>
              <Field id="cac" label="All-in CAC target" value="A$65.00" />
              <Field id="fix" label="Fixed cost per borrower" value="A$5.33" hint="KYC, bank-data and payment costs" />
              <div>
                <span className={s.lb}>Media CAC allowance</span>
                <div className={s.calc}>A$59.67</div>
                <div className={s.mu}>Computed: A$65.00 − A$5.33</div>
              </div>
              <Field id="pb" label="Payback target" value="6 months" hint="Current: 4.8 months" />
              <Field id="arr" label="Arrears limit" value="3.0%" hint="Current: 1.9%" />
            </div>
          </section>
          <section aria-labelledby="fee-h" className="card">
            <h2 id="fee-h" style={{ marginBottom: 4 }}>Fee model</h2>
            <p className={s.mu} style={{ margin: "0 0 16px" }}>
              Used for payback and for the value sent back to ad platforms with each funded event.
            </p>
            <div className={s.grid}>
              <Field id="fpa" label="Fee per advance" value="A$20.00" hint="Per A$400 advance" />
              <Field id="apy" label="Advances per year" value="7" hint="≈ A$140 fees per borrower a year" />
              <Field id="f90" label="90-day fees per borrower" value="A$50.00" hint="Sent as the 'funded' event value" />
            </div>
          </section>
        </>
      )}

      {tab === "rules" && (
        <section aria-labelledby="ru-h" className="card">
          <h2 id="ru-h" style={{ marginBottom: 4 }}>Verdict rules</h2>
          <p className={s.mu} style={{ margin: "0 0 16px" }}>How ads, keywords and channels earn Scale, Keep or Stop.</p>
          <div className={s.grid}>
            <Field id="minf" label="Minimum funded before a verdict" value="30" hint={'Below this: "Not enough data"'} />
            <Field id="thr" label="Decision threshold (funded)" value="50" hint="Verdicts lock in from here" />
            <Field id="sc" label="'Scale' if cost per funded is" value="≤ 100% of allowance" hint="≤ A$59.67" />
            <Field id="st" label="'Stop' if cost per funded is" value="> 125% of allowance" hint="> A$74.59; in between = Keep" />
          </div>
        </section>
      )}

      {tab === "platforms" && (
        <section aria-labelledby="pl-h" className="card">
          <h2 id="pl-h" style={{ marginBottom: 4 }}>Platforms connected</h2>
          <p className={s.mu} style={{ margin: "0 0 8px" }}>
            {connected} of 7 connected. Turning a platform off stops its data sync and funded send-back.
            Credentials are kept in Google Secret Manager and never shown or entered here.
          </p>
          <ul style={{ listStyle: "none", margin: 0, padding: 0 }}>
            {PLATFORMS.map((p) => (
              <li key={p.id} className={s.row}>
                <div style={{ flex: "1 1 240px" }}>
                  <div style={{ fontWeight: 600 }}>{p.name}</div>
                  <div className={s.mu}>{p.note}</div>
                  <div className={s.mu}>
                    {on[p.id] ? "Connected · stored in Google Secret Manager" : "Off · credentials stay in Google Secret Manager"}
                  </div>
                </div>
                <Switch label={p.name} on={on[p.id]} onText="Connected" onFlip={() => setOn({ ...on, [p.id]: !on[p.id] })} />
              </li>
            ))}
          </ul>
          <p className="foot">Demo: these switches don&apos;t change any real connection.</p>
        </section>
      )}

      {tab === "privacy" && (
        <section aria-labelledby="pv-h" className="card">
          <h2 id="pv-h" style={{ marginBottom: 4 }}>Persona privacy</h2>
          <p className={s.mu} style={{ margin: "0 0 16px" }}>
            Persona figures are aggregates only. Individual borrowers show as a masked ID, age band and
            suburb-level region.
          </p>
          <div className={s.grid}>
            <Field id="cell" label="Minimum cell size (funded)" value="30" hint={'Smaller cells show "< 30 – hidden"'} />
            <div>
              <label className={s.lb} htmlFor="reg">Data region</label>
              <select className={s.in} id="reg">
                <option>Australia (Sydney)</option>
              </select>
              <div className={s.mu}>All borrower data stays onshore</div>
            </div>
          </div>
          <fieldset className={s.fs}>
            <legend className={s.lb}>Fields excluded from analysis</legend>
            <Check label="Bank-derived income (until borrower consents)" />
            <Check label="Credit bureau data" />
            <Check label="ID documents" />
          </fieldset>
        </section>
      )}

      {tab === "users" && (
        <section aria-labelledby="us-h" className="card">
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: 12, marginBottom: 14 }}>
            <div>
              <h2 id="us-h" style={{ marginBottom: 4 }}>Users and roles</h2>
              <p className={s.mu} style={{ margin: 0 }}>Approvers sign off budget changes and AI-drafted copy.</p>
            </div>
            {/* Invites arrive with Google sign-in (step 11). */}
            <button className="pill" type="button" disabled style={{ minHeight: 44, background: "var(--blue)", color: "#fff", borderColor: "var(--blue)" }}>
              Invite
            </button>
          </div>
          <div className="tablewrap">
            <table className="t">
              <thead>
                <tr>
                  <th scope="col" className="l">User</th>
                  <th scope="col" className="l">Role</th>
                  <th scope="col" className="l">Access</th>
                  <th scope="col">Last active</th>
                </tr>
              </thead>
              <tbody>
                {USERS.map((u) => (
                  <tr key={u.user}>
                    <th scope="row">{u.user}</th>
                    <td className="l"><span className={`badge ${ROLE_CLASS[u.role]}`}>{u.role}</span></td>
                    <td className="l">{u.access}</td>
                    <td>{u.last}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {tab === "ai" && (
        <section aria-labelledby="ai-h" className="card">
          <h2 id="ai-h" style={{ marginBottom: 4 }}>AI settings</h2>
          <p className={s.mu} style={{ margin: "0 0 16px" }}>
            The AI tags creative and writes the weekly report. It never changes budgets or publishes copy on its own.
          </p>
          <div className={s.grid}>
            <div>
              <label className={s.lb} htmlFor="rday">Weekly report</label>
              <select className={s.in} id="rday">
                <option>Monday, 7:00am</option>
              </select>
              <div className={s.mu}>Appears in Monday AI insights</div>
            </div>
            <div>
              <span className={s.lb}>Auto-tagging of new creative</span>
              <Switch label="Auto-tagging of new creative" on={autoTag} onText="On" onFlip={() => setAutoTag(!autoTag)} />
              <div className={s.mu}>Tags checked weekly by the growth marketer</div>
            </div>
          </div>
          <fieldset className={s.fs}>
            <legend className={s.lb}>Human approval required for</legend>
            {/* Rule 5 is non-negotiable, so these can't be switched off. */}
            <label className={s.chk}><input type="checkbox" checked disabled /> All budget changes</label>
            <label className={s.chk}><input type="checkbox" checked disabled /> All AI-drafted ad copy</label>
          </fieldset>
        </section>
      )}
    </>
  );
}
