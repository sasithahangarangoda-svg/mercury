import { NextResponse } from "next/server";

import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import { settleInvoiceSchema } from "@/lib/validations/invoice";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const parsed = settleInvoiceSchema.safeParse(
    await req.json().catch(() => ({}))
  );
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const invoice = await prisma.invoice.update({
    where: { id },
    data: {
      status: "SETTLED",
      settledAt: new Date(),
      settledSource: "MANUAL",
      settledByUserId: user.id,
    },
  });

  await prisma.invoiceSettlementAudit.create({
    data: {
      invoiceId: id,
      userId: user.id,
      source: "MANUAL",
      reason: parsed.data.reason,
    },
  });

  return NextResponse.json({ invoice });
}