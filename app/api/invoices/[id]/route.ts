import { NextResponse } from "next/server";

import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import { updateInvoiceSchema } from "@/lib/validations/invoice";

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const parsed = updateInvoiceSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const existing = await prisma.invoice.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  if (existing.status !== "OPEN") {
    return NextResponse.json(
      { error: "Only open invoices can be edited" },
      { status: 400 }
    );
  }

  const invoice = await prisma.invoice.update({
    where: { id },
    data: parsed.data,
  });

  return NextResponse.json({ invoice });
}
