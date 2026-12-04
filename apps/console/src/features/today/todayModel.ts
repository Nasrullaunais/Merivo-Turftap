import {
  type Channel,
  CHANNELS,
  dayTimeAt,
  HOLDING_STATUSES,
  localTimeAt,
  openOn,
} from "@turftap/contract";
import type {
  BlockedTime,
  Booking,
  ClosedDate,
  Membership,
  Money,
  Resource,
  Summary,
  Venue,
} from "@turftap/contract/client";
import { addDays, instantInZone, onVenueClock, weekdayOf } from "@turftap/ui";

/** How far ahead a closed venue's next open day is looked for. */
export const OPEN_DAY_LOOKAHEAD = 14;
const DAYS_PER_WEEK = 7;
const MINUTE_MS = 60_000;
const MINUTES_PER_DAY = 24 * 60;
const PERCENT = 100;

type HoldingStatus = (typeof HOLDING_STATUSES)[number];
const holdsStatus = (status: string): status is HoldingStatus =>
  (HOLDING_STATUSES as readonly string[]).includes(status);
export const holds = (booking: Booking): booking is Booking & { status: HoldingStatus } =>
  holdsStatus(booking.status);

const at = (instant: string) => Date.parse(instant);

/** The instant `minute` minutes into a venue's date; 1500 is 01:00 the next morning. */
function instantOf(date: string, minute: number, timeZone: string) {
  const days = Math.floor(minute / MINUTES_PER_DAY);
  return instantInZone(addDays(date, days), localTimeAt(minute % MINUTES_PER_DAY), timeZone);
}

type Window = { startsAt: Date; endsAt: Date };

/** The day a venue's cards are about: today while it is open or opens later, else its next open day. */
export type VenueDay = {
  venue: Venue;
  today: string;
  isOpen: boolean;
  /** When a venue shown today opens again: later today, after a break. */
  reopensAt?: Date;
  /**
   * The day shown: its Open Stretches on its own clock (D-112), the first opening, the last
   * closing (perhaps after midnight) and those two as times. Missing when nothing opens soon.
   */
  shown?: {
    date: string;
    open: Window[];
    opensAt: Date;
    closesAt: Date;
    hours: { opens: string; closes: string };
  };
};

export function venueDay(venue: Venue, closedDates: ClosedDate[], now: Date): VenueDay {
  const today = onVenueClock(now, venue.timeZone).date;
  const closed = new Set(
    closedDates.filter((each) => each.venueId === venue.id).map((each) => each.date),
  );
  const dayOf = (date: string): VenueDay["shown"] => {
    if (closed.has(date)) return undefined;
    const lastMinute = closed.has(addDays(date, 1)) ? MINUTES_PER_DAY : Infinity;
    const spans = openOn(venue.openingHours, weekdayOf(date))
      .map((span) => ({ ...span, end: Math.min(span.end, lastMinute) }))
      .filter((span) => span.end > span.start);
    if (spans.length === 0) return undefined;
    return {
      date,
      open: spans.map((span) => ({
        startsAt: instantOf(date, span.start, venue.timeZone),
        endsAt: instantOf(date, span.end, venue.timeZone),
      })),
      opensAt: instantOf(date, spans[0]!.start, venue.timeZone),
      closesAt: instantOf(date, spans.at(-1)!.end, venue.timeZone),
      hours: { opens: dayTimeAt(spans[0]!.start), closes: dayTimeAt(spans.at(-1)!.end) },
    };
  };

  const shownToday = dayOf(today);
  if (shownToday && now < shownToday.closesAt) {
    const isOpen = shownToday.open.some((span) => span.startsAt <= now && now < span.endsAt);
    const reopensAt = isOpen
      ? undefined
      : shownToday.open.find((span) => span.startsAt > now)?.startsAt;
    return { venue, today, isOpen, reopensAt, shown: shownToday };
  }
  for (let ahead = 1; ahead <= OPEN_DAY_LOOKAHEAD; ahead++) {
    const shown = dayOf(addDays(today, ahead));
    if (shown) return { venue, today, isOpen: false, shown };
  }
  return { venue, today, isOpen: false };
}

