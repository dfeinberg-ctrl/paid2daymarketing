import { PageHeader, SampleNote } from "@/components/ui";
import { Queue } from "./Queue";

export default function CompliancePage() {
  return (
    <>
      <PageHeader
        title="Compliance queue"
        subtitle="Every new creative, UGC video, search headline and AI-drafted brief is signed off here before it runs"
      />
      <SampleNote href="/compliance" />
      <Queue />
    </>
  );
}
