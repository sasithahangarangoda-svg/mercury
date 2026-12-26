"use client";

import { useEffect, useState } from "react";
import { Clock3, Save, WalletCards } from "lucide-react";

import { AppearanceSettings } from "@/components/settings/appearance-settings";
import { InlineAlert } from "@/components/shared/inline-alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type ReminderScheduleDto = {
  timeOfDay: string;
  isActive: boolean;
};

type SettingsDto = {
  paymentInstructions?: string | null;
};

function formatDisplayTime(value: string) {
  const [hRaw, mRaw] = value.split(":");
  const h = Number(hRaw);
  const m = Number(mRaw);
  if (Number.isNaN(h) || Number.isNaN(m)) return value;
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

export function SettingsForm() {
  const [paymentInstructions, setPaymentInstructions] = useState("");
  const [timeOfDay, setTimeOfDay] = useState("09:00");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/settings");
      const data = (await response.json()) as {
        settings?: SettingsDto;
        schedules?: ReminderScheduleDto[];
      };
      if (!response.ok) return;

      setPaymentInstructions(data.settings?.paymentInstructions ?? "");
      const active = data.schedules?.find((schedule) => schedule.isActive);
      if (active?.timeOfDay) setTimeOfDay(active.timeOfDay);
    })();
  }, []);

  async function saveReminders() {
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const settingsResponse = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentInstructions,
          defaultCurrency: "LKR",
          whatsappTemplateName: "payment_reminder",
        }),
      });
      if (!settingsResponse.ok) throw new Error("Failed to save settings");

      const scheduleResponse = await fetch("/api/reminders/schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: "Daily reminders",
          timeOfDay,
          timezone: "Asia/Colombo",
          isActive: true,
        }),
      });
      if (!scheduleResponse.ok) throw new Error("Failed to save schedule");

      setMessage("Saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="grid min-h-0 flex-1 gap-3 lg:grid-cols-2 lg:grid-rows-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <section className="macos-group flex min-h-0 flex-col">
          <div className="flex items-center gap-2.5 border-b border-[var(--brand-line)] px-4 py-3">
            <span className="macos-icon-tile" data-tone="blue">
              <Clock3 className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold tracking-[-0.02em]">
                Schedule
              </p>
              <p className="text-[12px] text-[var(--brand-text-soft)]">
                Daily WhatsApp send · Asia/Colombo
              </p>
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col">
            <div className="macos-row">
              <div className="macos-row-label">
                <span className="macos-row-title">Send time</span>
                <span className="macos-row-sub">
                  cron-job.org polls every 15 minutes
                </span>
              </div>
              <div className="macos-row-control">
                <Input
                  id="send-time"
                  type="time"
                  value={timeOfDay}
                  onChange={(e) => setTimeOfDay(e.target.value)}
                  className="w-[8.5rem]"
                />
              </div>
            </div>
            <div className="macos-row">
              <div className="macos-row-label">
                <span className="macos-row-title">Timezone</span>
              </div>
              <div className="macos-row-control">
                <span className="macos-chip">Asia/Colombo</span>
              </div>
            </div>
            <div className="macos-row">
              <div className="macos-row-label">
                <span className="macos-row-title">Today’s target</span>
              </div>
              <div className="macos-row-control">
                <span className="text-[15px] font-semibold tabular-nums text-primary">
                  {formatDisplayTime(timeOfDay)}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="macos-group flex min-h-0 flex-col">
          <div className="flex items-center gap-2.5 border-b border-[var(--brand-line)] px-4 py-3">
            <span className="macos-icon-tile" data-tone="amber">
              <WalletCards className="h-3.5 w-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[14px] font-semibold tracking-[-0.02em]">
                Payment instructions
              </p>
              <p className="text-[12px] text-[var(--brand-text-soft)]">
                Included in every WhatsApp reminder
              </p>
            </div>
          </div>
          <div className="flex min-h-0 flex-1 flex-col p-3">
            <Textarea
              id="payment-instructions"
              value={paymentInstructions}
              onChange={(e) => setPaymentInstructions(e.target.value)}
              placeholder="Bank: Commercial Bank · Branch: Kandy · Account: …"
              className="min-h-0 flex-1 resize-none rounded-[8px] border-[var(--brand-line)] bg-[var(--brand-surface-soft)] px-3 py-2.5 text-[13px] leading-relaxed text-foreground [field-sizing:fixed]"
            />
          </div>
        </section>

        <section className="macos-group flex min-h-0 flex-col lg:col-span-2">
          <div className="border-b border-[var(--brand-line)] px-4 py-3">
            <p className="text-[14px] font-semibold tracking-[-0.02em]">
              Appearance
            </p>
            <p className="text-[12px] text-[var(--brand-text-soft)]">
              Theme · accent · font — saved automatically
            </p>
          </div>
          <div className="min-h-0 flex-1 overflow-auto p-3">
            <AppearanceSettings embedded />
          </div>
        </section>
      </div>

      {error ? (
        <InlineAlert title="Error" description={error} variant="destructive" />
      ) : null}
      {message ? <InlineAlert title={message} /> : null}

      <div className="flex shrink-0 items-center justify-between gap-3 rounded-[10px] border border-[var(--brand-line)] bg-[var(--brand-surface-soft)] px-4 py-3">
        <p className="text-[12px] text-[var(--brand-text-soft)]">
          Saves schedule and payment instructions. Appearance saves on change.
        </p>
        <Button
          type="button"
          disabled={loading}
          onClick={() => void saveReminders()}
        >
          <Save className="h-3.5 w-3.5" />
          {loading ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  );
}
