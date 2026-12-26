"use client";

import { useMemo, useState } from "react";

import {
  CustomerPicker,
  type CustomerPickItem,
} from "@/components/customers/customer-picker";
import { InlineAlert } from "@/components/shared/inline-alert";
import { Button } from "@/components/ui/button";
import { CreateCustomerDialog } from "@/components/uploads/create-customer-dialog";
import { invalidateCache } from "@/lib/client-cache";
import type { UploadRowDto } from "@/types/dashboard";
import { cn } from "cn";

export type UnmatchedCustomerWizardProps = {
  batchId: string;
  rows: UploadRowDto[];
  onResolved: () => Promise<void>;
};

export function UnmatchedCustomerWizard({
  batchId,
  rows,
  onResolved,
}: UnmatchedCustomerWizardProps) {
  const unmatchedNames = useMemo(
    () =>
      Array.from(
        new Set(
          rows
            .filter((row) => row.isValid && !row.isMatched)
            .map((row) => row.rawCustomerText)
        )
      ),
    [rows]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [linkCustomer, setLinkCustomer] = useState<CustomerPickItem | null>(
    null
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  const currentName = unmatchedNames[currentIndex] ?? unmatchedNames[0];

  async function resolve(body: Record<string, unknown>) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/uploads/${batchId}/resolve`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await response.json()) as { error?: unknown };
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string" ? data.error : "Resolve failed"
        );
      }
      invalidateCache("customers:");
      await onResolved();
      setLinkCustomer(null);
      setCurrentIndex(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Resolve failed");
    } finally {
      setBusy(false);
    }
  }

  if (!currentName) {
    return (
      <InlineAlert
        title="All unmatched customers resolved"
        description="Commit this batch to upsert invoices."
      />
    );
  }

  return (
    <div className="macos-panel overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-[var(--brand-line)] bg-white/40 px-4 py-3">
        <div>
          <p className="text-[13px] font-semibold tracking-[-0.02em]">
            Match review
          </p>
          <p className="text-[11px] text-[var(--brand-text-soft)]">
            {unmatchedNames.length} unmatched name
            {unmatchedNames.length === 1 ? "" : "s"}
          </p>
        </div>
        <p className="text-[12px] tabular-nums text-[var(--brand-text-soft)]">
          {Math.min(currentIndex + 1, unmatchedNames.length)} /{" "}
          {unmatchedNames.length}
        </p>
      </div>

      <div className="grid min-h-[22rem] lg:grid-cols-[14rem_1fr]">
        <aside className="max-h-[28rem] overflow-y-auto border-b border-[var(--brand-line)] bg-black/[0.015] p-2 lg:border-r lg:border-b-0">
          {unmatchedNames.map((name, index) => (
            <button
              key={name}
              type="button"
              data-active={index === currentIndex}
              className={cn("macos-list-row text-[12px]")}
              onClick={() => {
                setCurrentIndex(index);
                setLinkCustomer(null);
                setError("");
              }}
            >
              <span className="line-clamp-2 text-left leading-snug">{name}</span>
            </button>
          ))}
        </aside>

        <div className="space-y-5 p-4 sm:p-5">
          <div>
            <p className="macos-section-label">Sheet name</p>
            <p className="mt-1.5 text-[16px] font-semibold tracking-[-0.03em]">
              {currentName}
            </p>
          </div>

          <div className="space-y-3">
            <CustomerPicker
              value={linkCustomer}
              onChange={setLinkCustomer}
              disabled={busy}
              label="Search existing customer (name or CUS- code)"
            />
            <Button
              type="button"
              disabled={busy || !linkCustomer}
              onClick={() =>
                void resolve({
                  action: "link",
                  rawCustomerText: currentName,
                  customerCode: linkCustomer!.code,
                })
              }
            >
              Link existing
            </Button>
          </div>

          <div className="flex flex-wrap gap-2 border-t border-[var(--brand-line)] pt-4">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => setCreateOpen(true)}
            >
              Create new customer
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() =>
                void resolve({
                  action: "skip",
                  rawCustomerText: currentName,
                })
              }
            >
              Skip for now
            </Button>
          </div>

          {error ? (
            <InlineAlert
              title="Error"
              description={error}
              variant="destructive"
            />
          ) : null}
        </div>
      </div>

      <CreateCustomerDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        rawCustomerText={currentName}
        onCreated={async ({ name, contacts }) => {
          await resolve({
            action: "create",
            rawCustomerText: currentName,
            customer: {
              name,
              contacts,
              isActive: true,
            },
          });
        }}
      />
    </div>
  );
}
