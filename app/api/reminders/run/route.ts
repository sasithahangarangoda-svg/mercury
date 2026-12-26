import { NextRequest } from "next/server";
import { handlePaymentReminderCron } from "@/lib/reminders/handle-cron";

/** Alias of /api/cron/payment-reminders (kept for older bookmarks). */
export async function GET(request: NextRequest) {
  return handlePaymentReminderCron(request);
}

export const POST = GET;
