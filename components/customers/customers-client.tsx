"use client";

import { useCallback, useEffect, useState } from "react";

import { CustomerTable } from "@/components/customers/customer-table";
import { InlineAlert } from "@/components/shared/inline-alert";
import { PageLoader } from "@/components/shared/page-loader";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  CreateCustomerDialog,
  type CreateCustomerPayload,
} from "@/components/uploads/create-customer-dialog";
import { cachedJsonFetch, invalidateCache } from "@/lib/client-cache";
import type { CustomerListItem } from "@/types/dashboard";

const PAGE_SIZE = 20;

export function CustomersClient() {
  const [customers, setCustomers] = useState<CustomerListItem[] | null>(null);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [createOpen, setCreateOpen] = useState(false);

  const load = useCallback(async (search: string, pageNum: number) => {
    const q = search.trim();
    const params = new URLSearchParams({
      page: String(pageNum),
      limit: String(PAGE_SIZE),
    });
    if (q) params.set("q", q);
    const data = await cachedJsonFetch<{
      customers: CustomerListItem[];
      total: number;
    }>(
      `customers:list:${q.toLowerCase()}:p${pageNum}`,
      `/api/customers?${params.toString()}`,
      undefined,
      20_000
    );
    setCustomers(data.customers ?? []);
    setTotal(data.total ?? 0);
  }, []);

  useEffect(() => {
    const handle = window.setTimeout(() => {
      void load(query, page).catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Failed to load");
        setCustomers([]);
        setTotal(0);
      });
    }, query ? 220 : 0);
    return () => window.clearTimeout(handle);
  }, [load, query, page]);

  async function onCreated(payload: CreateCustomerPayload) {
    const response = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: payload.name,
        contacts: payload.contacts,
      }),
    });
    if (!response.ok) {
      throw new Error("Could not create customer");
    }
    invalidateCache("customers:");
    setPage(1);
    await load(query, 1);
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
              setCustomers(null);
              setPage(1);
              setQuery(e.target.value);
            }}
            placeholder="Search name or CUS- code…"
            className="max-w-sm flex-1"
          />
          <div className="ml-auto">
            <Button type="button" onClick={() => setCreateOpen(true)}>
              New customer
            </Button>
          </div>
        </div>

        <div className="macos-browser-body">
          {!customers ? (
            <PageLoader label="Loading customers…" />
          ) : (
            <CustomerTable customers={customers} embedded />
          )}
        </div>

        {customers ? (
          <div className="macos-browser-footer">
            <PaginationBar
              page={page}
              pageSize={PAGE_SIZE}
              total={total}
              onPageChange={(next) => {
                setCustomers(null);
                setPage(next);
              }}
            />
          </div>
        ) : null}
      </div>

      <CreateCustomerDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        rawCustomerText=""
        onCreated={onCreated}
      />
    </div>
  );
}
