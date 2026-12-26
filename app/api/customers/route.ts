import { NextResponse } from "next/server";

import { requireApiUser } from "@/lib/auth-api";
import { allocateCustomerCode } from "@/lib/customers/code";
import { prisma } from "@/lib/prisma";
import { createCustomerSchema } from "@/lib/validations/customer";

export async function GET(req: Request) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const pageRaw = Number(searchParams.get("page") ?? "1");
  const limitRaw = Number(searchParams.get("limit") ?? "20");
  const page = Number.isFinite(pageRaw) ? Math.max(1, Math.floor(pageRaw)) : 1;
  const limit = Number.isFinite(limitRaw)
    ? Math.min(Math.max(limitRaw, 1), 100)
    : 20;
  const skip = (page - 1) * limit;

  const where = q
    ? {
        OR: [
          { name: { contains: q, mode: "insensitive" as const } },
          { code: { contains: q.toUpperCase(), mode: "insensitive" as const } },
          { email: { contains: q, mode: "insensitive" as const } },
        ],
      }
    : undefined;

  const [total, customers] = await Promise.all([
    prisma.customer.count({ where }),
    prisma.customer.findMany({
      where,
      select: {
        id: true,
        code: true,
        name: true,
        isActive: true,
        contacts: {
          where: { isActive: true },
          select: {
            id: true,
            phoneNumber: true,
            label: true,
            optedIn: true,
            isPrimary: true,
          },
          take: 5,
          orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        },
        _count: { select: { invoices: { where: { status: "OPEN" } } } },
      },
      orderBy: { name: "asc" },
      skip,
      take: limit,
    }),
  ]);

  return NextResponse.json(
    { customers, total, page, limit },
    {
      headers: {
        "Cache-Control": "private, max-age=15, stale-while-revalidate=60",
      },
    }
  );
}

export async function POST(req: Request) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = createCustomerSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const c = parsed.data;
  const code = await allocateCustomerCode();
  const customer = await prisma.customer.create({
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
    },
    include: { contacts: true },
  });

  return NextResponse.json({ customer }, { status: 201 });
}
