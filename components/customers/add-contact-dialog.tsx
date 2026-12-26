"use client";

import { useState } from "react";

import { InlineAlert } from "@/components/shared/inline-alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export type AddContactDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  customerId: string;
  onAdded: () => Promise<void>;
};

export function AddContactDialog({
  open,
  onOpenChange,
  customerId,
  onAdded,
}: AddContactDialogProps) {
  const [label, setLabel] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [optedIn, setOptedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/customers/${customerId}/contacts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label,
          phoneNumber,
          optedIn,
          isActive: true,
        }),
      });
      const data = (await response.json()) as { error?: unknown };
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string" ? data.error : "Invalid phone"
        );
      }
      await onAdded();
      onOpenChange(false);
      setLabel("");
      setPhoneNumber("");
      setOptedIn(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add WhatsApp number</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="contact-label">Label</Label>
            <Input
              id="contact-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contact-phone">Phone (LK +94)</Label>
            <Input
              id="contact-phone"
              placeholder="0771234567"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <Checkbox
              checked={optedIn}
              onCheckedChange={(checked) => setOptedIn(Boolean(checked))}
            />
            Opted in for reminders
          </label>
          {error ? (
            <InlineAlert
              title="Error"
              description={error}
              variant="destructive"
            />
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
            disabled={loading}
            onClick={() => void save()}
          >
            {loading ? "Saving…" : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}