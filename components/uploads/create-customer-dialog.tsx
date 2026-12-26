"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { InlineAlert } from "@/components/shared/inline-alert";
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
import type { ContactDraft } from "@/types/dashboard";

export type CreateCustomerPayload = {
  name: string;
  contacts: ContactDraft[];
};

export type CreateCustomerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  rawCustomerText: string;
  onCreated: (payload: CreateCustomerPayload) => Promise<void>;
};

const INITIAL_CONTACT: ContactDraft = {
  label: "Accounts",
  phoneNumber: "",
  optedIn: true,
  isPrimary: true,
};

export function CreateCustomerDialog({
  open,
  onOpenChange,
  rawCustomerText,
  onCreated,
}: CreateCustomerDialogProps) {
  const [name, setName] = useState(rawCustomerText);
  const [contacts, setContacts] = useState<ContactDraft[]>([INITIAL_CONTACT]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName(rawCustomerText);
    setContacts([{ ...INITIAL_CONTACT }]);
    setError("");
  }, [open, rawCustomerText]);

  function updateContact(index: number, patch: Partial<ContactDraft>) {
    setContacts((prev) =>
      prev.map((contact, i) => (i === index ? { ...contact, ...patch } : contact))
    );
  }

  async function handleSubmit() {
    setLoading(true);
    setError("");
    try {
      if (!name.trim()) throw new Error("Customer name is required");
      if (!contacts.some((c) => c.phoneNumber.trim())) {
        throw new Error("Add at least one phone number");
      }
      await onCreated({ name: name.trim(), contacts });
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create customer");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create customer</DialogTitle>
          <DialogDescription>
            {rawCustomerText.trim()
              ? <>Sheet name: <span className="font-medium">{rawCustomerText}</span></>
              : "Add a debtor and at least one WhatsApp number."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="customer-name">Customer name</Label>
            <Input
              id="customer-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>WhatsApp numbers</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  setContacts((prev) => [
                    ...prev,
                    {
                      label: "",
                      phoneNumber: "",
                      optedIn: true,
                      isPrimary: false,
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </Button>
            </div>

            {contacts.map((contact, index) => (
              <div
                key={index}
                className="space-y-2 rounded-xl border border-[var(--brand-line)] bg-white/60 p-3"
              >
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Label</Label>
                    <Input
                      placeholder="Accounts / Owner"
                      value={contact.label}
                      onChange={(e) =>
                        updateContact(index, { label: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Phone (+94 default)</Label>
                    <Input
                      placeholder="0771234567"
                      value={contact.phoneNumber}
                      onChange={(e) =>
                        updateContact(index, { phoneNumber: e.target.value })
                      }
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <label className="flex items-center gap-2 text-xs text-[var(--brand-text-soft)]">
                    <Checkbox
                      checked={contact.optedIn}
                      onCheckedChange={(checked) =>
                        updateContact(index, { optedIn: Boolean(checked) })
                      }
                    />
                    Opted in
                  </label>
                  {contacts.length > 1 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() =>
                        setContacts((prev) =>
                          prev.filter((_, i) => i !== index)
                        )
                      }
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {error ? (
            <InlineAlert title="Error" description={error} variant="destructive" />
          ) : null}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={loading || !name.trim()}
            onClick={() => void handleSubmit()}
          >
            {loading ? "Creating…" : "Create & link"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}