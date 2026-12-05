import { useQueries } from "@tanstack/react-query";
import type { ResourceType } from "@turftap/contract";
import { listAvailabilityOptions } from "@turftap/contract/client/react-query";
import { onVenueClock } from "@turftap/ui";

import { useNow } from "../../lib/time/useNow";

const RECHECK_MS = 60_000;
const MINUTES_PER_HOUR = 60;

const timeOfDay = (minute: number) =>
  `${String(Math.floor(minute / MINUTES_PER_HOUR)).padStart(2, "0")}:${String(minute % MINUTES_PER_HOUR).padStart(2, "0")}`;

export type FreeNext = { type: ResourceType; resourceId: number; startsAt: string; more: number };

/** For each sport, the next time still free today anywhere, and how many more there are. */
export function useFreeNext(types: readonly ResourceType[], timeZone: string | undefined) {
  const now = useNow(RECHECK_MS);
  const clock = timeZone ? onVenueClock(new Date(now), timeZone) : undefined;
  return useQueries({
    queries: types.map((type) => ({
      ...listAvailabilityOptions({
        query: {
          date: clock?.date ?? "",
          type,
          free: "true",
          from: timeOfDay(clock?.minute ?? 0),
          size: 1,
          sort: "startsAt,asc",
        },
      }),
      enabled: clock !== undefined,
    })),
    combine: (replies) => {
      if (replies.some((reply) => !reply.data)) return undefined;
      return replies.flatMap((reply, index): FreeNext[] => {
        const page = reply.data!.data;
        const first = page.content[0];
        return first
          ? [
              {
                type: types[index]!,
                resourceId: first.resourceId,
                startsAt: first.startsAt,
                more: page.totalElements - 1,
              },
            ]
          : [];
      });
    },
  });
}
