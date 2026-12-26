import { AppShell } from "@/components/app/app-shell";
import { CustomerDetailClient } from "@/components/customers/customer-detail-client";

type CustomerPageProps = {
  params: Promise<{ id: string }>;
};

export default async function CustomerPage({ params }: CustomerPageProps) {
  const { id } = await params;

  return (
    <AppShell title="Customer" description="Contacts, invoices, and send now">
      <div className="mx-auto w-full max-w-4xl">
        <CustomerDetailClient id={id} />
      </div>
    </AppShell>
  );
}
