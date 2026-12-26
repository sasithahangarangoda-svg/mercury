import { cn } from "cn";

export type EmptyStateProps = {
  title: string;
  description?: string;
  className?: string;
};

export function EmptyState({ title, description, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "macos-group flex flex-col items-center justify-center px-6 py-10 text-center",
        className
      )}
    >
      <p className="text-[15px] font-semibold tracking-[-0.02em] text-foreground">
        {title}
      </p>
      {description ? (
        <p className="mt-1.5 max-w-sm text-[13px] text-[var(--brand-text-soft)]">
          {description}
        </p>
      ) : null}
    </div>
  );
}
