import { NextResponse } from "next/server";
import { z } from "zod";

import { requireApiUser } from "@/lib/auth-api";
import {
  allocateCustomerCode,
  resolveCustomerIdByRef,
} from "@/lib/customers/code";
import { prisma } from "@/lib/prisma";
import { normalizeCustomerText } from "@/lib/uploads/normalize";
import { createCustomerSchema } from "@/lib/validations/customer";

const bodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("link"),
    rawCustomerText: z.string(),
    customerCode: z.string().min(3),
  }),
  z.object({
    action: z.literal("create"),
    rawCustomerText: z.string(),
    customer: createCustomerSchema,
  }),
  z.object({
    action: z.literal("skip"),
    rawCustomerText: z.string(),
  }),
]);

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id: batchId } = await params;
  const parsed = bodySchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;

  if (data.action === "skip") {
    await prisma.uploadRow.updateMany({
      where: { uploadBatchId: batchId, rawCustomerText: data.rawCustomerText },
      data: { isMatched: false, matchedCustomerId: null },
    });
    return NextResponse.json({ ok: true });
  }

  let customerId = "";

  if (data.action === "create") {
    const c = data.customer;
    const code = await allocateCustomerCode();
    const created = await prisma.customer.create({
      data: {
        code,
        name: c.name,
        email: c.email || null,
        notes: c.notes,
        marketingPerson: c.marketingPerson,
        isActive: c.isActive ?? true,
        contacts: {
          create: c.contacts.map((ct) => ({
            label: ct.label,
            phoneNumber: ct.phoneNumber,
            optedIn: ct.optedIn ?? true,
            isActive: ct.isActive ?? true,
            isPrimary: ct.isPrimary ?? false,
          })),
        },
        aliases: {
          create: {
            rawText: data.rawCustomerText,
            normalized: normalizeCustomerText(data.rawCustomerText),
          },
        },
      },
    });
    customerId = created.id;
  }

  if (data.action === "link") {
    const resolved = await resolveCustomerIdByRef(data.customerCode);
    if (!resolved) {
      return NextResponse.json(
        { error: "Customer code not found" },
        { status: 404 }
      );
    }
    customerId = resolved;
    await prisma.customerAlias.upsert({
      where: { rawText: data.rawCustomerText },
      create: {
        rawText: data.rawCustomerText,
        normalized: normalizeCustomerText(data.rawCustomerText),
        customerId,
      },
      update: { customerId },
    });
  }

  await prisma.uploadRow.updateMany({
    where: {
      uploadBatchId: batchId,
      rawCustomerText: data.rawCustomerText,
      isValid: true,
    },
    data: { isMatched: true, matchedCustomerId: customerId },
  });

  const remaining = await prisma.uploadRow.count({
    where: {
      uploadBatchId: batchId,
      isValid: true,
      isMatched: false,
    },
  });

  if (remaining === 0) {
    await prisma.uploadBatch.update({
      where: { id: batchId },
      data: { status: "PENDING_SETTLEMENT_REVIEW", unmatchedRows: 0 },
    });
  } else {
    await prisma.uploadBatch.update({
      where: { id: batchId },
      data: { unmatchedRows: remaining },
    });
  }

  return NextResponse.json({ ok: true, remaining });
}
