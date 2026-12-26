import { NextResponse } from "next/server";

import { requireApiUser } from "@/lib/auth-api";
import { sendCustomerReminder } from "@/lib/reminders/send-customer";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await requireApiUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const result = await sendCustomerReminder(id);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Send failed";
    const status =
      message === "Customer not found"
        ? 404
        : message.includes("payment instructions") ||
            message.includes("No open") ||
            message.includes("No opted-in") ||
            message.includes("inactive")
          ? 400
          : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
