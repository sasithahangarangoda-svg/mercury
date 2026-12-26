import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { SidebarNav } from "@/components/app/sidebar-nav";
import { TourProvider } from "@/components/tour/tour-provider";

export function AppShell({
  children,
  title = "Dashboard",
  description,
  actions,
}: {
  children: React.ReactNode;
  title?: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="app-shell-root">
      <SidebarProvider defaultOpen className="w-full min-h-svh">
        <TourProvider>
          <SidebarNav />

          <SidebarInset className="app-shell-main flex min-w-0 flex-col">
            <header className="macos-toolbar shrink-0">
              <SidebarTrigger className="md:hidden" />
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-0.5">
                <h1 className="truncate text-[15px] font-semibold tracking-[-0.02em] text-foreground">
                  {title}
                </h1>
                {description ? (
                  <p className="truncate text-[11px] text-[var(--brand-text-soft)]">
                    {description}
                  </p>
                ) : null}
              </div>
              {actions ? (
                <div className="flex shrink-0 items-center gap-2">{actions}</div>
              ) : null}
            </header>

            <div className="app-shell-content">
              <div className="page-frame">{children}</div>
            </div>
          </SidebarInset>
        </TourProvider>
      </SidebarProvider>
    </div>
  );
}
