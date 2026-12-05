import {
  type Currency,
  ENDING_SOON_DAYS,
  openOn,
  type SummaryGrouping,
  type SummaryMeasure,
  type Venue,
} from "@turftap/contract";

import type { AuthContext } from "../../lib/auth/context";
import { everyPage } from "../../lib/db";
import { addDays, daysWindow, instantAt, weekdayOf } from "../../lib/time";
import * as bookingsService from "../bookings/bookings.service";
import * as membershipsService from "../memberships/memberships.service";
import * as paymentsService from "../payments/payments.service";
import * as blockedTimesService from "../venues/blocked-times.service";
import * as closedDatesService from "../venues/closed-dates.service";
import * as resourcesService from "../venues/resources.service";
import { datesBetween, type Group, measuredOn } from "./summary-periods";

const MS_PER_MINUTE = 60 * 1000;
const MINUTES_PER_DAY = 24 * 60;

/** What a measure works on: one venue, the period, and the groups it is split into. */
export type Scope = {
  auth: AuthContext;
  venue: Venue;
  from: string;
  to: string;
  groups: Group[];
  /** The venue's today, and the instant it was asked. */
  today: string;
  now: Date;
  groupBy: ReadonlySet<SummaryGrouping>;
};

export type Keys = Record<string, string | number | null>;
export type Values = Record<string, number>;

/** One venue's share of a row, on one day. Values add up across days and venues. */
export type Part = { date: string; keys?: Keys; values: Values };

type Measure = {
  collect: (scope: Scope) => Promise<Part[]>;
  /** The reply's numbers, from the values added up over the row's group. */
  toRow: (values: Values, keys: Keys, groupBy: ReadonlySet<SummaryGrouping>) => object;
};

type Window = { startsAt: Date; endsAt: Date };

const minutesBetween = (start: Date, end: Date) =>
  (end.getTime() - start.getTime()) / MS_PER_MINUTE;

function overlapMinutes(a: Window, b: Window) {
  const start = a.startsAt > b.startsAt ? a.startsAt : b.startsAt;
  const end = a.endsAt < b.endsAt ? a.endsAt : b.endsAt;
  return end > start ? minutesBetween(start, end) : 0;
}

/** The parts of `open` no Blocked Time covers. */
function freeParts(open: Window, blocks: Window[]): Window[] {
  let free = [open];
  for (const block of blocks)
    free = free.flatMap((part) =>
      [
        {
          startsAt: part.startsAt,
          endsAt: block.startsAt < part.endsAt ? block.startsAt : part.endsAt,
        },
        {
          startsAt: block.endsAt > part.startsAt ? block.endsAt : part.startsAt,
          endsAt: part.endsAt,
        },
      ].filter((piece) => piece.endsAt > piece.startsAt),
    );
  return free;
}

/** SUM-02: each active resource's sellable and held minutes on each open day. */
async function fill({ auth, venue, from, to }: Scope): Promise<Part[]> {
  if (!venue.active) return [];
  const [resources, closed, holding] = await Promise.all([
    everyPage((page) =>
      resourcesService.list(auth, { filters: { venueId: venue.id, active: true }, page }),
    ),
    closedDatesService.datesBetween(auth, venue.id, from, to),
    bookingsService.holdingAtVenue(auth, venue.id, from, to),
  ]);
  const closedDates = new Set(closed);
  const window = daysWindow(from, to, venue.timeZone);
  const parts: Part[] = [];
  for (const resource of resources) {
    const blocks = await blockedTimesService.overlapping(auth, resource.id, window);
    const bookings = holding.filter((booking) => booking.resourceId === resource.id);
    let next = 0;
    for (const date of datesBetween(from, to)) {
      // D-112: each date counts the time it is open on its own calendar date.
      const open = openOn(venue.openingHours, weekdayOf(date)).map((span) => ({
        startsAt: instantAt(date, span.start, venue.timeZone),
        endsAt: instantAt(date, Math.min(span.end, MINUTES_PER_DAY), venue.timeZone),
      }));
      if (open.length === 0 || closedDates.has(date)) continue;
      const free = open.flatMap((span) => freeParts(span, blocks));
      while (next < bookings.length && bookings[next]!.endsAt <= open[0]!.startsAt) next++;
      let held = 0;
      for (let i = next; i < bookings.length && bookings[i]!.startsAt < open.at(-1)!.endsAt; i++)
        for (const part of free) held += overlapMinutes(part, bookings[i]!);
      const sellable = free.reduce(
        (sum, part) => sum + minutesBetween(part.startsAt, part.endsAt),
        0,
      );
      parts.push({
        date,
        keys: { resourceId: resource.id },
        values: { sellableMinutes: sellable, heldMinutes: held },
      });
    }
  }
  return parts;
}

