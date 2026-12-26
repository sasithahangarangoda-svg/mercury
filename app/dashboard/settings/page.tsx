import { AppShell } from "@/components/app/app-shell";
import { SettingsForm } from "@/components/settings/settings-form";

export default function SettingsPage() {
  return (
    <AppShell
      title="Settings"
      description="Schedule, payment, and appearance — one page"
    >
      <SettingsForm />
    </AppShell>
  );
}
