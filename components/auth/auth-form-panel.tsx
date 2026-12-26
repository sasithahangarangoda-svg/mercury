import { LoginForm } from "@/components/auth/login-form";

type AuthFormPanelProps = {
  title?: string;
  subtitle?: string;
};

export function AuthFormPanel({
  title = "Welcome back",
  subtitle = "Sign in to continue.",
}: AuthFormPanelProps) {
  return (
    <section className="auth-form">
      <div className="auth-form-stack">
        <div className="auth-form-header">
          <h2 className="auth-form-title">{title}</h2>
          {subtitle ? <p className="auth-form-sub">{subtitle}</p> : null}
        </div>

        <LoginForm />
      </div>
    </section>
  );
}
