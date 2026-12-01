import { minuteOfDay, type OpeningHours } from "@turftap/contract";
import type { Venue } from "@turftap/contract/client";
import { addDays, onVenueClock, weekdayOf } from "@turftap/ui";

const CLOSING_SOON_MINUTES = 60;
const LOOK_AHEAD_DAYS = 14;

type ClosedDay = { date: string; reason: string | null };

/** When it next opens: today later, tomorrow, or a few days on. */
export type NextOpening = { inDays: number; date: string; opens: string };

export type OpenState =
  | { kind: "open"; closes: string; closingSoon: boolean }
  | { kind: "closedDate"; reason: string | null; next?: NextOpening }
  | { kind: "closed"; next?: NextOpening };

const hoursOn = (venue: Pick<Venue, "openingHours">, date: string, closed: ClosedDay[]) =>
  closed.some((day) => day.date === date)
    ? undefined
    : venue.openingHours.find((day) => day.weekday === weekdayOf(date));

/** Whether the venue is open right now on its own clock, and if not, when it opens next. */
export function openStateAt(
  now: Date,
  venue: Pick<Venue, "openingHours" | "timeZone">,
  closed: ClosedDay[] = [],
): OpenState {
  const clock = onVenueClock(now, venue.timeZone);
  const today = hoursOn(venue, clock.date, closed);
  if (today && clock.minute >= minuteOfDay(today.opens) && clock.minute < minuteOfDay(today.closes))
    return {
      kind: "open",
      closes: today.closes,
      closingSoon: minuteOfDay(today.closes) - clock.minute <= CLOSING_SOON_MINUTES,
    };

  let next: NextOpening | undefined;
  if (today && clock.minute < minuteOfDay(today.opens))
    next = { inDays: 0, date: clock.date, opens: today.opens };
  for (let inDays = 1; !next && inDays <= LOOK_AHEAD_DAYS; inDays++) {
    const date = addDays(clock.date, inDays);
    const hours = hoursOn(venue, date, closed);
    if (hours) next = { inDays, date, opens: hours.opens };
  }
  const closedToday = closed.find((day) => day.date === clock.date);
  return closedToday
    ? { kind: "closedDate", reason: closedToday.reason, next }
    : { kind: "closed", next };
}

/** Weekdays in a row with the same hours, so a week reads "Mon–Fri 06:00–22:00, Sat–Sun …". */
export type HoursGroup = { from: number; to: number; opens: string; closes: string };

export function hoursGroups(openingHours: OpeningHours[]): HoursGroup[] {
  const groups: HoursGroup[] = [];
  for (const day of [...openingHours].sort((a, b) => a.weekday - b.weekday)) {
    const last = groups.at(-1);
    if (
      last &&
      last.to === day.weekday - 1 &&
      last.opens === day.opens &&
      last.closes === day.closes
    )
      last.to = day.weekday;
    else groups.push({ from: day.weekday, to: day.weekday, opens: day.opens, closes: day.closes });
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
