import { Spinner } from "@/components/ui/spinner";
import { cn } from "cn";

export type PageLoaderProps = {
  label?: string;
  className?: string;
};

export function PageLoader({
  label = "Loading…",
  className,
}: PageLoaderProps) {
  return (
    <div
      className={cn(
        "flex min-h-[40vh] w-full flex-col items-center justify-center gap-3 text-[13px] text-[var(--brand-text-soft)]",
        className
      )}
    >
      <Spinner className="size-6" />
      <p>{label}</p>
    </div>
  );
}
