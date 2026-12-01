import { localTimeAt, minuteOfDay, type OpeningHours } from "@turftap/contract";
import { addDays, instantInZone, weekdayOf } from "@turftap/ui";

export const MINUTES_PER_DAY = 1440;
const MS_PER_MINUTE = 60_000;

/** Minutes after midnight on the venue's clock. */
export type Span = { from: number; to: number };

/** When the venue is open on a date, or nothing when it doesn't open that weekday. */
export function openSpan(openingHours: OpeningHours[], date: string): Span | undefined {
  const hours = openingHours.find((day) => day.weekday === weekdayOf(date));
  return hours ? { from: minuteOfDay(hours.opens), to: minuteOfDay(hours.closes) } : undefined;
}

/** The earliest opening and latest closing of the week, so every day's bar shares one scale. */
export function weekSpan(openingHours: OpeningHours[]): Span {
  if (openingHours.length === 0) return { from: 0, to: MINUTES_PER_DAY };
  return {
    from: Math.min(...openingHours.map((day) => minuteOfDay(day.opens))),
    to: Math.max(...openingHours.map((day) => minuteOfDay(day.closes))),
  };
}

/** The instant a minute of a date shows on the venue's clock; minute 1440 is the next midnight. */
export const instantAt = (date: string, minute: number, timeZone: string) =>
  minute >= MINUTES_PER_DAY
    ? instantInZone(addDays(date, 1), "00:00", timeZone)
    : instantInZone(date, localTimeAt(minute), timeZone);

type Timed = { startsAt: string; endsAt: string };

/** The part of each window that falls on a date, in minutes of that day. */
export function partsOn<T extends Timed>(items: T[], date: string, timeZone: string) {
  const dayStart = instantAt(date, 0, timeZone).getTime();
  const dayEnd = instantAt(date, MINUTES_PER_DAY, timeZone).getTime();
  return items.flatMap((item) => {
    const [start, end] = [Date.parse(item.startsAt), Date.parse(item.endsAt)];
    if (end <= dayStart || start >= dayEnd) return [];
    return [
      {
        item,
        from: Math.round((Math.max(start, dayStart) - dayStart) / MS_PER_MINUTE),
        to: Math.round((Math.min(end, dayEnd) - dayStart) / MS_PER_MINUTE),
      },
    ];
  });
}

/** Windows that share any time with [from, to); back-to-back is fine (VEN-07). */
export const overlapping = <T extends Timed>(items: T[], from: Date, to: Date) =>
  items.filter(
    (item) => Date.parse(item.startsAt) < to.getTime() && from.getTime() < Date.parse(item.endsAt),
  );
