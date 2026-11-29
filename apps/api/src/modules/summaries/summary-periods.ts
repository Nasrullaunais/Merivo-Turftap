import { addDays, weekdayOf } from "../../lib/time";

export type TimeUnit = "day" | "week" | "month";

/** One row's stretch of days. `period` is missing when not grouped by time. */
export type Group = { period?: string; first: string; last: string };

const MONTHS_PER_YEAR = 12;
const pad = (n: number) => String(n).padStart(2, "0");

/** The same day `months` later; a day that month doesn't have becomes its last day. */
export function addMonths(date: string, months: number) {
  const [year, month, day] = date.split("-").map(Number);
  const index = year! * MONTHS_PER_YEAR + month! - 1 + months;
  const [y, m] = [Math.floor(index / MONTHS_PER_YEAR), (index % MONTHS_PER_YEAR) + 1];
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${y}-${pad(m)}-${pad(Math.min(day!, daysInMonth))}`;
}

/** The first day of the day, week (from Monday) or month that `date` falls in. */
export function periodOf(date: string, unit: TimeUnit) {
  if (unit === "day") return date;
  if (unit === "week") return addDays(date, 1 - weekdayOf(date));
  return `${date.slice(0, 7)}-01`;
}

function lastDayOf(period: string, unit: TimeUnit) {
  if (unit === "day") return period;
  if (unit === "week") return addDays(period, 6);
  return addDays(addMonths(period, 1), -1);
}

/** The groups from `from` to `to`, each cut to that stretch; one group when not grouped by time. */
export function groupsBetween(from: string, to: string, unit: TimeUnit | undefined): Group[] {
  if (!unit) return [{ first: from, last: to }];
  const groups: Group[] = [];
  for (let period = periodOf(from, unit); period <= to;) {
    const last = lastDayOf(period, unit);
    groups.push({ period, first: period < from ? from : period, last: last > to ? to : last });
    period = addDays(last, 1);
  }
  return groups;
}

/** D-78: the day a group's one-moment numbers are measured on; none if the group hasn't begun. */
export function measuredOn({ first, last }: Group, today: string) {
  if (first > today) return undefined;
  return last < today ? last : today;
}

/** Every date from `from` to `to`, both included. */
export function datesBetween(from: string, to: string) {
  const dates: string[] = [];
  for (let date = from; date <= to; date = addDays(date, 1)) dates.push(date);
  return dates;
}
