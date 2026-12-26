"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthMessageDialog } from "@/components/auth/auth-message-dialog";
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("demo@mercury.local");
  const [password, setPassword] = useState("Mercury123!");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogType, setDialogType] = useState<"error" | "success">("error");
  const [dialogTitle, setDialogTitle] = useState("Login failed");
  const [dialogDescription, setDialogDescription] = useState(
    "Please check your email or password."
  );

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setDialogType("error");
        setDialogTitle("Login failed");
        setDialogDescription(data.error ?? "Please check your credentials.");
        setDialogOpen(true);
        throw new Error(data.error ?? "Login failed");
      }

      setDialogType("success");
      setDialogTitle("Signed in");
      setDialogDescription("Your session has been created successfully.");
      setDialogOpen(true);

      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <Label className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--auth-muted)]">
            Email
          </Label>
          <div className="flex items-center gap-3 rounded-xl border border-[var(--auth-line)] bg-[var(--auth-field)] px-3.5 py-2.5 transition-[border-color,box-shadow,background-color] duration-200 focus-within:border-[var(--auth-primary)]/50 focus-within:bg-white focus-within:ring-2 focus-within:ring-[rgba(59,130,246,0.15)]">
            <Mail className="h-4 w-4 shrink-0 text-[var(--auth-faint)]" />
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="h-9 border-0 bg-transparent px-0 text-sm text-[var(--auth-ink)] shadow-none placeholder:text-[var(--auth-faint)] focus-visible:ring-0"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label className="text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--auth-muted)]">
            Password
          </Label>
          <div className="flex items-center gap-3 rounded-xl border border-[var(--auth-line)] bg-[var(--auth-field)] px-3.5 py-2.5 transition-[border-color,box-shadow,background-color] duration-200 focus-within:border-[var(--auth-primary)]/50 focus-within:bg-white focus-within:ring-2 focus-within:ring-[rgba(59,130,246,0.15)]">
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-9 border-0 bg-transparent px-0 text-sm text-[var(--auth-ink)] shadow-none placeholder:text-[var(--auth-faint)] focus-visible:ring-0"
            />
          </div>
        </div>

        {error ? (
          <Alert variant="destructive" className="rounded-xl border-red-200 bg-red-50 text-red-700">
            <AlertTitle>Login error</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        ) : null}

        <Button
          type="submit"
          disabled={loading}
          className="mt-1 h-11 w-full rounded-xl bg-[var(--auth-primary)] text-sm font-medium text-[var(--auth-primary-fg)] shadow-none transition-opacity hover:opacity-90"
        >
          {loading ? "Signing in..." : "Sign in"}
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </form>

      <AuthMessageDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        type={dialogType}
        title={dialogTitle}
        description={dialogDescription}
      />
    </>
  );
}
