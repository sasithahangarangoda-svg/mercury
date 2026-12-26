import Link from "next/link";
import {
  AlertTriangle,
  Banknote,
  FileSpreadsheet,
  Send,
  Upload,
  Users,
} from "lucide-react";

import { AppShell } from "@/components/app/app-shell";
import { requireUser } from "@/lib/auth";
import { formatRs } from "@/lib/money";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const user = await requireUser();

  const start = new Date();
  start.setHours(0, 0, 0, 0);

  const [outstanding, overdueCustomers, sentToday, failedToday] =
    await Promise.all([
      prisma.invoice.aggregate({
        where: { status: "OPEN" },
        _sum: { amount: true },
      }),
      prisma.invoice.findMany({
        where: { status: "OPEN" },
        distinct: ["customerId"],
        select: { customerId: true },
      }),
      prisma.reminderLog.count({
        where: { status: "SENT", sentAt: { gte: start } },
      }),
      prisma.reminderLog.count({
        where: { status: "FAILED", createdAt: { gte: start } },
      }),
    ]);

  const stats = [
    {
      label: "Outstanding",
      value: formatRs(Number(outstanding._sum.amount ?? 0)),
      icon: Banknote,
      iconTone: "blue" as const,
    },
    {
      label: "Open customers",
      value: String(overdueCustomers.length),
      icon: Users,
      iconTone: "green" as const,
    },
    {
      label: "Sent today",
      value: String(sentToday),
      icon: Send,
      iconTone: "teal" as const,
    },
    {
      label: "Failed today",
      value: String(failedToday),
      icon: AlertTriangle,
      iconTone: "rose" as const,
    },
  ] as const;

  const shortcuts = [
    {
      href: "/dashboard/uploads",
      label: "Upload sheet",
      sub: "Import Debtors Age Analysis",
      icon: Upload,
      tone: "blue" as const,
    },
    {
      href: "/dashboard/customers",
      label: "Customers",
      sub: "Contacts and reminder selection",
      icon: Users,
      tone: "green" as const,
    },
    {
      href: "/dashboard/invoices",
      label: "Open invoices",
      sub: "Include / exclude from WhatsApp",
      icon: FileSpreadsheet,
      tone: "amber" as const,
    },
  ];

  return (
    <AppShell title="Dashboard" description={user.email}>
      <div className="flex flex-1 flex-col gap-5">
        <section>
          <p className="macos-section-label">Today</p>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="macos-tile macos-stat"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="macos-stat-label">{stat.label}</span>
                    <span className="macos-icon-tile" data-tone={stat.iconTone}>
                      <Icon className="h-3 w-3" />
                    </span>
                  </div>
                  <p className="macos-stat-value">{stat.value}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid flex-1 gap-4 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <p className="macos-section-label">Quick actions</p>
            <div className="macos-group">
              {shortcuts.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="macos-row no-underline transition-colors hover:bg-[var(--brand-surface-soft)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="macos-icon-tile" data-tone={item.tone}>
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div className="macos-row-label">
                        <span className="macos-row-title">{item.label}</span>
                        <span className="macos-row-sub">{item.sub}</span>
                      </div>
                    </div>
                    <span className="text-[13px] text-primary">Open</span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div>
            <p className="macos-section-label">Reminders</p>
            <div className="macos-group">
              <div className="macos-row">
                <div className="macos-row-label">
                  <span className="macos-row-title">Daily schedule</span>
                  <span className="macos-row-sub">
                    cron-job.org every 15 min · Settings send time
                  </span>
                </div>
                <Link
                  href="/dashboard/settings"
                  className="text-[13px] font-medium text-primary no-underline"
                >
                  Edit
                </Link>
              </div>
              <div className="macos-row">
                <div className="macos-row-label">
                  <span className="macos-row-title">One-off send</span>
                  <span className="macos-row-sub">
                    Use customer → Send now
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
