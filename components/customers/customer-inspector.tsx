"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";

import { CustomerDetail } from "@/components/customers/customer-detail";
import { CustomerDetailClient } from "@/components/customers/customer-detail-client";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { CustomerDetailDto } from "@/types/dashboard";

export type CustomerInspectorProps = {
  customerId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When provided, render synchronously without refetch (full page). */
  customer?: CustomerDetailDto | null;
  onRefresh?: () => Promise<void>;
};

export function CustomerInspector({
  customerId,
  open,
  onOpenChange,
  customer,
  onRefresh,
}: CustomerInspectorProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-[calc(100%-1rem)] w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <SheetHeader className="shrink-0 border-b border-[var(--brand-line)] bg-white/50 px-5 py-4">
          <div className="flex items-start justify-between gap-3 pr-8">
            <div className="min-w-0">
              <SheetTitle className="truncate text-[17px] font-semibold tracking-[-0.03em]">
                Customer
              </SheetTitle>
              <SheetDescription className="mt-0.5 text-[12px]">
                Edit contacts, choose invoices to remind, Save, then Send now
              </SheetDescription>
            </div>
            {customerId ? (
              <Link
                href={`/dashboard/customers/${customerId}`}
                className="inline-flex h-7 items-center gap-1.5 rounded-[9px] border border-[var(--brand-line)] bg-white/70 px-2.5 text-[12px] font-medium tracking-[-0.01em] shadow-[0_1px_0_rgba(255,255,255,0.8)_inset] hover:bg-white/90"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Full page
              </Link>
            ) : null}
          </div>
        </SheetHeader>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 pt-2 pb-0">
          {customer && onRefresh ? (
            <CustomerDetail customer={customer} onRefresh={onRefresh} />
          ) : customerId ? (
            <CustomerDetailClient id={customerId} />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
