import { useQuery } from "@tanstack/react-query";
import { HOLDING_STATUSES } from "@turftap/contract";
import { useState } from "react";
import {
  listBlockedTimesOptions,
  listBookingsOptions,
  listClosedDatesOptions,
} from "@turftap/contract/client/react-query";

const LIST_SIZE = 100;

/** Blocks that hadn't ended when the page opened. "Now" is fixed so the query key stays the same. */
export function useBlockedTimes(resourceId: number) {
  const [from] = useState(() => new Date().toISOString());
  return useQuery({
    ...listBlockedTimesOptions({ query: { resourceId, from, size: LIST_SIZE } }),
    select: (reply) => reply.data.content,
  });
}

/** Bookings that hold the resource's slots in a window: a Blocked Time may not cover them (VEN-07). */
export function useHeldBookings(resourceId: number, window?: { from: Date; to: Date }) {
  return useQuery({
    ...listBookingsOptions({
      query: {
        resourceId,
        from: window?.from.toISOString(),
        to: window?.to.toISOString(),
        size: LIST_SIZE,
      },
    }),
    enabled: window !== undefined,
    select: (reply) =>
      reply.data.content.filter((booking) =>
        (HOLDING_STATUSES as readonly string[]).includes(booking.status),
      ),
  });
}

/** The venue's Closed Dates from today: there is nothing to block on them. */
export function useClosedDays(venueId: number | undefined, from: string | undefined) {
  return useQuery({
    ...listClosedDatesOptions({ query: { venueId, from, size: LIST_SIZE } }),
    enabled: venueId !== undefined && from !== undefined,
    select: (reply) => new Set(reply.data.content.map((closed) => closed.date)),
  });
}
