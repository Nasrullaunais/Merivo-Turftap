import {
  type AvailabilityFilters,
  BOOKING_HORIZON_DAYS,
  CENTS_PER_RUPEE,
  dayMinuteOf,
  type MinuteSpan,
  minuteOfDay,
  type Money,
  openOn,
  type Page,
  type PriceRule,
  type Resource,
  type Slot,
  type Venue,
} from "@turftap/contract";

import type { AuthContext } from "../../lib/auth/context";
import { everyPage, pageOfList } from "../../lib/db";
import type { ListQuery } from "../../lib/resource";
import { addDays, instantAt, todayIn, weekdayOf } from "../../lib/time";
import * as blockedTimesService from "../venues/blocked-times.service";
import * as closedDatesService from "../venues/closed-dates.service";
import * as priceRulesService from "../venues/price-rules.service";
import * as resourcesService from "../venues/resources.service";
import * as venuesService from "../venues/venues.service";
import * as bookingsRepository from "./bookings.repository";

type AvailabilitySort = "startsAt";
type Window = { startsAt: Date; endsAt: Date };

const MINUTES_PER_DAY = 24 * 60;
const DAYS_PER_WEEK = 7;

/** Everything that decides which times one resource can be booked on one of the venue's dates. */
export type Day = {
  resourceId: number;
  date: string;
  timeZone: string;
  /** The resource and its venue are both active. */
  bookable: boolean;
  /** ADR 0015: minutes from the date's midnight; the last may run past the next midnight. */
  open: MinuteSpan[];
  slotMinutes: number;
  intervalMinutes: number;
  defaultPrice: Money;
  /** On the same clock as `open`, so a booking across midnight pays the next day's rules. */
  rules: { startMinute: number; endMinute: number; price: Money }[];
  /** Closed Dates a booking starting on `date` could run into: that date and the next. */
  closed: Window[];
  blocked: Window[];
  /** Bookings that hold their slots. */
  booked: Window[];
  /** D-06: customers book only up to the horizon; staff book any date. */
  limitedToHorizon: boolean;
};

/** With `movingBookingId`, that booking's own time counts as free (BKG-11). */
export async function loadDay(
  auth: AuthContext,
  resourceId: number,
  date: string,
  movingBookingId?: number,
): Promise<Day> {
  const resource = await resourcesService.get(auth, resourceId);
  const venue = await venuesService.get(auth, resource.venueId);
  const [day] = await daysOf(auth, [{ resource, venue }], date, movingBookingId);
  return day!;
}

const overlaps = (a: Window, b: Window) => a.startsAt < b.endsAt && a.endsAt > b.startsAt;
const byResource = <T extends { resourceId: number }>(rows: T[], resourceId: number) =>
  rows.filter((row) => row.resourceId === resourceId);

const wholeDayOf = (date: string, timeZone: string): Window => ({
  startsAt: instantAt(date, 0, timeZone),
  endsAt: instantAt(date, MINUTES_PER_DAY, timeZone),
});

/** The resource's rules on the date's clock: the night before's, its own and the next day's. */
function rulesOn(rules: PriceRule[], weekday: number): Day["rules"] {
  return [-1, 0, 1].flatMap((offset) => {
    const ruleDay = ((weekday - 1 + offset + DAYS_PER_WEEK) % DAYS_PER_WEEK) + 1;
    return rules
      .filter((rule) => rule.weekdays.includes(ruleDay))
      .map((rule) => ({
        startMinute: dayMinuteOf(rule.startTime) + offset * MINUTES_PER_DAY,
        endMinute: dayMinuteOf(rule.endTime, "end") + offset * MINUTES_PER_DAY,
        price: rule.price,
      }));
  });
}

/** One query per kind of data for all the resources together, however many there are. */
async function daysOf(
  auth: AuthContext,
  pairs: { resource: Resource; venue: Venue }[],
  date: string,
  movingBookingId?: number,
): Promise<Day[]> {
  if (pairs.length === 0) return [];
  const resources = pairs.map((pair) => pair.resource);
  const nextDate = addDays(date, 1);
  // A booking starting on `date` ends by the second midnight after it (`openOn`).
  const reachOf = (venue: Venue): Window => ({
    startsAt: instantAt(date, 0, venue.timeZone),
    endsAt: instantAt(nextDate, MINUTES_PER_DAY, venue.timeZone),
  });
  const reaches = pairs.map(({ venue }) => reachOf(venue));
  const everyReach = {
    startsAt: new Date(Math.min(...reaches.map((reach) => reach.startsAt.getTime()))),
    endsAt: new Date(Math.max(...reaches.map((reach) => reach.endsAt.getTime()))),
  };
  const resourceIds = resources.map((resource) => resource.id);
  const venues = [...new Map(pairs.map(({ venue }) => [venue.id, venue])).values()];
  const [rules, closedDates, blocks, bookings] = await Promise.all([
    priceRulesService.forResources(auth, resources),
    closedDatesService.closedOn(auth, venues, [date, nextDate]),
    blockedTimesService.overlappingAny(auth, resources, everyReach),
    bookingsRepository.listHolding(auth.tenantId, resourceIds, everyReach),
  ]);
  const othersBooked = bookings.filter((booking) => booking.id !== movingBookingId);
  const weekday = weekdayOf(date);
  return pairs.map(({ resource, venue }, index) => {
    const inReach = (taken: Window) => overlaps(taken, reaches[index]!);
    return {
      resourceId: resource.id,
      date,
      timeZone: venue.timeZone,
      bookable: resource.active && venue.active,
      open: openOn(venue.openingHours, weekday),
      slotMinutes: resource.slotMinutes,
      intervalMinutes: resource.startIntervalMinutes,
      defaultPrice: resource.price,
      rules: rulesOn(byResource(rules, resource.id), weekday),
      closed: closedDates
        .filter((closed) => closed.venueId === venue.id)
        .map((closed) => wholeDayOf(closed.date, venue.timeZone)),
      blocked: byResource(blocks, resource.id).filter(inReach),
      booked: byResource(othersBooked, resource.id).filter(inReach),
      limitedToHorizon: auth.actor !== "staff",
    };
  });
}

