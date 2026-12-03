import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import type { LiveEventType } from "@turftap/contract";
import { listEvents } from "@turftap/contract/client";
import { useEffect, useEffectEvent } from "react";

const RECONNECT_DELAY_MS = 5_000;
const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

/** The generated query names whose data each event makes stale. Every change adds to History. */
const STALE_AFTER: Record<LiveEventType, readonly string[]> = {
  "booking.changed": [
    "listBookings",
    "getBooking",
    "listAvailability",
    "listHistory",
    "listSummaries",
  ],
  "payment.changed": [
    "listPayments",
    "getPayment",
    "listBookings",
    "getBooking",
    "listMemberships",
    "getMembership",
    "listHistory",
    "listSummaries",
  ],
  "membership.changed": ["listMemberships", "getMembership", "listHistory", "listSummaries"],
  "check-in.changed": ["listCheckIns", "getCheckIn", "listHistory"],
};
const EVERY_LIVE_QUERY = [...new Set(Object.values(STALE_AFTER).flat())];

function refetch(queryClient: QueryClient, names: readonly string[]) {
  for (const name of names) void queryClient.invalidateQueries({ queryKey: [{ _id: name }] });
}

const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      resolve();
    });
  });

/**
 * BKG-05, PAY-07: keeps the tenant's bookings and payments fresh while the console is open.
 * After a dropped connection it reconnects, then refetches everything, as events may have been missed.
 * SIG-04: the API ends the stream when access changes; a refused reconnect stops and calls `onRefused`.
 */
export function useLiveUpdates(tenantId: number | undefined, onRefused: () => void) {
  const queryClient = useQueryClient();
  const refused = useEffectEvent(onRefused);
  useEffect(() => {
    if (tenantId === undefined) return;
    const controller = new AbortController();
    const { signal } = controller;
    void (async () => {
      for (let attempt = 0; !signal.aborted; attempt++) {
        let status: number | undefined;
        const { stream } = await listEvents({
          signal,
          sseMaxRetryAttempts: 1,
          fetch: async (request) => {
            const response = await globalThis.fetch(request);
            status = response.status;
            if (response.ok && attempt > 0) refetch(queryClient, EVERY_LIVE_QUERY);
            return response;
          },
        });
        for await (const event of stream) refetch(queryClient, STALE_AFTER[event.type]);
        if (status === UNAUTHORIZED || status === FORBIDDEN) return refused();
        await pause(RECONNECT_DELAY_MS, signal);
      }
    })();
    return () => controller.abort();
  }, [tenantId, queryClient]);
}
