import { useQueries, useQuery } from "@tanstack/react-query";
import { MAX_PAGE_SIZE, type MyTenant } from "@turftap/contract";
import {
  listBlockedTimes,
  listBookings,
  listMemberships,
  type Venue,
} from "@turftap/contract/client";
import {
  getBookingOptions,
  getMembershipOptions,
  listBlockedTimesQueryKey,
  listBookingsQueryKey,
  listCheckInsOptions,
  listClosedDatesOptions,
  listMembershipsQueryKey,
  listPaymentsOptions,
  listResourcesOptions,
  listSummariesOptions,
  listVenuesOptions,
} from "@turftap/contract/client/react-query";
import { addDays, onVenueClock } from "@turftap/ui";
import { useEffect, useMemo, useState } from "react";

import { everyPage } from "../../lib/api/everyPage";
import { can } from "../../lib/tenant/activeTenant";
import {
  balancesToday,
  bookingRange,
  bookingsToday,
  channelsFrom,
  membershipsOwing,
  mondayOf,
  OPEN_DAY_LOOKAHEAD,
  dayParts,
  resourceNow,
  venueDay,
  weekFrom,
  weeksAround,
} from "./todayModel";

const TICK_MS = 30_000;
const PICKED_VENUE_KEY = "turftap.todayVenueId";

/** The time now, moving on every 30 seconds so bars fill and finished bookings move on. */
export function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), TICK_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** Open venues the person works at, and the one the venue pills narrowed Today to, remembered. */
export function useTodayVenues() {
  const venues = useQuery({
    ...listVenuesOptions({ query: { active: "true", size: MAX_PAGE_SIZE } }),
    select: (reply) => reply.data.content,
  });
  const [pickedId, setPickedId] = useState(() => {
    const stored = Number(localStorage.getItem(PICKED_VENUE_KEY));
    return Number.isInteger(stored) && stored > 0 ? stored : undefined;
  });
  const pick = (venueId: number | undefined) => {
    setPickedId(venueId);
    if (venueId === undefined) localStorage.removeItem(PICKED_VENUE_KEY);
    else localStorage.setItem(PICKED_VENUE_KEY, String(venueId));
  };
  const picked = venues.data?.find((venue) => venue.id === pickedId);
  return {
    all: venues.data,
    shown: picked ? [picked] : venues.data,
    picked,
    pick,
  };
}

function useClosedDates(venues: Venue[] | undefined, now: Date) {
  const today = venues?.[0] && onVenueClock(now, venues[0].timeZone).date;
  return useQuery({
    ...listClosedDatesOptions({
      query: {
        from: today ?? "",
        to: today ? addDays(today, OPEN_DAY_LOOKAHEAD + 1) : "",
        size: MAX_PAGE_SIZE,
      },
    }),
    enabled: today !== undefined,
    select: (reply) => reply.data.content,
  });
}

/** TOD-03: each venue's day, its resources and their bookings, now and next. */
export function useNowAndNext(
  venues: Venue[] | undefined,
  tenant: MyTenant | undefined,
  now: Date,
) {
  const canRead = can(tenant, "bookings:read");
  const closedDates = useClosedDates(venues, now);
  const resources = useQuery({
    ...listResourcesOptions({ query: { active: "true", size: MAX_PAGE_SIZE } }),
    enabled: canRead,
    select: (reply) => reply.data.content,
  });
  const days = useMemo(() => {
    if (venues?.length === 0) return [];
    if (!venues || !closedDates.data) return undefined;
    return venues.map((venue) => venueDay(venue, closedDates.data, now));
  }, [venues, closedDates.data, now]);

  const ranges = (days ?? []).map((day) => ({ venueId: day.venue.id, ...bookingRange(day) }));
  const bookings = useQueries({
    queries: ranges.map((query) => ({
      queryKey: listBookingsQueryKey({ query }),
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        everyPage(async (page) => {
          const { data } = await listBookings({
            query: { ...query, page, size: MAX_PAGE_SIZE },
            signal,
            throwOnError: true,
          });
          return data.data;
        }),
      enabled: canRead,
    })),
    combine: (results) =>
      results.every((result) => result.data)
        ? results.flatMap((result) => result.data!)
        : undefined,
  });

  const blockRange = ranges.length > 0 && {
    from: ranges.map((range) => range.from).sort()[0]!,
    to: ranges
      .map((range) => range.to)
      .sort()
      .at(-1)!,
  };
  const blocks = useQuery({
    queryKey: listBlockedTimesQueryKey({ query: blockRange || {} }),
    queryFn: ({ signal }) =>
      everyPage(async (page) => {
        const query = { ...(blockRange || {}), page, size: MAX_PAGE_SIZE };
        const { data } = await listBlockedTimes({ query, signal, throwOnError: true });
        return data.data;
      }),
    enabled: canRead && blockRange !== false,
  });

  const venueCards = useMemo(() => {
    if (!days || !bookings || !resources.data || !blocks.data) return undefined;
    return days.map((day) => ({
      day,
      resources: resources.data
        .filter((resource) => resource.venueId === day.venue.id)
        .map((resource) => ({
          ...resourceNow(resource, day, bookings, blocks.data, now),
          parts: dayParts(resource, day, bookings, blocks.data),
        })),
    }));
  }, [days, bookings, resources.data, blocks.data, now]);

  return {
    now,
    days,
    venueCards,
    resources: resources.data,
    balances: days && bookings ? balancesToday(bookings, days) : undefined,
    bookingCount: days && bookings ? bookingsToday(bookings, days) : undefined,
  };
}