/** The instants from the start of today to the end of the shown day, for loading bookings. */
export function bookingRange({ venue, today, shown }: VenueDay) {
  const last = shown && shown.date > today ? shown.date : today;
  const dayEnd = instantInZone(addDays(last, 1), "00:00", venue.timeZone);
  const to = shown && shown.closesAt > dayEnd ? shown.closesAt : dayEnd;
  return {
    from: instantInZone(today, "00:00", venue.timeZone).toISOString(),
    to: to.toISOString(),
  };
}

export type Now =
  | { kind: "playing"; booking: Booking }
  | { kind: "blocked"; until: string }
  /** `until` is missing when it stays free until closing. */
  | { kind: "free"; until?: string }
  | { kind: "closed"; opensAt?: Date; opensOn?: string };

export type ResourceNow = {
  resource: Resource;
  now: Now;
  next?: Booking;
  /** Set when `next` is on a later day than today. */
  nextDay?: string;
};

/** TOD-03: who is on a resource now and who comes next, from the shown day's bookings. */
export function resourceNow(
  resource: Resource,
  day: VenueDay,
  bookings: Booking[],
  blocks: BlockedTime[],
  now: Date,
): ResourceNow {
  const time = now.getTime();
  const own = bookings
    .filter((booking) => booking.resourceId === resource.id && holds(booking))
    .sort((a, b) => at(a.startsAt) - at(b.startsAt));
  const { shown } = day;
  if (!shown) return { resource, now: { kind: "closed" } };

  const onShownDay = own.filter(
    (booking) => onVenueClock(booking.startsAt, day.venue.timeZone).date === shown.date,
  );
  if (!day.isOpen) {
    const later = shown.date > day.today ? shown.date : undefined;
    return {
      resource,
      now: { kind: "closed", opensAt: day.reopensAt ?? shown.opensAt, opensOn: later },
      next: onShownDay.find((booking) => at(booking.startsAt) >= time),
      nextDay: later,
    };
  }

  const playing = own.find((booking) => at(booking.startsAt) <= time && time < at(booking.endsAt));
  const after = playing ? at(playing.endsAt) : time;
  const next = onShownDay.find((booking) => at(booking.startsAt) >= after);
  if (playing) return { resource, now: { kind: "playing", booking: playing }, next };

  const ownBlocks = blocks.filter((block) => block.resourceId === resource.id);
  const blocked = ownBlocks.find((block) => at(block.startsAt) <= time && time < at(block.endsAt));
  if (blocked) return { resource, now: { kind: "blocked", until: blocked.endsAt }, next };

  const stretch = shown.open.find((span) => span.startsAt <= now && now < span.endsAt);
  const closes = (stretch?.endsAt ?? shown.closesAt).getTime();
  const nextBlock = ownBlocks.find((block) => at(block.startsAt) > time);
  const ends = [next?.startsAt, nextBlock?.startsAt]
    .filter((instant): instant is string => instant !== undefined && at(instant) < closes)
    .sort((a, b) => at(a) - at(b));
  // Free to the end of this stretch: a break or a later close comes after it.
  const stretchEnd =
    stretch && stretch !== shown.open.at(-1) ? stretch.endsAt.toISOString() : undefined;
  return { resource, now: { kind: "free", until: ends[0] ?? stretchEnd }, next };
}

/** A stretch of the shown day on a resource's timeline, as shares of its opening hours (0 to 1). */
export type DayPart =
  | { kind: "booking"; booking: Booking; from: number; to: number }
  | { kind: "blocked"; key: number; from: number; to: number }
  | { kind: "break"; key: number; from: number; to: number };

