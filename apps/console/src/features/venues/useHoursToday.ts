import { DAY_STARTS_AT_MINUTE } from "@turftap/contract";
import { addDays, onVenueClock, weekdayOf } from "@turftap/ui";
import { useState } from "react";

/** The weekday whose hours are running now: before 04:00 it is still the night before (ADR 0015). */
export function useHoursToday(timeZone: string | undefined) {
  const [now] = useState(() => new Date());
  if (!timeZone) return undefined;
  const { date, minute } = onVenueClock(now, timeZone);
  return weekdayOf(minute < DAY_STARTS_AT_MINUTE ? addDays(date, -1) : date);
}
