import { NextResponse } from "next/server";

import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import { includeInvoiceSchema } from "@/lib/validations/invoice";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const parsed = includeInvoiceSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const invoice = await prisma.invoice.update({
    where: { id },
    data: { includeInReminder: parsed.data.includeInReminder },
  });

  return NextResponse.json({ invoice });
}