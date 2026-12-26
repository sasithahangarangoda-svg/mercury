"use client";

import { useState } from "react";

import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { CustomerInspector } from "@/components/customers/customer-inspector";
import type { CustomerListItem } from "@/types/dashboard";

export type CustomerTableProps = {
  customers: CustomerListItem[];
  embedded?: boolean;
};

function ContactCell({ customer }: { customer: CustomerListItem }) {
  const phones = customer.contacts
    .map((c) => c.phoneNumber)
    .filter(Boolean);
  if (phones.length === 0) {
    return (
      <span className="text-[var(--brand-text-soft)]">No numbers</span>
    );
  }
  const [primary, ...rest] = phones;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <span className="macos-chip tabular-nums">{primary}</span>
      {rest.length > 0 ? (
        <span className="text-[11px] font-medium text-[var(--brand-text-soft)]">
          +{rest.length} more
        </span>
      ) : null}
    </div>
  );
}

export function CustomerTable({ customers, embedded = false }: CustomerTableProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const columns: DataTableColumn<CustomerListItem>[] = [
    {
      id: "code",
      header: "Code",
      cell: (customer) => (
        <span className="font-mono text-[12px] text-[var(--brand-text-soft)]">
          {customer.code}
        </span>
      ),
    },
    {
      id: "name",
      header: "Customer",
      cell: (customer) => (
        <span className="font-medium tracking-[-0.02em]">{customer.name}</span>
      ),
    },
    {
      id: "contacts",
      header: "WhatsApp",
      cell: (customer) => <ContactCell customer={customer} />,
    },
    {
      id: "open",
      header: "Open invoices",
      cell: (customer) => (
        <span className="tabular-nums">
          {customer._count?.invoices ?? "—"}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (customer) => (
        <StatusBadge
          label={customer.isActive ? "Active" : "Inactive"}
          tone={customer.isActive ? "open" : "muted"}
        />
      ),
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        data={customers}
        getRowId={(c) => c.id}
        selectedRowId={selectedId}
        onRowClick={(customer) => setSelectedId(customer.id)}
        emptyTitle="No customers yet"
        emptyDescription="Create one or import from an Excel upload."
        embedded={embedded}
      />

      <CustomerInspector
        customerId={selectedId}
        open={selectedId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedId(null);
        }}
      />
    </>
  );
}
