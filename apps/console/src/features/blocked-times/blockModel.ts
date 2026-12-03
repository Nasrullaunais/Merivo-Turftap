import { localTimeAt, openOn, type OpenStretch } from "@turftap/contract";
import { addDays, instantInZone, weekdayOf } from "@turftap/ui";

export const MINUTES_PER_DAY = 1440;
const MS_PER_MINUTE = 60_000;

/** Minutes after midnight on the venue's clock. */
export type Span = { from: number; to: number };

/**
 * From a date's first opening to its last closing on its own clock (D-112), or nothing when it
 * doesn't open. A late close runs past 1440, into the next morning.
 */
export function openSpan(openingHours: OpenStretch[], date: string): Span | undefined {
  const spans = openOn(openingHours, weekdayOf(date));
  return spans.length > 0 ? { from: spans[0]!.start, to: spans.at(-1)!.end } : undefined;
}

/** Each Open Stretch on a date's own clock, so a break shows as closed. */
export const openParts = (openingHours: OpenStretch[], date: string): Span[] =>
  openOn(openingHours, weekdayOf(date)).map((span) => ({ from: span.start, to: span.end }));

/** The earliest opening and latest closing of the week, up to midnight, so every day shares one scale. */
export function weekSpan(openingHours: OpenStretch[]): Span {
  const spans = [1, 2, 3, 4, 5, 6, 7].flatMap((weekday) => openOn(openingHours, weekday));
  if (spans.length === 0) return { from: 0, to: MINUTES_PER_DAY };
  return {
    from: Math.min(...spans.map((span) => span.start)),
    to: Math.min(Math.max(...spans.map((span) => span.end)), MINUTES_PER_DAY),
  };
}

/** The instant a minute of a date shows on the venue's clock; 1500 is 01:00 the next morning. */
export const instantAt = (date: string, minute: number, timeZone: string) =>
  instantInZone(
    addDays(date, Math.floor(minute / MINUTES_PER_DAY)),
    localTimeAt(minute % MINUTES_PER_DAY),
    timeZone,
  );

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
