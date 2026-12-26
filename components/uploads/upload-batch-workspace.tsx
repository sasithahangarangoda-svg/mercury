"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

import { InlineAlert } from "@/components/shared/inline-alert";
import { PageLoader } from "@/components/shared/page-loader";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { SettlementReviewPanel } from "@/components/uploads/settlement-review-panel";
import { UnmatchedCustomerWizard } from "@/components/uploads/unmatched-customer-wizard";
import type { UploadBatchDto } from "@/types/dashboard";

export type UploadBatchWorkspaceProps = {
  batchId: string;
};

const linkBtnClass =
  "inline-flex h-7 items-center gap-1.5 rounded-[9px] border border-[var(--brand-line)] bg-white/70 px-2.5 text-[12px] font-medium tracking-[-0.01em] shadow-[0_1px_0_rgba(255,255,255,0.8)_inset] hover:bg-white/90";

export function UploadBatchWorkspace({ batchId }: UploadBatchWorkspaceProps) {
  const [batch, setBatch] = useState<UploadBatchDto | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/uploads/${batchId}`);
    const data = (await response.json()) as {
      batch?: UploadBatchDto;
      error?: string;
    };
    if (!response.ok || !data.batch) {
      throw new Error(data.error ?? "Failed to load batch");
    }
    setBatch(data.batch);
  }, [batchId]);

  useEffect(() => {
    void load().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Failed to load");
    });
  }, [load]);

  async function commit() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/uploads/${batchId}/commit`, {
        method: "POST",
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Commit failed");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Commit failed");
    } finally {
      setBusy(false);
    }
  }

  if (!batch) {
    return <PageLoader label="Loading batch…" />;
  }

  const canCommit =
    batch.status === "PENDING_SETTLEMENT_REVIEW" ||
    (batch.status === "PENDING_MATCH_REVIEW" && batch.unmatchedRows === 0);

  const matched = batch.matchedRows ?? 0;
  const total = batch.totalRows ?? batch.rawRows.length;

  return (
    <div className="space-y-5">
      <div className="macos-browser">
        <div className="macos-browser-toolbar">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold tracking-[-0.02em]">
              {batch.fileName}
            </p>
            <p className="mt-0.5 text-[11px] tabular-nums text-[var(--brand-text-soft)]">
              {matched} matched · {batch.unmatchedRows} unmatched · {total} rows
            </p>
          </div>
          <StatusBadge
            label={batch.status.replaceAll("_", " ")}
            tone={
              batch.status === "COMPLETED"
                ? "settled"
                : batch.status.includes("PENDING")
                  ? "pending"
                  : "muted"
            }
          />
          {canCommit ? (
            <Button type="button" disabled={busy} onClick={() => void commit()}>
              {busy ? "Committing…" : "Commit"}
            </Button>
          ) : null}
        </div>
      </div>

      {error ? (
        <InlineAlert title="Error" description={error} variant="destructive" />
      ) : null}

      {batch.status === "PENDING_MATCH_REVIEW" ? (
        <UnmatchedCustomerWizard
          batchId={batchId}
          rows={batch.rawRows}
          onResolved={load}
        />
      ) : null}

      {batch.status === "PENDING_SETTLEMENT_REVIEW" ? (
        <SettlementReviewPanel
          batchId={batchId}
          candidates={batch.settlementCandidates}
          onDone={load}
        />
      ) : null}

      {batch.status === "COMPLETED" ? (
        <div className="macos-panel overflow-hidden">
          <div className="border-b border-[var(--brand-line)] bg-white/40 px-4 py-3">
            <p className="text-[13px] font-semibold tracking-[-0.02em]">
              Batch complete — next steps
            </p>
            <p className="mt-1 text-[12px] text-[var(--brand-text-soft)]">
              Upload imports debt. It does not send WhatsApp. Schedule is in
              Settings; Send now is per customer.
            </p>
          </div>
          <ol className="space-y-3 p-4 text-[13px]">
            <li className="flex flex-wrap items-center justify-between gap-2">
              <span>
                1. Review customers and which open invoices are included in
                reminders
              </span>
              <Link href="/dashboard/customers" className={linkBtnClass}>
                Open customers
              </Link>
            </li>
            <li className="flex flex-wrap items-center justify-between gap-2">
              <span>
                2. Set the daily Asia/Colombo send time and payment instructions
              </span>
              <Link href="/dashboard/settings" className={linkBtnClass}>
                Open settings
              </Link>
            </li>
            <li>
              3. Or open a customer and use <strong>Send now</strong> for an
              immediate one-off WhatsApp
            </li>
          </ol>
        </div>
      ) : null}
    </div>
  );
}
