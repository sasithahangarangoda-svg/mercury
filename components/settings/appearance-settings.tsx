"use client";

import { Button } from "@/components/ui/button";
import { useProductTour } from "@/components/tour/tour-provider";
import { useThemePreferences } from "@/components/theme/theme-provider";
import {
  ACCENT_OPTIONS,
  FONT_SIZE_OPTIONS,
  MODE_OPTIONS,
} from "@/lib/theme/preferences";
import { cn } from "cn";

export function AppearanceSettings({
  embedded = false,
}: {
  embedded?: boolean;
}) {
  const { preferences, setMode, setAccent, setFontSize, resetTheme, saving } =
    useThemePreferences();
  const { restartTour } = useProductTour();

  const chip = (active: boolean) =>
    cn(
      "rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition-colors",
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-[var(--brand-line)] bg-[var(--brand-surface-soft)] text-foreground hover:bg-[var(--muted)]"
    );

  return (
    <section className="space-y-3">
      {!embedded ? (
        <div className="flex items-end justify-between gap-3">
          <p className="macos-section-label !mb-0">Appearance</p>
          <span className="text-[11px] text-[var(--brand-text-soft)]">
            {saving ? "Saving…" : "Saved to account"}
          </span>
        </div>
      ) : saving ? (
        <p className="text-[11px] text-[var(--brand-text-soft)]">Saving…</p>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-[10px] border border-[var(--brand-line)] bg-[var(--brand-surface-soft)] p-3">
          <p className="text-[12px] font-semibold tracking-[-0.01em] text-foreground">
            Theme
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--brand-text-soft)]">
            Light, dark, or system
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {MODE_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setMode(option.id)}
                className={chip(preferences.mode === option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[10px] border border-[var(--brand-line)] bg-[var(--brand-surface-soft)] p-3">
          <p className="text-[12px] font-semibold tracking-[-0.01em] text-foreground">
            Font size
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--brand-text-soft)]">
            Scales the whole app UI
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {FONT_SIZE_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => setFontSize(option.id)}
                className={chip(preferences.fontSize === option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-[10px] border border-[var(--brand-line)] bg-[var(--brand-surface-soft)] p-3 sm:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="text-[12px] font-semibold tracking-[-0.01em] text-foreground">
                Accent
              </p>
              <p className="mt-0.5 text-[11px] text-[var(--brand-text-soft)]">
                Changes buttons and a light wash on chrome
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={restartTour}
              >
                Replay tour
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetTheme}
              >
                Reset
              </Button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {ACCENT_OPTIONS.map((option) => {
              const active = preferences.accent === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  title={option.hint}
                  onClick={() => setAccent(option.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-[8px] border px-2.5 py-2 text-left text-[12px] font-medium transition-colors",
                    active
                      ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary/30"
                      : "border-[var(--brand-line)] bg-[var(--card)] text-foreground hover:bg-[var(--muted)]"
                  )}
                >
                  <span
                    className="h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-black/10"
                    style={{ background: option.swatch }}
                  />
                  <span className="min-w-0 truncate">{option.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
