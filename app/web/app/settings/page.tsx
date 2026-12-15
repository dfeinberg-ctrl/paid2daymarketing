import { PageHeader, SampleNote } from "@/components/ui";
import { Settings } from "./Settings";

export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        subtitle="The levers every screen uses – targets, verdict rules, fee model, connections, privacy, people and AI"
      >
        {/* Nothing is stored until step 19; the app's real values live in lib/config.ts. */}
        <button
          className="pill"
          type="button"
          disabled
          title="Demo: settings aren't saved"
          style={{ minHeight: 44, background: "var(--blue)", color: "#fff", borderColor: "var(--blue)" }}
        >
          Save changes
        </button>
      </PageHeader>
      <SampleNote href="/settings" />
      <div role="note" className="note note-blue">
        Demo: changes on this page aren&apos;t saved. API keys and tokens are never shown or typed here; they
        live in Google Secret Manager.
      </div>
      <Settings />
    </>
  );
}
