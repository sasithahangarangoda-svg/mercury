import { NextResponse } from "next/server";

import { requireApiUser } from "@/lib/auth-api";
import { analyzeImport, ImportFileError } from "@/lib/excel/parse-debtors";
import { readImportRequest } from "@/lib/excel/read-import-request";
import { prisma } from "@/lib/prisma";
import { findCustomerIdForRawText } from "@/lib/uploads/match-customer";

function asDecimalOrNull(value: number | undefined) {
  if (value == null || Number.isNaN(value)) return null;
  return value;
}

function asIntOrNull(value: number | undefined) {
  if (value == null || Number.isNaN(value)) return null;
  return Math.trunc(value);
}

export async function POST(req: Request) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { file, mapping, workbook } = await readImportRequest(req);
    const { rows: parsed, preview } = analyzeImport(workbook, mapping);

    // Without a confirmed mapping, import only when nothing was in doubt.
    if (
      preview.missing.length ||
      preview.totals.valid === 0 ||
      (!mapping && preview.reviewReasons.length)
    ) {
      throw new ImportFileError(preview.reviewReasons.join(" "));
    }

    await prisma.profile.upsert({
      where: { id: user.id },
      create: {
        id: user.id,
        email: user.email ?? `${user.id}@unknown.local`,
      },
      update: {
        email: user.email ?? undefined,
      },
    });

    const batch = await prisma.uploadBatch.create({
      data: {
        fileName: file.name,
        status: "PROCESSING",
        uploadedByUserId: user.id,
        totalRows: parsed.length,
        invalidRows: parsed.filter((r) => !r.isValid).length,
        rawRows: {
          create: parsed.map((r) => ({
            rowIndex: r.rowIndex,
            rawCustomerText: r.rawCustomerText || "",
            salesCategory: r.salesCategory,
            companyText: r.companyText,
            invoiceNumber: r.invoiceNumber,
            invoiceDate: r.invoiceDate,
            amount: asDecimalOrNull(r.amount),
            remarks: r.remarks,
            daysOverdue: asIntOrNull(r.daysOverdue),
            isValid: r.isValid,
            validationError: r.validationError,
          })),
        },
      },
      include: { rawRows: true },
    });

    let matched = 0;
    let unmatched = 0;

    for (const row of batch.rawRows) {
      if (!row.isValid) continue;
      const customerId = await findCustomerIdForRawText(row.rawCustomerText);
      if (customerId) {
        matched++;
        await prisma.uploadRow.update({
          where: { id: row.id },
          data: { isMatched: true, matchedCustomerId: customerId },
        });
      } else {
        unmatched++;
      }
    }

    const status =
      unmatched > 0 ? "PENDING_MATCH_REVIEW" : "PENDING_SETTLEMENT_REVIEW";

    await prisma.uploadBatch.update({
      where: { id: batch.id },
      data: { matchedRows: matched, unmatchedRows: unmatched, status },
    });

    return NextResponse.json({
      batchId: batch.id,
      matched,
      unmatched,
      status,
    });
  } catch (err) {
    if (err instanceof ImportFileError) {
      return NextResponse.json({ error: err.message }, { status: 422 });
    }
    console.error("POST /api/uploads", err);
    const message =
      err instanceof Error ? err.message : "Upload failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const batches = await prisma.uploadBatch.findMany({
    orderBy: { createdAt: "desc" },
    take: 20,
  });
  return NextResponse.json({ batches });
}
