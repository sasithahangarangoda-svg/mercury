import { NextResponse } from "next/server";

import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";

function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function daysAgo(n: number) {
  const x = startOfDay();
  x.setDate(x.getDate() - n);
  return x;
}

function agingBucket(invoiceDate: Date, now = new Date()) {
  const days = Math.floor(
    (now.getTime() - invoiceDate.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (days <= 30) return "0-30";
  if (days <= 60) return "31-60";
  if (days <= 90) return "61-90";
  return "90+";
}

export async function GET() {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const today = startOfDay(now);
  const weekAgo = daysAgo(7);
  const monthAgo = daysAgo(30);

  const [openInvoices, settledInvoices, reminderLogs, customers] =
    await Promise.all([
      prisma.invoice.findMany({
        where: { status: "OPEN" },
        select: {
          id: true,
          amount: true,
          invoiceDate: true,
          customerId: true,
          customer: { select: { id: true, name: true, code: true } },
        },
      }),
      prisma.invoice.findMany({
        where: {
          status: "SETTLED",
          settledAt: { gte: monthAgo },
        },
        select: { amount: true, settledAt: true },
      }),
      prisma.reminderLog.findMany({
        where: { createdAt: { gte: monthAgo } },
        select: {
          status: true,
          totalAmount: true,
          sentAt: true,
          createdAt: true,
        },
      }),
      prisma.customer.count({ where: { isActive: true } }),
    ]);

  const outstanding = openInvoices.reduce((s, i) => s + Number(i.amount), 0);
  const openCount = openInvoices.length;
  const openCustomers = new Set(openInvoices.map((i) => i.customerId)).size;

  const aging = {
    "0-30": { count: 0, amount: 0 },
    "31-60": { count: 0, amount: 0 },
    "61-90": { count: 0, amount: 0 },
    "90+": { count: 0, amount: 0 },
  } as Record<string, { count: number; amount: number }>;

  for (const inv of openInvoices) {
    const key = agingBucket(inv.invoiceDate, now);
    aging[key].count += 1;
    aging[key].amount += Number(inv.amount);
  }

  const byCustomer = new Map<
    string,
    { id: string; name: string; code: string | null; amount: number; count: number }
  >();
  for (const inv of openInvoices) {
    const existing = byCustomer.get(inv.customerId);
    const amount = Number(inv.amount);
    if (existing) {
      existing.amount += amount;
      existing.count += 1;
    } else {
      byCustomer.set(inv.customerId, {
        id: inv.customer.id,
        name: inv.customer.name,
        code: inv.customer.code,
        amount,
        count: 1,
      });
    }
  }

  const topCustomers = [...byCustomer.values()]
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 8);

  const recovered30d = settledInvoices.reduce(
    (s, i) => s + Number(i.amount),
    0
  );

  const reminders = {
    sentToday: 0,
    failedToday: 0,
    sent7d: 0,
    failed7d: 0,
    sent30d: 0,
    failed30d: 0,
  };

  for (const log of reminderLogs) {
    const at = log.sentAt ?? log.createdAt;
    const isSent = log.status === "SENT";
    const isFailed = log.status === "FAILED";
    if (at >= monthAgo) {
      if (isSent) reminders.sent30d += 1;
      if (isFailed) reminders.failed30d += 1;
    }
    if (at >= weekAgo) {
      if (isSent) reminders.sent7d += 1;
      if (isFailed) reminders.failed7d += 1;
    }
    if (at >= today) {
      if (isSent) reminders.sentToday += 1;
      if (isFailed) reminders.failedToday += 1;
    }
  }

  return NextResponse.json({
    generatedAt: now.toISOString(),
    summary: {
      outstanding,
      openCount,
      openCustomers,
      activeCustomers: customers,
      recovered30d,
      settledCount30d: settledInvoices.length,
    },
    aging: [
      { bucket: "0-30", ...aging["0-30"] },
      { bucket: "31-60", ...aging["31-60"] },
      { bucket: "61-90", ...aging["61-90"] },
      { bucket: "90+", ...aging["90+"] },
    ],
    topCustomers,
    reminders,
  });
}
