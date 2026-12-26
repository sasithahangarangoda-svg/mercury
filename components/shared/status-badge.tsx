import { cn } from "cn";

export type StatusBadgeTone = "open" | "settled" | "pending" | "muted";

export type StatusBadgeProps = {
  label: string;
  tone?: StatusBadgeTone;
  className?: string;
};

const TONE_CLASS: Record<StatusBadgeTone, string> = {
  open: "bg-[var(--brand-soft-blue)] text-[#0055b3]",
  settled: "bg-[#e8f8ee] text-[#1b7f3a]",
  pending: "bg-[var(--brand-soft-orange)] text-[#9a5b00]",
  muted: "bg-[var(--brand-surface-soft)] text-[var(--brand-text-soft)]",
};

export function StatusBadge({
  label,
  tone = "muted",
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[5px] px-1.5 py-0.5 text-[11px] font-semibold tracking-[0.01em]",
        TONE_CLASS[tone],
        className
      )}
    >
      {label}
    </span>
  );
}
