"use client";

import { useState } from "react";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import {
  DataTable,
  type DataTableColumn,
} from "@/components/shared/data-table";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { formatRs } from "@/lib/money";
import type { InvoiceListItem } from "@/types/dashboard";

export type InvoiceTableProps = {
  invoices: InvoiceListItem[];
  onChanged: () => Promise<void>;
  embedded?: boolean;
};

export function InvoiceTable({
  invoices,
  onChanged,
  embedded = false,
}: InvoiceTableProps) {
  const [settleId, setSettleId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function toggleInclude(id: string, includeInReminder: boolean) {
    await fetch(`/api/invoices/${id}/include`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ includeInReminder }),
    });
    await onChanged();
  }

  async function settle() {
    if (!settleId) return;
    setBusy(true);
    try {
      await fetch(`/api/invoices/${settleId}/settle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      setSettleId(null);
      await onChanged();
    } finally {
      setBusy(false);
    }
  }

  const columns: DataTableColumn<InvoiceListItem>[] = [
    {
      id: "include",
      header: "Include",
      cell: (invoice) => (
        <div
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => e.stopPropagation()}
        >
          <Checkbox
            checked={invoice.includeInReminder}
            disabled={invoice.status !== "OPEN"}
            onCheckedChange={(checked) =>
              void toggleInclude(invoice.id, Boolean(checked))
            }
          />
        </div>
      ),
    },
    {
      id: "number",
      header: "Invoice",
      cell: (invoice) => (
        <span className="font-medium">{invoice.invoiceNumber}</span>
      ),
    },
    {
      id: "customer",
      header: "Customer",
      cell: (invoice) => (
        <div>
          <p>{invoice.customer.name}</p>
          {invoice.customer.code ? (
            <p className="text-[11px] font-mono text-[var(--brand-text-soft)]">
              {invoice.customer.code}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      id: "amount",
      header: "Amount",
      cell: (invoice) => formatRs(invoice.amount),
      className: "tabular-nums font-medium",
    },
    {
      id: "status",
      header: "Status",
      cell: (invoice) => (
        <StatusBadge
          label={invoice.status}
          tone={invoice.status === "OPEN" ? "open" : "settled"}
        />
      ),
    },
    {
      id: "actions",
      header: "",
      className: "text-right",
      cell: (invoice) =>
        invoice.status === "OPEN" ? (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation();
              setSettleId(invoice.id);
            }}
          >
            Mark settled
          </Button>
        ) : null,
    },
  ];

  return (
    <>
      <DataTable
        columns={columns}
        data={invoices}
        getRowId={(i) => i.id}
        emptyTitle="No invoices"
        emptyDescription="Upload a sheet to import."
        embedded={embedded}
      />

      <ConfirmDialog
        open={settleId !== null}
        onOpenChange={(open) => {
          if (!open) setSettleId(null);
        }}
        title="Mark invoice settled?"
        description="This stops WhatsApp reminders for this invoice."
        confirmLabel="Mark settled"
        loading={busy}
        onConfirm={settle}
      />
    </>
  );
}