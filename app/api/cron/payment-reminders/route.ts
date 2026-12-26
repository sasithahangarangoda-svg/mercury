import { NextRequest } from "next/server";
import { handlePaymentReminderCron } from "@/lib/reminders/handle-cron";

/**
 * GET /api/cron/payment-reminders
 *
 * Intended for cron-job.org every 15 minutes (Asia/Colombo).
 * Sends only when Settings send time is due; skips otherwise.
 *
 * URL: https://YOUR_DOMAIN/api/cron/payment-reminders?secret=CRON_SECRET
 * Force: ?secret=…&force=1
 */
export async function GET(request: NextRequest) {
  return handlePaymentReminderCron(request);
}

export const POST = GET;
