import { dayTimeAt, openOn, type OpenStretch } from "@turftap/contract";
import { onVenueClock, weekdayOf } from "@turftap/ui";

/** Whether the venue is open at `now` on its own clock, and when that changes today. */
export type OpenNow =
  { kind: "open"; closes: string } | { kind: "opensLater"; opens: string } | { kind: "closed" };

/** D-112: today's hours on today's clock, a late close past midnight included ("02:00"). */
export function openNow(hours: readonly OpenStretch[], timeZone: string, now: number): OpenNow {
  const { date, minute } = onVenueClock(new Date(now), timeZone);
  const today = openOn([...hours], weekdayOf(date));
  const current = today.find((span) => span.start <= minute && minute < span.end);
  if (current) return { kind: "open", closes: dayTimeAt(current.end) };
  const later = today.find((span) => span.start > minute);
  return later ? { kind: "opensLater", opens: dayTimeAt(later.start) } : { kind: "closed" };
}
