import { AppShell } from "@/components/app/app-shell";
import { ReportsClient } from "@/components/reports/reports-client";

export default function ReportsPage() {
  return (
    <AppShell
      title="Reports"
      description="Outstanding aging, recovery, and reminder delivery"
    >
      <ReportsClient />
    </AppShell>
  );
}