/** TOD-03: where the shown day's bookings and Blocked Times fall between opening and closing. */
export function dayParts(
  resource: Resource,
  day: VenueDay,
  bookings: Booking[],
  blocks: BlockedTime[],
): DayPart[] {
  const { shown } = day;
  if (!shown) return [];
  const opens = shown.opensAt.getTime();
  const length = shown.closesAt.getTime() - opens;
  const share = (instant: string) => Math.min(1, Math.max(0, (at(instant) - opens) / length));
  const within = (item: { startsAt: string; endsAt: string }) =>
    share(item.endsAt) > 0 && share(item.startsAt) < 1;
  const breaks = shown.open.slice(1).map((span, index) => ({
    kind: "break" as const,
    key: index,
    from: share(shown.open[index]!.endsAt.toISOString()),
    to: share(span.startsAt.toISOString()),
  }));
  return [
    ...breaks,
    ...bookings
      .filter((booking) => booking.resourceId === resource.id && holds(booking) && within(booking))
      .map((booking) => ({
        kind: "booking" as const,
        booking,
        from: share(booking.startsAt),
        to: share(booking.endsAt),
      })),
    ...blocks
      .filter((block) => block.resourceId === resource.id && within(block))
      .map((block) => ({
        kind: "blocked" as const,
        key: block.id,
        from: share(block.startsAt),
        to: share(block.endsAt),
      })),
  ];
}

/** How far through the shown day's opening hours `now` is, or nothing when that day isn't today. */
export function dayProgress(day: VenueDay, now: Date) {
  const { shown } = day;
  if (!shown || shown.date !== day.today) return undefined;
  const opens = shown.opensAt.getTime();
  return Math.min(1, Math.max(0, (now.getTime() - opens) / (shown.closesAt.getTime() - opens)));
}

export const minutesBetween = (from: Date | string, to: Date | string) =>
  Math.max(0, Math.round((new Date(to).getTime() - new Date(from).getTime()) / MINUTE_MS));

/** How far through a booking is, from 0 to 1. */
export function progressOf(booking: Booking, now: Date) {
  const length = at(booking.endsAt) - at(booking.startsAt);
  return length <= 0
    ? 1
    : Math.min(1, Math.max(0, (now.getTime() - at(booking.startsAt)) / length));
}

/** TOD-01: confirmed bookings starting today that still have a Balance, soonest first. */
export function balancesToday(bookings: Booking[], days: VenueDay[]) {
  const todayOf = new Map(days.map((day) => [day.venue.id, day]));
  return bookings
    .filter((booking) => {
      const day = todayOf.get(booking.venueId);
      return (
        day !== undefined &&
        booking.status === "CONFIRMED" &&
        booking.balance.amount > 0 &&
        onVenueClock(booking.startsAt, day.venue.timeZone).date === day.today
      );
    })
    .sort((a, b) => at(a.startsAt) - at(b.startsAt));
}

/** TOD-04: bookings on today's calendars: waiting for payment, for a check, or confirmed. */
export function bookingsToday(bookings: Booking[], days: VenueDay[]) {
  const todayOf = new Map(days.map((day) => [day.venue.id, day]));
  return bookings.filter((booking) => {
    const day = todayOf.get(booking.venueId);
    return (
      day !== undefined &&
      holds(booking) &&
      onVenueClock(booking.startsAt, day.venue.timeZone).date === day.today
    );
  }).length;
}

/** TOD-01: active memberships with a Balance, the ones owing longest first. */
export const membershipsOwing = (memberships: Membership[], venueIds: Set<number>) =>
  memberships
    .filter(
      (membership) =>
        membership.status === "ACTIVE" &&
        membership.balance.amount > 0 &&
        venueIds.has(membership.venueId),
    )
    .sort((a, b) => a.startsOn.localeCompare(b.startsOn) || a.id - b.id);

/** Monday of the week `date` is in, as in Summaries. */
export const mondayOf = (date: string) => addDays(date, 1 - weekdayOf(date));

/** The two weeks Today compares: last week's Monday to this week's Sunday. */
export function weeksAround(today: string) {
  const monday = mondayOf(today);
  return { from: addDays(monday, -DAYS_PER_WEEK), monday, to: addDays(monday, DAYS_PER_WEEK - 1) };
}

export type Change = { direction: "up" | "down" | "same"; percent: number };

/** The change from last week as a whole percent; none when last week had nothing to compare. */
export function changeFrom(last: number, current: number): Change | undefined {
  if (last === 0) return undefined;
  const percent = Math.round((Math.abs(current - last) / last) * PERCENT);
  if (percent === 0) return { direction: "same", percent };
  return { direction: current > last ? "up" : "down", percent };
}

export type DayBar = { date: string; value: number; isToday: boolean; isAhead: boolean };

