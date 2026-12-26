import { cn } from "cn";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";

export type InlineAlertVariant = "default" | "destructive";
export type InlineAlertProps = {
  title: string;
  description?: string;
  variant?: InlineAlertVariant;
  className?: string;
};

export function InlineAlert({
  title,
  description,
  variant = "default",
  className,
}: InlineAlertProps) {
  return (
    <Alert
      variant={variant}
      className={cn(
        "rounded-[10px] border text-[13px] shadow-none",
        variant === "destructive"
          ? "border-[#ffb4ae] bg-[var(--brand-soft-rose)]"
          : "border-[#b3d7ff] bg-[var(--brand-soft-blue)]",
        className
      )}
    >
      <AlertTitle>{title}</AlertTitle>
      {description ? <AlertDescription>{description}</AlertDescription> : null}
    </Alert>
  );
}
