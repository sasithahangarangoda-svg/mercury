import { AuthFormPanel } from "@/components/auth/auth-form-panel";
import { AuthVisualPanel } from "@/components/auth/auth-visual-panel";

export default function LoginPage() {
  return (
    <main className="auth-page">
      <AuthVisualPanel
        title="Client payment reminders"
        titleLine2="on WhatsApp."
        description="Follow up on outstanding invoices automatically."
        footer="Invoices · Follow-ups · Collections"
      />

      <AuthFormPanel />
    </main>
  );
}
