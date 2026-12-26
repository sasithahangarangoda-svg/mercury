"use client";

import { useEffect, useMemo, useState } from "react";

import { AddContactDialog } from "@/components/customers/add-contact-dialog";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { InlineAlert } from "@/components/shared/inline-alert";
import { PaginationBar } from "@/components/shared/pagination-bar";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatRs } from "@/lib/money";
import type { CustomerDetailDto } from "@/types/dashboard";

export type CustomerDetailProps = {
  customer: CustomerDetailDto;
  onRefresh: () => Promise<void>;
};

const INVOICE_PAGE_SIZE = 8;
const LOG_PAGE_SIZE = 5;

function formatWhen(value?: string | Date | null) {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-LK", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function CustomerDetail({ customer, onRefresh }: CustomerDetailProps) {
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [editName, setEditName] = useState(customer.name);
  const [editEmail, setEditEmail] = useState(customer.email ?? "");
  const [includeMap, setIncludeMap] = useState<Record<string, boolean>>({});
  const [invoicePage, setInvoicePage] = useState(1);
  const [logPage, setLogPage] = useState(1);
  const [saving, setSaving] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");

  useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const inv of customer.invoices) {
      next[inv.id] = inv.includeInReminder;
    }
    setIncludeMap(next);
    setEditName(customer.name);
    setEditEmail(customer.email ?? "");
    setInvoicePage(1);
    setLogPage(1);
    setError("");
    setOk("");
  }, [customer]);

  const dirty = useMemo(
    () =>
      customer.invoices.some(
        (inv) => includeMap[inv.id] !== inv.includeInReminder
      ),
    [customer.invoices, includeMap]
  );

  const includedOpenCount = customer.invoices.filter(
    (inv) => inv.status === "OPEN" && includeMap[inv.id]
  ).length;

  const activeContacts = customer.contacts.filter((c) => c.isActive !== false);
  const logs = customer.reminderLogs ?? [];

  const pagedInvoices = useMemo(() => {
    const start = (invoicePage - 1) * INVOICE_PAGE_SIZE;
    return customer.invoices.slice(start, start + INVOICE_PAGE_SIZE);
  }, [customer.invoices, invoicePage]);

  const pagedLogs = useMemo(() => {
    const start = (logPage - 1) * LOG_PAGE_SIZE;
    return logs.slice(start, start + LOG_PAGE_SIZE);
  }, [logs, logPage]);

  async function saveCustomerProfile() {
    setSaving(true);
    setError("");
    setOk("");
    try {
      const res = await fetch(`/api/customers/${customer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          email: editEmail.trim() || null,
        }),
      });
      if (!res.ok) throw new Error("Could not update customer");
      setEditOpen(false);
      setOk("Customer updated");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed");
    } finally {
      setSaving(false);
    }
  }

  async function deactivateCustomer() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/api/customers/${customer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: false }),
      });
      if (!res.ok) throw new Error("Could not deactivate customer");
      setOk("Customer deactivated");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Deactivate failed");
    } finally {
      setSaving(false);
    }
  }

  async function saveReminderSelection() {
    setSaving(true);
    setError("");
    setOk("");
    try {
      const changes = customer.invoices.filter(
        (inv) => includeMap[inv.id] !== inv.includeInReminder
      );
      for (const inv of changes) {
        const res = await fetch(`/api/invoices/${inv.id}/include`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ includeInReminder: includeMap[inv.id] }),
        });
        if (!res.ok) throw new Error("Could not save reminder selection");
      }
      setOk("Reminder selection saved");
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function toggleContactOptIn(contactId: string, optedIn: boolean) {
    setError("");
    const res = await fetch(
      `/api/customers/${customer.id}/contacts/${contactId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ optedIn }),
      }
    );
    if (!res.ok) {
      setError("Could not update contact");
      return;
    }
    await onRefresh();
  }

  async function removeContact(contactId: string) {
    setError("");
    const res = await fetch(
      `/api/customers/${customer.id}/contacts/${contactId}`,
      { method: "DELETE" }
    );
    if (!res.ok) {
      setError("Could not remove contact");
      return;
    }
    await onRefresh();
  }

  async function sendNow() {
    setSending(true);
    setError("");
    setOk("");
    try {
      if (dirty) {
        throw new Error("Save reminder selection before sending");
      }
      const res = await fetch(`/api/customers/${customer.id}/send-reminder`, {
        method: "POST",
      });
      const data = (await res.json()) as {
        error?: string;
        sent?: number;
        failed?: number;
      };
      if (!res.ok) throw new Error(data.error ?? "Send failed");
      setSendOpen(false);
      setOk(
        `Sent ${data.sent ?? 0}` +
          (data.failed ? `, ${data.failed} failed` : "")
      );
      await onRefresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Send failed");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto pb-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-[18px] font-semibold tracking-[-0.03em]">
              {customer.name}
            </h2>
            <p className="mt-1 text-[12px] text-[var(--brand-text-soft)]">
              {customer.code ? (
                <span className="mr-2 font-mono">{customer.code}</span>
              ) : null}
              {customer.email || "No email on file"}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <StatusBadge
              label={customer.isActive === false ? "Inactive" : "Active"}
              tone={customer.isActive === false ? "muted" : "open"}
            />
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setEditOpen(true)}
            >
              Edit customer
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => setAddContactOpen(true)}
            >
              Add contact
            </Button>
          </div>
        </div>

        {error ? (
          <InlineAlert title="Error" description={error} variant="destructive" />
        ) : null}
        {ok ? <InlineAlert title={ok} /> : null}

        <section className="space-y-2">
          <p className="macos-section-label">WhatsApp contacts</p>
          {activeContacts.length === 0 ? (
            <div className="macos-group px-3 py-4 text-[13px] text-[var(--brand-text-soft)]">
              No WhatsApp numbers yet. Add an opted-in contact before sending.
            </div>
          ) : (
            <ul className="macos-group">
              {activeContacts.map((contact) => (
                <li key={contact.id} className="macos-row">
                  <div className="macos-row-label">
                    <span className="macos-row-title tabular-nums">
                      {contact.phoneNumber}
                    </span>
                    <span className="macos-row-sub">
                      {contact.label || "Contact"}
                    </span>
                  </div>
                  <div className="macos-row-control">
                    <StatusBadge
                      label={contact.optedIn ? "Opted in" : "Opted out"}
                      tone={contact.optedIn ? "open" : "muted"}
                    />
                    <Button
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() =>
                        void toggleContactOptIn(contact.id, !contact.optedIn)
                      }
                    >
                      {contact.optedIn ? "Opt out" : "Opt in"}
                    </Button>
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      onClick={() => void removeContact(contact.id)}
                    >
                      Remove
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="space-y-2">
          <p className="macos-section-label">
            Invoices to include in WhatsApp ({includedOpenCount} selected)
          </p>
          <p className="text-[12px] text-[var(--brand-text-soft)]">
            Check the invoices that should go in the reminder, then save at the
            bottom.
          </p>
          {customer.invoices.length === 0 ? (
            <div className="macos-group px-3 py-4 text-[13px] text-[var(--brand-text-soft)]">
              No invoices yet.
            </div>
          ) : (
            <div className="macos-group overflow-hidden">
              <ul className="divide-y divide-[var(--brand-line)]">
                {pagedInvoices.map((invoice) => {
                  const open = invoice.status === "OPEN";
                  return (
                    <li
                      key={invoice.id}
                      className="flex flex-wrap items-center gap-3 px-3 py-2.5"
                    >
                      <Checkbox
                        checked={Boolean(includeMap[invoice.id])}
                        disabled={!open}
                        onCheckedChange={(checked) =>
                          setIncludeMap((prev) => ({
                            ...prev,
                            [invoice.id]: Boolean(checked),
                          }))
                        }
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-semibold tracking-[-0.02em]">
                          {invoice.invoiceNumber}
                        </p>
                        <p className="text-[12px] tabular-nums text-[var(--brand-text-soft)]">
                          {formatRs(invoice.amount)}
                        </p>
                      </div>
                      <StatusBadge
                        label={invoice.status}
                        tone={open ? "open" : "settled"}
                      />
                    </li>
                  );
                })}
              </ul>
              <PaginationBar
                page={invoicePage}
                pageSize={INVOICE_PAGE_SIZE}
                total={customer.invoices.length}
                onPageChange={setInvoicePage}
              />
            </div>
          )}
        </section>

        <section className="space-y-2.5">
          <p className="macos-section-label">Message log</p>
          {logs.length === 0 ? (
            <div className="macos-panel-solid px-3 py-4 text-[13px] text-[var(--brand-text-soft)]">
              No messages sent yet for this customer.
            </div>
          ) : (
            <div className="macos-panel overflow-hidden">
              <ul className="space-y-0 divide-y divide-[var(--brand-line)]">
                {pagedLogs.map((log) => (
                  <li key={log.id} className="space-y-1 px-3 py-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge
                          label={log.status}
                          tone={
                            log.status === "SENT" || log.status === "DELIVERED"
                              ? "settled"
                              : log.status === "FAILED"
                                ? "pending"
                                : "muted"
                          }
                        />
                        <span className="text-[11px] text-[var(--brand-text-soft)]">
                          {log.isManual ? "Manual" : "Scheduled"}
                        </span>
                      </div>
                      <p className="text-[11px] tabular-nums text-[var(--brand-text-soft)]">
                        {formatWhen(log.sentAt ?? log.createdAt)}
                      </p>
                    </div>
                    <p className="text-[12px] tabular-nums">
                      {log.customerContact?.phoneNumber ?? "Unknown contact"} ·{" "}
                      {formatRs(log.totalAmount)}
                    </p>
                    {log.failureReason ? (
                      <p className="text-[12px] text-destructive">
                        {log.failureReason}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
              <PaginationBar
                page={logPage}
                pageSize={LOG_PAGE_SIZE}
                total={logs.length}
                onPageChange={setLogPage}
              />
            </div>
          )}
        </section>
      </div>

      <div className="sticky bottom-0 z-10 -mx-5 mt-auto border-t border-[var(--brand-line)] bg-[rgba(246,248,252,0.98)] px-5 py-4 shadow-[0_-8px_24px_rgba(0,0,0,0.06)] backdrop-blur-md">
        <p className="mb-3 text-[12px] text-[var(--brand-text-soft)]">
          {dirty
            ? "You changed which invoices are included — save before sending."
            : `${includedOpenCount} open invoice${includedOpenCount === 1 ? "" : "s"} selected for WhatsApp.`}
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button
            type="button"
            size="lg"
            className="h-11 flex-1 text-[14px] font-semibold"
            disabled={!dirty || saving}
            onClick={() => void saveReminderSelection()}
          >
            {saving ? "Saving…" : "Save which invoices to send"}
          </Button>
          <Button
            type="button"
            size="lg"
            variant="secondary"
            className="h-11 flex-1 text-[14px] font-semibold"
            disabled={dirty || includedOpenCount === 0 || saving || sending}
            onClick={() => setSendOpen(true)}
          >
            Send now
          </Button>
        </div>
      </div>

      <AddContactDialog
        open={addContactOpen}
        onOpenChange={setAddContactOpen}
        customerId={customer.id}
        onAdded={onRefresh}
      />

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit customer</DialogTitle>
            <DialogDescription>
              Update profile. Deactivate stops reminders for this customer.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="edit-name">Name</Label>
              <Input
                id="edit-name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="edit-email">Email</Label>
              <Input
                id="edit-email"
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              type="button"
              variant="destructive"
              disabled={saving || customer.isActive === false}
              onClick={() => void deactivateCustomer()}
            >
              Deactivate
            </Button>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                disabled={saving || !editName.trim()}
                onClick={() => void saveCustomerProfile()}
              >
                Save
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={sendOpen}
        onOpenChange={setSendOpen}
        title="Send WhatsApp now?"
        description={`Sends to all opted-in contacts for ${includedOpenCount} included open invoice${includedOpenCount === 1 ? "" : "s"}. This does not change the daily schedule.`}
        confirmLabel="Send now"
        loading={sending}
        onConfirm={sendNow}
      />
    </div>
  );
}
