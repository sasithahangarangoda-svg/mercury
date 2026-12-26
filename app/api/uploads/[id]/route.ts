import { NextResponse } from "next/server";

import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { id } = await params;

  const batch = await prisma.uploadBatch.findUnique({
    where: { id },
    include: {
      rawRows: { orderBy: { rowIndex: "asc" } },
      settlementCandidates: {
        include: { invoice: { include: { customer: true } } },
      },
    },
  });
  if (!batch) {
    return NextResponse.json({ error: "Not Found" }, { status: 404 });
  }
  return NextResponse.json({ batch });
}
