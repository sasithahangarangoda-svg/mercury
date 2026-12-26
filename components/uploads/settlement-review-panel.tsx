"use client";

import { SettlementCandidateDto } from "@/types/dashboard";
import { useState } from "react";
import { InlineAlert } from "@/components/shared/inline-alert";
import { formatRs } from "@/lib/money";
import { Button } from "@/components/ui/button";

export type SettlementDecision = "SETTLED" | "KEEP_OPEN";

export type SettlementReviewPanelProps = {
  batchId: string;
  candidates: SettlementCandidateDto[];
  onDone: () => Promise<void>;
};

export function SettlementReviewPanel({
  batchId,
  candidates,
  onDone,
}: SettlementReviewPanelProps) {
  const [decisions, setDecisions] = useState<
    Record<string, SettlementDecision>
  >({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(
        `/api/uploads/${batchId}/settlement-review`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            decisions: candidates.map((candidate) => ({
              settlementReviewId: candidate.id,
              decision: decisions[candidate.id] ?? "KEEP_OPEN",
            })),
          }),
        }
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Review failed");
      await onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Review failed");
    } finally {
      setBusy(false);
    }
  }

  if (candidates.length === 0) {
    return (
      <InlineAlert
        title="No settlement candidates"
        description="Nothing missing from this upload."
      />
    );
  }

  return (
    <div className="macos-panel overflow-hidden">
      <div className="border-b border-[var(--brand-line)] bg-white/40 px-4 py-3">
        <p className="text-[13px] font-semibold tracking-[-0.02em]">
          Settlement review
        </p>
        <p className="text-[11px] text-[var(--brand-text-soft)]">
          Confirm invoices missing from this sheet
        </p>
      </div>

      <div className="space-y-2 p-3 sm:p-4">
        {candidates.map((candidate) => (
          <div
            key={candidate.id}
            className="macos-panel-solid flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <p className="truncate text-[13px] font-semibold tracking-[-0.02em]">
                {candidate.invoice.customer.name}
              </p>
              <p className="mt-0.5 text-[12px] tabular-nums text-[var(--brand-text-soft)]">
                {candidate.invoice.invoiceNumber} ·{" "}
                {formatRs(candidate.invoice.amount)}
              </p>
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={
                  decisions[candidate.id] === "SETTLED" ? "default" : "outline"
                }
                onClick={() =>
                  setDecisions((prev) => ({
                    ...prev,
                    [candidate.id]: "SETTLED",
                  }))
                }
              >
                Settled
              </Button>
              <Button
                type="button"
                size="sm"
                variant={
                  decisions[candidate.id] === "KEEP_OPEN" ||
                  !decisions[candidate.id]
                    ? "secondary"
                    : "outline"
                }
                onClick={() =>
                  setDecisions((prev) => ({
                    ...prev,
                    [candidate.id]: "KEEP_OPEN",
                  }))
                }
              >
                Keep open
              </Button>
            </div>
          </div>
        ))}

        {error ? (
          <InlineAlert title="Error" description={error} variant="destructive" />
        ) : null}

        <Button type="button" disabled={busy} onClick={() => void submit()}>
          {busy ? "Saving…" : "Submit decisions"}
        </Button>
      </div>
    </div>
  );
}
