import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import { contactSchema } from "@/lib/validations/contact";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id: customerId } = await params;
  const parsed = contactSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const contact = await prisma.customerContact.create({
    data: { customerId, ...parsed.data },
  });
  return NextResponse.json({ contact }, { status: 201 });
}