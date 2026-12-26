import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");
  if (mode === "subscribe" && token === process.env.CRON_SECRET && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Forbidden" }, { status: 403 });
}

export async function POST(req: Request) {
  const body = await req.json();
  const changes = body?.entry?.[0]?.changes?.[0]?.value?.statuses ?? [];
  for (const st of changes) {
    const msgId = st.id as string | undefined;
    const status = st.status as string | undefined;
    if (!msgId || !status) continue;
    const mapped =
      status === "delivered"
        ? "DELIVERED"
        : status === "read"
          ? "READ"
          : status === "failed"
            ? "FAILED"
            : null;
    if (!mapped) continue;
    await prisma.reminderLog.updateMany({
      where: { whatsappMsgId: msgId },
      data: {
        status: mapped,
        deliveredAt: mapped === "DELIVERED" ? new Date() : undefined,
        readAt: mapped === "READ" ? new Date() : undefined,
        failureReason: status === "failed" ? JSON.stringify(st.errors ?? []) : undefined,
      },
    });
  }
  return NextResponse.json({ ok: true });
}