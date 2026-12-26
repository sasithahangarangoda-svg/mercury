import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const open = await prisma.invoice.findMany({ where: { status: "OPEN" } });
  const totalOutstanding = open.reduce((s, i) => s + Number(i.amount), 0);
  const overdueCustomers = new Set(open.map((i) => i.customerId)).size;

  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const sentToday = await prisma.reminderLog.count({
    where: { status: "SENT", sentAt: { gte: start } },
  });
  const failedToday = await prisma.reminderLog.count({
    where: { status: "FAILED", createdAt: { gte: start } },
  });

  return NextResponse.json({
    totalOutstanding,
    overdueCustomers,
    sentToday,
    failedToday,
  });
}