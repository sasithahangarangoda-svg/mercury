import { prisma } from "@/lib/prisma";
import { normalizeCustomerText } from "@/lib/uploads/normalize";

export async function commitUploadBatch(batchId: string, userId?: string) {
  const batch = await prisma.uploadBatch.findUniqueOrThrow({
    where: { id: batchId },
    include: { rawRows: true },
  });

  const matchedRows = batch.rawRows.filter(
    (r) => r.isValid && r.isMatched && r.matchedCustomerId && r.invoiceNumber && r.invoiceDate && r.amount != null
  );

  const seenInvoiceKeys = new Set<string>();

  for (const row of matchedRows) {
    const customerId = row.matchedCustomerId!;
    const invoiceNumber = row.invoiceNumber!;
    seenInvoiceKeys.add(`${customerId}::${invoiceNumber}`);

    let billingEntityId: string | undefined;
    if (row.companyText) {
      const be = await prisma.billingEntity.upsert({
        where: { name: row.companyText.trim() },
        create: { name: row.companyText.trim() },
        update: {},
      });
      billingEntityId = be.id;
    }

    let salesCategoryId: string | undefined;
    if (row.salesCategory) {
      const sc = await prisma.salesCategory.upsert({
        where: { name: row.salesCategory.trim() },
        create: { name: row.salesCategory.trim() },
        update: {},
      });
      salesCategoryId = sc.id;
    }

    const existing = await prisma.invoice.findUnique({
      where: {
        customerId_invoiceNumber: { customerId, invoiceNumber },
      },
    });

    if (existing) {
      // sticky includeInReminder — do NOT reset
      await prisma.invoice.update({
        where: { id: existing.id },
        data: {
          amount: row.amount!,
          invoiceDate: row.invoiceDate!,
          remarks: row.remarks,
          billingEntityId,
          salesCategoryId,
          status: existing.status === "SETTLED" ? "SETTLED" : "OPEN",
        },
      });
      await prisma.uploadRow.update({
        where: { id: row.id },
        data: { matchedInvoiceId: existing.id },
      });
    } else {
      const created = await prisma.invoice.create({
        data: {
          customerId,
          invoiceNumber,
          invoiceDate: row.invoiceDate!,
          amount: row.amount!,
          remarks: row.remarks,
          billingEntityId,
          salesCategoryId,
          status: "OPEN",
          includeInReminder: true,
        },
      });
      await prisma.uploadRow.update({
        where: { id: row.id },
        data: { matchedInvoiceId: created.id },
      });
    }

    // ensure alias exists
    await prisma.customerAlias.upsert({
      where: { rawText: row.rawCustomerText },
      create: {
        rawText: row.rawCustomerText,
        normalized: normalizeCustomerText(row.rawCustomerText),
        customerId,
      },
      update: { customerId },
    });
  }

  // settlement candidates: previously OPEN invoices not in this batch
  const openInvoices = await prisma.invoice.findMany({
    where: { status: "OPEN" },
  });

  const candidates = openInvoices.filter(
    (inv) => !seenInvoiceKeys.has(`${inv.customerId}::${inv.invoiceNumber}`)
  );

  for (const inv of candidates) {
    await prisma.settlementReview.create({
      data: { uploadBatchId: batchId, invoiceId: inv.id },
    });
  }

  const status =
    candidates.length > 0 ? "PENDING_SETTLEMENT_REVIEW" : "COMPLETED";

  await prisma.uploadBatch.update({
    where: { id: batchId },
    data: {
      status,
      completedAt: status === "COMPLETED" ? new Date() : null,
    },
  });

  return { candidateCount: candidates.length, status };
}