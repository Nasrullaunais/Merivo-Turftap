import {
  DAY_STARTS_AT_MINUTE,
  dayTimeAt,
  type MinuteSpan,
  openOn,
  type OpenStretch,
  stretchesOf,
} from "@turftap/contract";
import type { Venue } from "@turftap/contract/client";
import { addDays, onVenueClock, weekdayOf } from "@turftap/ui";

const CLOSING_SOON_MINUTES = 60;
const LOOK_AHEAD_DAYS = 14;
const MINUTES_PER_DAY = 24 * 60;

type ClosedDay = { date: string; reason: string | null };

/** When it next opens: today later, tomorrow, or a few days on. */
export type NextOpening = { inDays: number; date: string; opens: string };

export type OpenState =
  | { kind: "open"; closes: string; closingSoon: boolean }
  | { kind: "closedDate"; reason: string | null; next?: NextOpening }
  | { kind: "closed"; next?: NextOpening };

/** D-112: open on the date's own clock, cut at midnight when the next date is closed. */
function openOnDate(venue: Pick<Venue, "openingHours">, date: string, closed: ClosedDay[]) {
  const isClosed = (day: string) => closed.some((each) => each.date === day);
  if (isClosed(date)) return [];
  const nextClosed = isClosed(addDays(date, 1));
  return openOn(venue.openingHours, weekdayOf(date))
    .map((span) => (nextClosed ? { ...span, end: Math.min(span.end, MINUTES_PER_DAY) } : span))
    .filter((span) => span.end > span.start);
}

/** Whether the venue is open right now on its own clock, and if not, when it opens next. */
export function openStateAt(
  now: Date,
  venue: Pick<Venue, "openingHours" | "timeZone">,
  closed: ClosedDay[] = [],
): OpenState {
  const clock = onVenueClock(now, venue.timeZone);
  const today = openOnDate(venue, clock.date, closed);
  const current = today.find((span) => span.start <= clock.minute && clock.minute < span.end);
  if (current)
    return {
      kind: "open",
      closes: dayTimeAt(current.end),
      closingSoon: current.end - clock.minute <= CLOSING_SOON_MINUTES,
    };

  const later = today.find((span) => span.start > clock.minute);
  let next: NextOpening | undefined = later && {
    inDays: 0,
    date: clock.date,
    opens: dayTimeAt(later.start),
  };
  for (let inDays = 1; !next && inDays <= LOOK_AHEAD_DAYS; inDays++) {
    const date = addDays(clock.date, inDays);
    const first = openOnDate(venue, date, closed)[0];
    if (first) next = { inDays, date, opens: dayTimeAt(first.start) };
  }
  const closedToday = closed.find((day) => day.date === clock.date);
  return closedToday
    ? { kind: "closedDate", reason: closedToday.reason, next }
    : { kind: "closed", next };
}

/** A weekday's Open Stretches as times: [["08:00", "12:00"], ["15:00", "23:00"]]. */
export const stretchTimes = (openingHours: OpenStretch[], weekday: number) =>
  stretchesOf(openingHours, weekday).map((span) => [dayTimeAt(span.start), dayTimeAt(span.end)]);

/** Where a stretch sits on a bar running from 04:00 to 04:00, as fractions of it. */
export const onDayBar = (span: MinuteSpan) => ({
  from: (span.start - DAY_STARTS_AT_MINUTE) / MINUTES_PER_DAY,
  to: (span.end - DAY_STARTS_AT_MINUTE) / MINUTES_PER_DAY,
});

/** Weekdays in a row with the same hours, so a week reads "Mon–Fri 06:00–22:00, Sat–Sun …". */
export type HoursGroup = { from: number; to: number; stretches: string[][] };

export function hoursGroups(openingHours: OpenStretch[]): HoursGroup[] {
  const groups: HoursGroup[] = [];
  for (let weekday = 1; weekday <= 7; weekday++) {
    const stretches = stretchTimes(openingHours, weekday);
    if (stretches.length === 0) continue;
    const last = groups.at(-1);
    if (last && last.to === weekday - 1 && String(last.stretches) === String(stretches))
      last.to = weekday;
    else groups.push({ from: weekday, to: weekday, stretches });
  }
  return groups;
}

/** What a venue still needs before customers can book it; photos only make it look better. */
export type StepKey = "resources" | "hours" | "payment";
export type ReadyKey = StepKey | "photos";

export type Readiness = Record<ReadyKey, boolean> & {
  /** The steps this venue needs: a gym sells memberships, so it needs no resources. */
  required: StepKey[];
  missing: StepKey[];
};

const ALL_STEPS: StepKey[] = ["resources", "hours", "payment"];

export function readinessOf(
  venue: Pick<Venue, "openingHours" | "payAtVenue" | "bankAccount" | "hasGym">,
  workingResources: number,
  photos: number,
): Readiness {
  const ready = {
    resources: workingResources > 0,
    hours: venue.openingHours.length > 0,
    payment: venue.payAtVenue || !!venue.bankAccount,
    photos: photos > 0,
  };
  const required = ALL_STEPS.filter((key) => key !== "resources" || !venue.hasGym);
  return { ...ready, required, missing: required.filter((key) => !ready[key]) };
}
