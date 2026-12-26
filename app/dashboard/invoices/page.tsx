import { AppShell } from "@/components/app/app-shell";
import { InvoicesClient } from "@/components/invoices/invoices-client";

export default function InvoicesPage() {
  return (
    <AppShell
      title="Invoices"
      description="Open invoices — include or exclude from WhatsApp"
    >
      <InvoicesClient />
    </AppShell>
  );
}
