export const DEFAULT_SEND_TIME_LOCAL = "09:00";
export const DEFAULT_TIMEZONE = "Asia/Colombo";
/** cron-job.org should poll at least this often (minutes). */
export const CRON_POLL_WINDOW_MINUTES = 15;

export function parseHhMmToMinutes(value: string): number | null {
  const [hStr, mStr] = value.split(":");
  const h = parseInt(hStr, 10);
  const m = parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

/**
 * True when local clock is inside [preferred, preferred + window).
 * With a every-15-minute poller, each Settings time is caught once per day.
 */
export function isSendTimeDue(
  nowHhMm: string,
  preferredHhMm: string,
  windowMinutes = CRON_POLL_WINDOW_MINUTES
): boolean {
  const now = parseHhMmToMinutes(nowHhMm);
  const preferred = parseHhMmToMinutes(preferredHhMm);
  if (now == null || preferred == null) return false;
  const diff = (now - preferred + 24 * 60) % (24 * 60);
  return diff < windowMinutes;
}

export function todayInTimezone(timezone = DEFAULT_TIMEZONE): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
