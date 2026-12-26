"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type AuthMessageDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "error" | "success";
  title: string;
  description: string;
};

export function AuthMessageDialog({
  open,
  onOpenChange,
  type,
  title,
  description,
}: AuthMessageDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="sr-only">
            {description}
          </DialogDescription>
        </DialogHeader>

        <Alert
          variant={type === "error" ? "destructive" : "default"}
          className="border-0 bg-transparent p-0"
        >
          <AlertTitle className="text-base font-semibold">
            {type === "error" ? "Something went wrong" : "Success"}
          </AlertTitle>
          <AlertDescription className="mt-2 text-sm text-muted-foreground">
            {description}
          </AlertDescription>
        </Alert>
      </DialogContent>
    </Dialog>
  );
}