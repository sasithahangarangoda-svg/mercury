import { NextRequest, NextResponse } from "next/server";
import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { prisma } from "@/lib/prisma";
import { runDailyReminders } from "@/lib/reminders/run-daily";
import {
  CRON_POLL_WINDOW_MINUTES,
  DEFAULT_SEND_TIME_LOCAL,
  DEFAULT_TIMEZONE,
  isSendTimeDue,
} from "@/lib/reminders/cron";

/**
 * Poller-friendly cron (cron-job.org every 15 min).
 * Sends only when Asia/Colombo time is within the Settings send window.
 *
 * Auth: Authorization Bearer CRON_SECRET  OR  ?secret=CRON_SECRET
 * Force same-day re-run (skips time check): ?force=1
 */
export async function handlePaymentReminderCron(request: NextRequest) {
  const authHeader = request.headers.get("authorization");
  const secretParam = request.nextUrl.searchParams.get("secret");
  const cronSecret = process.env.CRON_SECRET;
  const force = request.nextUrl.searchParams.get("force") === "1";

  if (cronSecret) {
    const isBearer = authHeader === `Bearer ${cronSecret}`;
    const isManual = secretParam === cronSecret;
    if (!isBearer && !isManual) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  try {
    let schedules = await prisma.reminderSchedule.findMany({
      where: { isActive: true },
    });

    if (schedules.length === 0) {
      await prisma.reminderSchedule.updateMany({ data: { isActive: false } });
      const created = await prisma.reminderSchedule.create({
        data: {
          label: "Daily reminders",
          timeOfDay: DEFAULT_SEND_TIME_LOCAL,
          timezone: DEFAULT_TIMEZONE,
          isActive: true,
        },
      });
      schedules = [created];
    }

    const results = [];
    for (const s of schedules) {
      const tz = s.timezone || DEFAULT_TIMEZONE;
      const nowLocal = formatInTimeZone(new Date(), tz, "HH:mm");
      const todayLocal = formatInTimeZone(new Date(), tz, "yyyy-MM-dd");
      const timeOfDay = s.timeOfDay || DEFAULT_SEND_TIME_LOCAL;
      const scheduledFor = fromZonedTime(`${todayLocal}T${timeOfDay}:00`, tz);

      if (!force && !isSendTimeDue(nowLocal, timeOfDay)) {
        results.push({
          scheduleId: s.id,
          skipped: true as const,
          reason: "not due",
          nowLocal,
          preferred: timeOfDay,
          timezone: tz,
          windowMinutes: CRON_POLL_WINDOW_MINUTES,
        });
        continue;
      }

      const existing = await prisma.reminderRun.findUnique({
        where: { scheduledFor },
      });
      if (!force && existing?.status === "COMPLETED") {
        results.push({
          scheduleId: s.id,
          skipped: true as const,
          reason: "Already completed today",
          preferred: timeOfDay,
        });
        continue;
      }

      results.push({
        scheduleId: s.id,
        preferred: timeOfDay,
        nowLocal,
        ...(await runDailyReminders(scheduledFor)),
      });
    }

    return NextResponse.json({
      ok: true,
      poller: "cron-job.org",
      results,
    });
  } catch (error) {
    console.error("Payment reminder cron error:", error);
    return NextResponse.json(
      { error: "Failed to run payment reminders" },
      { status: 500 }
    );
  }
}
