"use client";

import { useCallback, useEffect, useState } from "react";

import { InvoiceTable } from "@/components/invoices/invoice-table";
import { InlineAlert } from "@/components/shared/inline-alert";
import { PageLoader } from "@/components/shared/page-loader";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Input } from "@/components/ui/input";
import { cachedJsonFetch, invalidateCache } from "@/lib/client-cache";
import type { InvoiceListItem } from "@/types/dashboard";

const PAGE_SIZE = 20;

export function InvoicesClient() {
  const [invoices, setInvoices] = useState<InvoiceListItem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async (search: string, pageNum: number) => {
    const q = search.trim();
    const params = new URLSearchParams({
      status: "OPEN",
      page: String(pageNum),
      limit: String(PAGE_SIZE),
    });
    if (q) params.set("q", q);
    const data = await cachedJsonFetch<{
      invoices: InvoiceListItem[];
      total: number;
    }>(
      `invoices:open:${q.toLowerCase()}:p${pageNum}`,
      `/api/invoices?${params.toString()}`,
      undefined,
      15_000
    );
    setInvoices(data.invoices ?? []);
    setTotal(data.total ?? 0);
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      void load(query, page).catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Failed to load");
        setInvoices([]);
        setTotal(0);
      });
    }, query ? 220 : 0);
    return () => window.clearTimeout(handle);
  }, [load, query, page]);

  async function onChanged() {
    invalidateCache("invoices:");
    await load(query, page);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      {error ? (
        <InlineAlert title="Error" description={error} variant="destructive" />
      ) : null}

      <div className="macos-browser flex-1">
        <div className="macos-browser-toolbar">
          <Input
            value={query}
            onChange={(e) => {
              setInvoices(null);
              setPage(1);
              setQuery(e.target.value);
            }}
            placeholder="Search invoice, customer, or CUS-…"
            className="max-w-md flex-1"
          />
        </div>

        <div className="macos-browser-body">
          {!invoices ? (
            <PageLoader label="Loading invoices…" />
          ) : (
            <InvoiceTable
              invoices={invoices}
              onChanged={onChanged}
              embedded
            />
          )}
        </div>

        {invoices ? (
          <div className="macos-browser-footer">
            <PaginationBar
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              onPageChange={(next) => {
                setInvoices(null);
                setPage(next);
              }}
            />
          </div>
        ) : null}
      </div>
    </div>
  );
}