/**
 * D-05, D-20: on the clock every Start Interval from each opening, while `length` fits before
 * that stretch closes. Only starts on the day's own date (D-112).
 */
export function startMinutes(day: Day, length = day.slotMinutes): number[] {
  return day.open.flatMap(({ start: opens, end: closes }) => {
    const starts: number[] = [];
    const first = Math.ceil(opens / day.intervalMinutes) * day.intervalMinutes;
    for (
      let start = first;
      start < MINUTES_PER_DAY && start + length <= closes;
      start += day.intervalMinutes
    )
      starts.push(start);
    return starts;
  });
}

/** D-05: each Start Interval part costs its share of the slot price in force then. */
function priceOf(day: Day, start: number, end: number): Money {
  let centsTimesMinutes = 0;
  for (let part = start; part < end; part += day.intervalMinutes) {
    const rule = day.rules.find((r) => r.startMinute <= part && part < r.endMinute);
    centsTimesMinutes += (rule?.price ?? day.defaultPrice).amount * day.intervalMinutes;
  }
  const rupees = Math.round(centsTimesMinutes / day.slotMinutes / CENTS_PER_RUPEE);
  return { amount: rupees * CENTS_PER_RUPEE, currency: day.defaultPrice.currency };
}

/**
 * BKG-01: the time from `start` to `end` minutes into the day, its price, and whether it can
 * be booked. The free-slots list and booking both use this, so they never disagree.
 */
export function quote(day: Day, start: number, end: number, now = new Date()): Slot {
  const startsAt = instantAt(day.date, start, day.timeZone);
  const endsAt = instantAt(day.date, end, day.timeZone);
  const fits =
    startMinutes(day).includes(start) &&
    end > start &&
    (end - start) % day.slotMinutes === 0 &&
    day.open.some((span) => span.start <= start && end <= span.end);
  const lastBookableDate = addDays(todayIn(day.timeZone, now), BOOKING_HORIZON_DAYS);
  const free =
    fits &&
    day.bookable &&
    startsAt > now &&
    (!day.limitedToHorizon || day.date <= lastBookableDate) &&
    ![...day.closed, ...day.blocked, ...day.booked].some((taken) =>
      overlaps(taken, { startsAt, endsAt }),
    );
  return { resourceId: day.resourceId, startsAt, endsAt, price: priceOf(day, start, end), free };
}

/** With `resourceId`, that resource as before; otherwise every bookable one the caller may see. */
async function resourcesFor(
  auth: AuthContext,
  { resourceId, venueId, type }: AvailabilityFilters,
): Promise<{ resource: Resource; venue: Venue }[]> {
  if (resourceId !== undefined) {
    const resource = await resourcesService.get(auth, resourceId);
    const venue = await venuesService.get(auth, resource.venueId);
    const matches =
      (venueId === undefined || venueId === venue.id) &&
      (type === undefined || type === resource.type);
    return matches ? [{ resource, venue }] : [];
  }
  const [resources, venues] = await Promise.all([
    everyPage((page) => resourcesService.list(auth, { filters: { venueId, active: true }, page })),
    everyPage((page) => venuesService.list(auth, { filters: { active: true }, page })),
  ]);
  const openVenues = new Map(venues.map((venue) => [venue.id, venue]));
  return resources.flatMap((resource) => {
    const venue = openVenues.get(resource.venueId);
    return venue && (type === undefined || type === resource.type) ? [{ resource, venue }] : [];
  });
}

function slotsOf(day: Day, { slots = 1, from, to, free }: AvailabilityFilters, now: Date) {
  const length = slots * day.slotMinutes;
  const first = from === undefined ? 0 : minuteOfDay(from);
  const last = to === undefined ? MINUTES_PER_DAY : minuteOfDay(to);
  return startMinutes(day, length)
    .filter((start) => first <= start && start < last)
    .map((start) => quote(day, start, start + length, now))
    .filter((slot) => free === undefined || slot.free === free);
}

/** BKG-01: sorted by start, then resource, and paged over every resource at once. */
export async function list(
  auth: AuthContext,
  { filters, page }: ListQuery<AvailabilityFilters, AvailabilitySort>,
): Promise<Page<Slot>> {
  const now = new Date();
  const movingBookingId = auth.actor === "staff" ? filters.movingBookingId : undefined;
  const pairs = await resourcesFor(auth, filters);
  const days = await daysOf(auth, pairs, filters.date, movingBookingId);
  const slots = days
    .flatMap((day) => slotsOf(day, filters, now))
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime() || a.resourceId - b.resourceId);
  if (page.sort.direction === "desc") slots.reverse();
  return pageOfList(page, slots);
}
