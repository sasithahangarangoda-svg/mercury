import { NextResponse } from "next/server";
import { z } from "zod";

import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import { toE164PhoneNumber } from "@/lib/phone";

const updateContactSchema = z.object({
  label: z.string().trim().max(80).optional().nullable(),
  phoneNumber: z.string().trim().min(7).max(20).optional(),
  optedIn: z.boolean().optional(),
  isActive: z.boolean().optional(),
  isPrimary: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; contactId: string }> }
) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: customerId, contactId } = await params;
  const parsed = updateContactSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const data = { ...parsed.data };
  if (data.phoneNumber) {
    data.phoneNumber = toE164PhoneNumber(data.phoneNumber);
  }

  const contact = await prisma.customerContact.updateMany({
    where: { id: contactId, customerId },
    data,
  });
  if (contact.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.customerContact.findUnique({
    where: { id: contactId },
  });
  return NextResponse.json({ contact: updated });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string; contactId: string }> }
) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: customerId, contactId } = await params;
  const result = await prisma.customerContact.updateMany({
    where: { id: contactId, customerId },
    data: { isActive: false, optedIn: false },
  });
  if (result.count === 0) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
