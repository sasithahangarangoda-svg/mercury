"use client";

import { useCallback, useEffect, useState } from "react";

import { CustomerDetail } from "@/components/customers/customer-detail";
import { InlineAlert } from "@/components/shared/inline-alert";
import { PageLoader } from "@/components/shared/page-loader";
import type { CustomerDetailDto } from "@/types/dashboard";

export type CustomerDetailClientProps = {
  id: string;
};

export function CustomerDetailClient({ id }: CustomerDetailClientProps) {
  const [customer, setCustomer] = useState<CustomerDetailDto | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const response = await fetch(`/api/customers/${id}`);
    const data = (await response.json()) as {
      customer?: CustomerDetailDto;
      error?: string;
    };
    if (!response.ok || !data.customer) {
      throw new Error(data.error ?? "Failed");
    }
    setCustomer(data.customer);
  }, [id]);

  useEffect(() => {
    void load().catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Failed");
    });
  }, [load]);

  if (error) {
    return (
      <InlineAlert title="Error" description={error} variant="destructive" />
    );
  }

  if (!customer) return <PageLoader label="Loading customer…" />;

  return <CustomerDetail customer={customer} onRefresh={load} />;
}