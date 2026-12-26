import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth-api";
import { prisma } from "@/lib/prisma";
import { scheduleSchema } from "@/lib/validations/settings";

export async function POST(req: Request) {
  const user = await requireApiUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const parsed = scheduleSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  // replace active schedules with one for Phase 1 simplicity
  await prisma.reminderSchedule.updateMany({ data: { isActive: false } });
  const schedule = await prisma.reminderSchedule.create({ data: parsed.data });
  return NextResponse.json({ schedule }, { status: 201 });
}