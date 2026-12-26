import { NextResponse } from "next/server";
import {
  InvoiceStatus,
  Prisma,
} from "@/generated/prisma/client";

import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const statusParam = searchParams.get("status");
  const status: InvoiceStatus | undefined =
    statusParam === InvoiceStatus.OPEN || statusParam === InvoiceStatus.SETTLED
      ? statusParam
      : undefined;
  const q = searchParams.get("q")?.trim() ?? "";
  const pageRaw = Number(searchParams.get("page") ?? "1");
  const limitRaw = Number(searchParams.get("limit") ?? "20");
  const page = Number.isFinite(pageRaw) ? Math.max(1, Math.floor(pageRaw)) : 1;
  const limit = Number.isFinite(limitRaw)
    ? Math.min(Math.max(limitRaw, 1), 100)
    : 20;
  const skip = (page - 1) * limit;

  const filters: Prisma.InvoiceWhereInput[] = [];
  if (status) {
    filters.push({ status });
  }
  if (q) {
    filters.push({
      OR: [
        { invoiceNumber: { contains: q, mode: "insensitive" } },
        {
          customer: {
            name: { contains: q, mode: "insensitive" },
          },
        },
        {
          customer: {
            code: {
              contains: q.toUpperCase(),
              mode: "insensitive",
            },
          },
        },
      ],
    });
  }

  const where: Prisma.InvoiceWhereInput =
    filters.length > 0 ? { AND: filters } : {};

  const [total, invoices] = await Promise.all([
    prisma.invoice.count({ where }),
    prisma.invoice.findMany({
      where,
      select: {
        id: true,
        invoiceNumber: true,
        amount: true,
        status: true,
        includeInReminder: true,
        invoiceDate: true,
        customer: {
          select: { id: true, name: true, code: true },
        },
      },
      orderBy: { invoiceDate: "desc" },
      skip,
      take: limit,
    }),
  ]);

  return NextResponse.json(
    { invoices, total, page, limit },
    {
      headers: {
        "Cache-Control": "private, max-age=15, stale-while-revalidate=60",
      },
    }
  );
}
