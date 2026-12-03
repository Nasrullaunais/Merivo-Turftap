import { useQueries, useQueryClient } from "@tanstack/react-query";
import { MAX_PAGE_SIZE, type ResourceType } from "@turftap/contract";
import { listAvailability, type Resource, type Venue } from "@turftap/contract/client";
import { listAvailabilityQueryKey } from "@turftap/contract/client/react-query";

import { everyPage } from "../api/everyPage";
import { freeTimes, slotGroups } from "./freeTimes";

export type FreeTimesQuery = {
  type: ResourceType;
  minutes: number;
  date: string;
  /** The resources of `type` on show. */
  resources: Resource[];
  venues: Venue[];
  /**
   * BKG-11: the booking being moved. Its own time counts as free, its resource comes first,
   * and the time it has now isn't offered.
   */
  moving?: { id: number; resourceId: number; startsAt: string };
};

/** TOD-02, BKG-11: a day's free start times for a type and length across the venues on show. */
export function useFreeTimes({ type, minutes, date, resources, venues, moving }: FreeTimesQuery) {
  const groups = slotGroups(resources, minutes);
  const venueId = venues.length === 1 ? venues[0]!.id : undefined;
  return useQueries({
    queries: groups.map(({ slots }) => {
      const query = {
        date,
        type,
        venueId,
        free: "true" as const,
        slots,
        ...(moving && { movingBookingId: moving.id }),
      };
      return {
        queryKey: listAvailabilityQueryKey({ query }),
        queryFn: ({ signal }: { signal: AbortSignal }) =>
          everyPage(async (page) => {
            const { data } = await listAvailability({
              query: { ...query, page, size: MAX_PAGE_SIZE },
              signal,
              throwOnError: true,
            });
            return data.data;
          }),
      };
    }),
    combine: (results) =>
      results.every((result) => result.data)
        ? freeTimes(
            results.flatMap(({ data }, index) =>
              data!.filter(
                (slot) =>
                  groups[index]!.resourceIds.has(slot.resourceId) &&
                  !(slot.resourceId === moving?.resourceId && slot.startsAt === moving.startsAt),
              ),
            ),
            resources,
            venues,
            moving?.resourceId,
          )
        : undefined,
  });
}

/** A refused booking may mean the time was just taken, so every list of free times goes stale. */
export function useForgetFreeTimes() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [{ _id: "listAvailability" }] });
}
