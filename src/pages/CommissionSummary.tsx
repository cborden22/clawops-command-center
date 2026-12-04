import { CommissionSummaryGenerator } from "@/components/CommissionSummaryGenerator";
import { PageHeader } from "@/components/shared/PageHeader";

export default function CommissionSummary() {
  return (
    <div className="space-y-6">
      <PageHeader title="Commission summary" />
      <div className="rounded-xl border border-border bg-card">
        <CommissionSummaryGenerator />
      </div>
    </div>
  );
}