/** SUM-03: starts on their first day; active and ending soon on each group's measuring day. */
async function memberships({ auth, venue, from, to, groups, today }: Scope): Promise<Part[]> {
  const rows = await membershipsService.overlapping(auth, venue.id, from, to);
  const parts: Part[] = rows
    .filter((row) => from <= row.startsOn && row.startsOn <= to)
    .map((row) => ({
      date: row.startsOn,
      keys: { planId: row.planId, channel: row.channel },
      values: { started: 1, renewed: row.renewed ? 1 : 0 },
    }));
  for (const group of groups) {
    const day = measuredOn(group, today);
    if (!day) continue;
    const soon = addDays(day, ENDING_SOON_DAYS);
    for (const row of rows)
      if (row.paid && row.startsOn <= day && day <= row.endsOn)
        parts.push({
          date: group.first,
          keys: { planId: row.planId, channel: row.channel },
          values: { active: 1, endingSoon: row.endsOn <= soon ? 1 : 0 },
        });
  }
  return parts;
}

/** SUM-04: checks on the day they were made; receipts waiting on each group's measuring day. */
async function receiptChecks(scope: Scope): Promise<Part[]> {
  const { auth, venue, from, to, groups, today, now, groupBy } = scope;
  const rows = await paymentsService.transfersDuring(auth, venue.id, from, to);
  const parts: Part[] = rows.flatMap((row) =>
    row.status !== "PENDING_CHECK" && row.decidedAt && from <= row.decidedOn && row.decidedOn <= to
      ? [
          {
            date: row.decidedOn,
            keys: { userId: row.decidedBy },
            values: {
              checked: 1,
              rejected: row.status === "REJECTED" ? 1 : 0,
              waitMinutes: minutesBetween(row.createdAt, row.decidedAt),
            },
          },
        ]
      : [],
  );
  if (groupBy.has("staff")) return parts;
  for (const group of groups) {
    const day = measuredOn(group, today);
    if (!day) continue;
    const at = day === today ? now : instantAt(addDays(day, 1), 0, venue.timeZone);
    const waiting = rows.filter(
      (row) =>
        row.createdAt < at &&
        (row.status === "PENDING_CHECK" || (row.decidedAt !== null && row.decidedAt > at)),
    ).length;
    parts.push({ date: group.first, values: { waiting } });
  }
  return parts;
}

/** D-67: the menu of summary numbers. A new measure is one entry here plus its contract schema. */
export const MEASURES: Record<SummaryMeasure, Measure> = {
  moneyTaken: {
    collect: async ({ auth, venue, from, to }) =>
      (await paymentsService.takenPerDay(auth, venue.id, from, to)).map((row) => ({
        date: row.date,
        keys: { kind: row.kind, currency: row.currency },
        values: { cents: row.cents },
      })),
    toRow: ({ cents = 0 }, { currency }) => ({
      amount: { amount: cents, currency: currency as Currency },
    }),
  },
  bookings: {
    collect: async ({ auth, venue, from, to }) =>
      (await bookingsService.countPerDay(auth, venue.id, from, to)).map((row) => ({
        date: row.date,
        keys: { status: row.status, resourceId: row.resourceId, channel: row.channel },
        values: { count: row.count },
      })),
    toRow: ({ count = 0 }) => ({ count }),
  },
  fill: {
    collect: fill,
    toRow: ({ sellableMinutes = 0, heldMinutes = 0 }) => ({
      sellableMinutes: Math.round(sellableMinutes),
      heldMinutes: Math.round(heldMinutes),
    }),
  },
  memberships: {
    collect: memberships,
    toRow: ({ active = 0, endingSoon = 0, started = 0, renewed = 0 }) => ({
      active,
      endingSoon,
      started,
      renewed,
    }),
  },
  receiptChecks: {
    collect: receiptChecks,
    toRow: ({ checked = 0, rejected = 0, waitMinutes = 0, waiting = 0 }, _keys, groupBy) => ({
      checked,
      rejected,
      averageWaitMinutes: checked ? Math.round(waitMinutes / checked) : null,
      waiting: groupBy.has("staff") ? null : waiting,
    }),
  },
};
