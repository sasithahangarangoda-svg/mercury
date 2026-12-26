import { AppShell } from "@/components/app/app-shell";
import { CustomersClient } from "@/components/customers/customers-client";

export default function CustomersPage() {
  return (
    <AppShell
      title="Customers"
      description="Search by name or short code (CUS-…)"
    >
      <CustomersClient />
    </AppShell>
  );
}
