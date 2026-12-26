"use client";

import { useEffect, useId, useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { cachedJsonFetch } from "@/lib/client-cache";
import { cn } from "cn";

export type CustomerPickItem = {
  id: string;
  code: string;
  name: string;
};

export type CustomerPickerProps = {
  value: CustomerPickItem | null;
  onChange: (customer: CustomerPickItem | null) => void;
  label?: string;
  disabled?: boolean;
};

export function CustomerPicker({
  value,
  onChange,
  label = "Link to existing customer",
  disabled,
}: CustomerPickerProps) {
  const listId = useId();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<CustomerPickItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (value) {
      setQuery(`${value.code} · ${value.name}`);
    }
  }, [value]);

  useEffect(() => {
    if (value && query === `${value.code} · ${value.name}`) return;
    if (query.trim().length < 1) {
      setResults([]);
      return;
    }

    const handle = window.setTimeout(() => {
      void (async () => {
        setLoading(true);
        try {
          const data = await cachedJsonFetch<{ customers: CustomerPickItem[] }>(
            `customers:search:${query.trim().toLowerCase()}`,
            `/api/customers?q=${encodeURIComponent(query.trim())}&limit=12`,
            undefined,
            15_000
          );
          setResults(data.customers ?? []);
          setOpen(true);
        } catch {
          setResults([]);
        } finally {
          setLoading(false);
        }
      })();
    }, 220);

    return () => window.clearTimeout(handle);
  }, [query, value]);

  return (
    <div className="relative space-y-2">
      <Label htmlFor={listId} className="text-[12px]">
        {label}
      </Label>
      <div className="relative">
        <Input
          id={listId}
          disabled={disabled}
          placeholder="Search by name or code (CUS-…)"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            onChange(null);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          autoComplete="off"
        />
        {loading ? (
          <Spinner className="absolute top-2 right-2.5 size-4 text-[var(--brand-text-soft)]" />
        ) : null}
      </div>

      {open && !value && query.trim() && results.length > 0 ? (
        <ul className="macos-panel absolute z-20 mt-1 max-h-48 w-full overflow-y-auto p-1">
          {results.map((customer) => (
            <li key={customer.id}>
              <button
                type="button"
                className={cn("macos-list-row w-full text-[12px]")}
                onClick={() => {
                  onChange(customer);
                  setQuery(`${customer.code} · ${customer.name}`);
                  setOpen(false);
                }}
              >
                <span className="font-mono text-[11px] text-[var(--brand-text-soft)]">
                  {customer.code}
                </span>
                <span className="truncate font-medium">{customer.name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {value ? (
        <p className="text-[11px] text-[var(--brand-text-soft)]">
          Selected <span className="font-mono">{value.code}</span>
        </p>
      ) : null}
    </div>
  );
}
