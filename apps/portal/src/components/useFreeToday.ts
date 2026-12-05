import { useQueries } from "@tanstack/react-query";
import { MAX_PAGE_SIZE } from "@turftap/contract";
import type { Resource, Venue } from "@turftap/contract/client";
import { listAvailabilityOptions } from "@turftap/contract/client/react-query";
import { onVenueClock } from "@turftap/ui";

import { useNow } from "../lib/time/useNow";

const RECHECK_MS = 60_000;

/** One start time left today; free when any of the resources is free then. */
export type DaySlot = { startsAt: string; endsAt: string; free: boolean };

export type FreeToday =
  | { kind: "free"; from: string; count: number; day: DaySlot[] }
  | { kind: "full"; day: DaySlot[] }
  | { kind: "over" };

/** What is still free today across some of a venue's resources, from now on. */
export function useFreeToday(resources: readonly Resource[], venue: Venue) {
  const now = useNow(RECHECK_MS);
  const today = onVenueClock(new Date(now), venue.timeZone).date;
  return useQueries({
    queries: resources.map((resource) => ({
      ...listAvailabilityOptions({
        query: { resourceId: resource.id, date: today, size: MAX_PAGE_SIZE },
      }),
      // Only a hint on the band: when it fails it just doesn't show.
      meta: { silent: true },
    })),
    combine: (replies): FreeToday | undefined => {
      if (replies.some((reply) => !reply.data)) return undefined;
      const ahead = replies
        .flatMap((reply) => reply.data!.data.content)
        .filter((slot) => Date.parse(slot.startsAt) > now);
      const free = ahead
        .filter((slot) => slot.free)
        .map((slot) => slot.startsAt)
        .toSorted();
      const byStart = new Map<string, DaySlot>();
      for (const slot of ahead) {
        const seen = byStart.get(slot.startsAt);
        byStart.set(slot.startsAt, {
          startsAt: slot.startsAt,
          endsAt: seen && seen.endsAt > slot.endsAt ? seen.endsAt : slot.endsAt,
          free: slot.free || (seen?.free ?? false),
        });
      }
      const day = [...byStart.values()].toSorted((a, b) => a.startsAt.localeCompare(b.startsAt));
      if (free[0]) return { kind: "free", from: free[0], count: free.length, day };
      return ahead.length ? { kind: "full", day } : { kind: "over" };
    },
  });
}
