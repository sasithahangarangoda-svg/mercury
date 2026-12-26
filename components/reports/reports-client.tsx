"use client";

import { useEffect, useState } from "react";

import { InlineAlert } from "@/components/shared/inline-alert";
import { PageLoader } from "@/components/shared/page-loader";
import { formatRs } from "@/lib/money";

type ReportsPayload = {
  generatedAt: string;
  summary: {
    outstanding: number;
    openCount: number;
    openCustomers: number;
    activeCustomers: number;
    recovered30d: number;
    settledCount30d: number;
  };
  aging: Array<{ bucket: string; count: number; amount: number }>;
  topCustomers: Array<{
    id: string;
    name: string;
    code: string | null;
    amount: number;
    count: number;
  }>;
  reminders: {
    sentToday: number;
    failedToday: number;
    sent7d: number;
    failed7d: number;
    sent30d: number;
    failed30d: number;
  };
};

export function ReportsClient() {
  const [data, setData] = useState<ReportsPayload | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        const response = await fetch("/api/reports");
        const json = (await response.json()) as ReportsPayload & {
          error?: string;
        };
        if (!response.ok) throw new Error(json.error ?? "Failed to load");
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load");
      }
    })();
  }, []);

  if (error) {
    return (
      <InlineAlert title="Error" description={error} variant="destructive" />
    );
  }

  if (!data) return <PageLoader label="Loading reports…" />;

  const maxAging = Math.max(...data.aging.map((a) => a.amount), 1);
  const maxCustomer = Math.max(...data.topCustomers.map((c) => c.amount), 1);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Outstanding",
            value: formatRs(data.summary.outstanding),
          },
          {
            label: "Open invoices",
            value: String(data.summary.openCount),
          },
          {
            label: "Open customers",
            value: String(data.summary.openCustomers),
          },
          {
            label: "Recovered (30d)",
            value: formatRs(data.summary.recovered30d),
          },
        ].map((stat) => (
          <div key={stat.label} className="macos-group p-4">
            <p className="macos-section-label !mb-2">{stat.label}</p>
            <p className="text-[22px] font-semibold tracking-[-0.03em] tabular-nums">
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-2">
          <p className="macos-section-label">Aging (open invoices)</p>
          <div className="macos-group divide-y divide-[var(--brand-line)]">
            {data.aging.map((row) => (
              <div key={row.bucket} className="space-y-2 px-4 py-3">
                <div className="flex items-center justify-between gap-3 text-[13px]">
                  <span className="font-medium">{row.bucket} days</span>
                  <span className="tabular-nums text-[var(--brand-text-soft)]">
                    {row.count} · {formatRs(row.amount)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-[var(--brand-surface-soft)]">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{
                      width: `${Math.max((row.amount / maxAging) * 100, row.amount > 0 ? 4 : 0)}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2">
          <p className="macos-section-label">Reminder delivery</p>
          <div className="macos-group">
            {(
              [
                ["Today", data.reminders.sentToday, data.reminders.failedToday],
                ["Last 7 days", data.reminders.sent7d, data.reminders.failed7d],
                [
                  "Last 30 days",
                  data.reminders.sent30d,
                  data.reminders.failed30d,
                ],
              ] as const
            ).map(([label, sent, failed]) => (
              <div key={label} className="macos-row">
                <div className="macos-row-label">
                  <span className="macos-row-title">{label}</span>
                </div>
                <div className="macos-row-control gap-3 text-[13px] tabular-nums">
                  <span className="text-[var(--brand-teal)]">{sent} sent</span>
                  <span className="text-destructive">{failed} failed</span>
                </div>
              </div>
            ))}
            <div className="macos-row">
              <div className="macos-row-label">
                <span className="macos-row-title">Settled this month</span>
                <span className="macos-row-sub">
                  {data.summary.settledCount30d} invoices
                </span>
              </div>
              <div className="macos-row-control">
                <span className="text-[13px] font-semibold tabular-nums text-primary">
                  {formatRs(data.summary.recovered30d)}
                </span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <section className="space-y-2">
        <p className="macos-section-label">Top outstanding customers</p>
        <div className="macos-group overflow-hidden">
          {data.topCustomers.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-[var(--brand-text-soft)]">
              No open invoices yet.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--brand-line)]">
              {data.topCustomers.map((customer, index) => (
                <li
                  key={customer.id}
                  className="flex flex-wrap items-center gap-3 px-4 py-3"
                >
                  <span className="w-5 text-[12px] tabular-nums text-[var(--brand-text-soft)]">
                    {index + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">
                      {customer.name}
                    </p>
                    <p className="text-[11px] text-[var(--brand-text-soft)]">
                      {customer.code ?? "—"} · {customer.count} open
                    </p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--brand-surface-soft)]">
                      <div
                        className="h-full rounded-full bg-secondary"
                        style={{
                          width: `${Math.max((customer.amount / maxCustomer) * 100, 4)}%`,
                        }}
                      />
                    </div>
                  </div>
                  <span className="text-[13px] font-semibold tabular-nums">
                    {formatRs(customer.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