/** PAY-07: receipts waiting for a check at the venues shown, oldest first. */
export function useReceiptsToCheck(venues: Venue[] | undefined, tenant: MyTenant | undefined) {
  const ids = new Set(venues?.map((venue) => venue.id));
  return useQuery({
    ...listPaymentsOptions({
      query: { status: "PENDING_CHECK", sort: "createdAt,asc", size: MAX_PAGE_SIZE },
    }),
    enabled: can(tenant, "payments:read"),
    select: (reply) => reply.data.content.filter((payment) => ids.has(payment.venueId)),
  });
}

/** Who a waiting receipt is from, and what it pays for. */
export function useReceiptFor(payment: { bookingId: number | null; membershipId: number | null }) {
  const booking = useQuery({
    ...getBookingOptions({ path: { id: payment.bookingId ?? 0 } }),
    enabled: payment.bookingId !== null,
    select: (reply) => reply.data,
  });
  const membership = useQuery({
    ...getMembershipOptions({ path: { id: payment.membershipId ?? 0 } }),
    enabled: payment.membershipId !== null,
    select: (reply) => reply.data,
  });
  return { booking: booking.data, membership: membership.data };
}

/** TOD-01: active memberships still owing money at the venues shown. */
export function useMembershipsOwing(venues: Venue[] | undefined, tenant: MyTenant | undefined) {
  const query = { status: "ACTIVE" as const };
  const memberships = useQuery({
    queryKey: listMembershipsQueryKey({ query }),
    queryFn: ({ signal }) =>
      everyPage(async (page) => {
        const { data } = await listMemberships({
          query: { ...query, page, size: MAX_PAGE_SIZE },
          signal,
          throwOnError: true,
        });
        return data.data;
      }),
    enabled: can(tenant, "memberships:read"),
  });
  const ids = new Set(venues?.map((venue) => venue.id));
  return memberships.data && venues ? membershipsOwing(memberships.data, ids) : undefined;
}

/** TOD-04: today's check-ins at the venues shown that have a gym; none without a gym. */
export function useCheckInCount(
  venues: Venue[] | undefined,
  tenant: MyTenant | undefined,
  now: Date,
) {
  const gyms = (venues ?? []).filter((venue) => venue.hasGym);
  return useQueries({
    queries: gyms.map((venue) => ({
      ...listCheckInsOptions({
        query: { venueId: venue.id, on: onVenueClock(now, venue.timeZone).date, size: 1 },
      }),
      enabled: can(tenant, "check-ins:read"),
    })),
    combine: (results) =>
      results.every((result) => result.data)
        ? results.reduce((sum, result) => sum + result.data!.data.totalElements, 0)
        : undefined,
  });
}

/**
 * TOD-04, SUM-05: this week against last, and where this week's bookings came from, from
 * Summaries for Owners and Managers only; Front Desk would be refused, so it is never asked.
 */
export function useWeek(
  venues: Venue[] | undefined,
  picked: Venue | undefined,
  tenant: MyTenant | undefined,
  now: Date,
) {
  const today = venues?.[0] && onVenueClock(now, venues[0].timeZone).date;
  const { from, to } = today ? weeksAround(today) : { from: "", to: "" };
  const withGym = venues?.some((venue) => venue.hasGym) ?? false;
  const measures = ["moneyTaken", "fill", ...(withGym ? ["memberships"] : [])].join(",");
  const enabled = today !== undefined && can(tenant, "summaries:read");
  const week = useQuery({
    ...listSummariesOptions({
      query: { measures, groupBy: "day", from, to, venueId: picked?.id, size: MAX_PAGE_SIZE },
    }),
    enabled,
    select: (reply) => reply.data.content,
  });
  const channels = useQuery({
    ...listSummariesOptions({
      query: {
        measures: "bookings",
        groupBy: "channel,status",
        from: today ? mondayOf(today) : "",
        to: today ?? "",
        venueId: picked?.id,
        size: MAX_PAGE_SIZE,
      },
    }),
    enabled,
    select: (reply) => channelsFrom(reply.data.content),
  });
  return {
    week: week.data && today ? weekFrom(week.data, today) : undefined,
    channels: channels.data,
    withGym,
  };
}
