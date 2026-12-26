import type { ReactNode } from "react";

import { cn } from "cn";

export type PageHeaderProps = {
  title?: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
};

/** Compact in-page section title. Prefer AppShell title/description for the window chrome. */
export function PageHeader({
  title,
  description,
  actions,
  className,
}: PageHeaderProps) {
  if (!title && !description && !actions) return null;

  return (
    <div
      className={cn(
        "mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        {title ? (
          <h2 className="text-[20px] font-semibold tracking-[-0.03em] text-foreground">
            {title}
          </h2>
        ) : null}
        {description ? (
          <p
            className={cn(
              "text-[13px] leading-snug text-[var(--brand-text-soft)]",
              title && "mt-0.5"
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {actions ? (
        <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      ) : null}
    </div>
  );
}