export type WeekNumber = {
  /** This week up to today. */
  value: number;
  change?: Change;
  days: DayBar[];
};

export type Week = {
  moneyTaken: WeekNumber & { currency: Money["currency"] };
  fill: WeekNumber;
  memberships: WeekNumber;
  /** How full today is, from 0 to 100. */
  fillToday: number | undefined;
};

type FillTotals = { held: number; sellable: number };
const share = ({ held, sellable }: FillTotals) =>
  sellable === 0 ? 0 : Math.round((held / sellable) * PERCENT);

/**
 * TOD-04: this week so far against the same days of last week, so a Tuesday isn't measured
 * against a whole week. Rows come from `/v1/summaries` grouped by day.
 */
export function weekFrom(rows: Summary[], today: string): Week {
  const { from, monday } = weeksAround(today);
  const thisWeek = Array.from({ length: DAYS_PER_WEEK }, (_, day) => addDays(monday, day));
  const sameDayLastWeek = (date: string) => addDays(date, -DAYS_PER_WEEK);
  const soFar = thisWeek.filter((date) => date <= today);
  const lastSoFar = soFar.map(sameDayLastWeek);

  const money = new Map<string, number>();
  const fill = new Map<string, FillTotals>();
  const active = new Map<string, number>();
  let currency: Money["currency"] = "LKR";
  for (const row of rows) {
    const date = row.period ?? from;
    if (row.measure === "moneyTaken") {
      currency = row.amount.currency;
      money.set(date, (money.get(date) ?? 0) + row.amount.amount);
    } else if (row.measure === "fill") {
      const sum = fill.get(date) ?? { held: 0, sellable: 0 };
      fill.set(date, {
        held: sum.held + row.heldMinutes,
        sellable: sum.sellable + row.sellableMinutes,
      });
    } else if (row.measure === "memberships") {
      active.set(date, (active.get(date) ?? 0) + row.active);
    }
  }

  const bars = (valueOn: (date: string) => number) =>
    thisWeek.map((date) => ({
      date,
      value: valueOn(date),
      isToday: date === today,
      isAhead: date > today,
    }));
  const total = (dates: string[]) => dates.reduce((sum, date) => sum + (money.get(date) ?? 0), 0);
  const fillOf = (dates: string[]) =>
    share(
      dates.reduce<FillTotals>(
        (sum, date) => {
          const day = fill.get(date);
          return day ? { held: sum.held + day.held, sellable: sum.sellable + day.sellable } : sum;
        },
        { held: 0, sellable: 0 },
      ),
    );
  const fillLast = lastSoFar.some((date) => fill.has(date)) ? fillOf(lastSoFar) : 0;
  const activeToday = active.get(today) ?? 0;

  return {
    moneyTaken: {
      currency,
      value: total(soFar),
      change: changeFrom(total(lastSoFar), total(soFar)),
      days: bars((date) => money.get(date) ?? 0),
    },
    fill: {
      value: fillOf(soFar),
      change: changeFrom(fillLast, fillOf(soFar)),
      days: bars((date) => (fill.has(date) ? fillOf([date]) : 0)),
    },
    memberships: {
      value: activeToday,
      change: changeFrom(active.get(sameDayLastWeek(today)) ?? 0, activeToday),
      days: bars((date) => active.get(date) ?? 0),
    },
    fillToday: fill.has(today) ? fillOf([today]) : undefined,
  };
}

export type ChannelCount = { channel: Channel; count: number; percent: number };

/**
 * SUM-05: this week's held bookings per Channel, from `/v1/summaries` grouped by channel and
 * status. Every Channel the contract lists gets a row, in its order, even at zero.
 */
export function channelsFrom(rows: Summary[]): ChannelCount[] {
  const counts = new Map<Channel, number>();
  for (const row of rows)
    if (row.measure === "bookings" && row.channel && row.status && holdsStatus(row.status))
      counts.set(row.channel, (counts.get(row.channel) ?? 0) + row.count);
  const total = [...counts.values()].reduce((sum, count) => sum + count, 0);
  return CHANNELS.map((channel) => {
    const count = counts.get(channel) ?? 0;
    return { channel, count, percent: total === 0 ? 0 : Math.round((count / total) * PERCENT) };
  });
}
