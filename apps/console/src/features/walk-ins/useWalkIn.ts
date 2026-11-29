import {
  keepPreviousData,
  useMutation,
  useQueries,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { MAX_PAGE_SIZE, type ResourceType } from "@turftap/contract";
import {
  type Booking,
  listAvailability,
  type Resource,
  type Venue,
} from "@turftap/contract/client";
import {
  createBookingMutation,
  createRepeatSeriesMutation,
  listAvailabilityQueryKey,
  listAvailabilityOptions,
  listBookingsQueryKey,
  listResourcesOptions,
} from "@turftap/contract/client/react-query";

import { everyPage } from "../../lib/api/everyPage";
import { freeTimes, slotGroups } from "./walkInChoices";

const MS_PER_MINUTE = 60_000;

/**
 * BKG-04: how many back-to-back slots are free from `startsAt`, and the quote for `slots`
 * of them. The server prices the whole length, so the shown price is the one charged.
 */
export function useSlotsFrom(resource: Resource, startsAt: string, date: string, slots: number) {
  const query = (count: number) => ({
    resourceId: resource.id,
    date,
    slots: count,
    size: MAX_PAGE_SIZE,
  });
  const single = useQuery(listAvailabilityOptions({ query: query(1) }));
  const quote = useQuery({
    ...listAvailabilityOptions({ query: query(slots) }),
    placeholderData: keepPreviousData,
    select: (reply) => reply.data.content.find((slot) => slot.startsAt === startsAt),
  });

  const free = new Set(
    single.data?.data.content.filter((slot) => slot.free).map((slot) => slot.startsAt),
  );
  let freeInARow = 0;
  const slotMs = resource.slotMinutes * MS_PER_MINUTE;
  while (free.has(new Date(Date.parse(startsAt) + freeInARow * slotMs).toISOString())) freeInARow++;

  return { isPending: single.isPending, freeInARow, quote: quote.data };
}

/**
 * The form shows why a booking was refused, such as the slot being just taken. After booking,
 * the free slots are only marked stale: refetched now, they'd flip the closing form to "taken".
 */
export function useBookWalkIn(
  resourceId: number,
  date: string,
  onBooked: (booking: Booking) => void,
) {
  const queryClient = useQueryClient();
  return useMutation({
    ...createBookingMutation(),
    meta: { silent: true },
    onSuccess: (reply) => {
      onBooked(reply.data);
      void queryClient.invalidateQueries({
        queryKey: listAvailabilityQueryKey({ query: { resourceId, date } }),
        refetchType: "none",
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: listBookingsQueryKey() }),
  });
}

/** BKG-09: like a walk-in, but it books many dates, so every day's free slots go stale. */
export function useBookSeries(onBooked: () => void) {
  const queryClient = useQueryClient();
  return useMutation({
    ...createRepeatSeriesMutation(),
    meta: { silent: true },
    onSuccess: () => {
      onBooked();
      void queryClient.invalidateQueries({
        queryKey: [{ _id: "listAvailability" }],
        refetchType: "none",
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: listBookingsQueryKey() }),
  });
}

/** TOD-02: the active resources at the venues on show. */
export function useBookableResources(venues: Venue[]) {
  const venueIds = new Set(venues.map((venue) => venue.id));
  const resources = useQuery({
    ...listResourcesOptions({ query: { active: "true", size: MAX_PAGE_SIZE } }),
    select: (reply) => reply.data.content,
  });
  return resources.data?.filter((resource) => venueIds.has(resource.venueId));
}

/** TOD-03: the soonest free start on a resource pressed in Now and next; null when none is left today. */
export function useFirstFree(resource: Resource | undefined, date: string) {
  return useQuery({
    ...listAvailabilityOptions({
      query: { resourceId: resource?.id, date, free: "true", slots: 1, size: 1 },
    }),
    enabled: resource !== undefined,
    select: (reply) => reply.data.content[0] ?? null,
  });
}

type FreeTimesQuery = {
  type: ResourceType;
  minutes: number;
  date: string;
  /** The resources of `type` on show. */
  resources: Resource[];
  venues: Venue[];
};

/** TOD-02: today's free start times for a type and length across the venues on show. */
export function useFreeTimes({ type, minutes, date, resources, venues }: FreeTimesQuery) {
  const groups = slotGroups(resources, minutes);
  const venueId = venues.length === 1 ? venues[0]!.id : undefined;
  return useQueries({
    queries: groups.map(({ slots }) => {
      const query = { date, type, venueId, free: "true" as const, slots };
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
              data!.filter((slot) => groups[index]!.resourceIds.has(slot.resourceId)),
            ),
            resources,
            venues,
          )
        : undefined,
  });
}

/** A refused booking may mean the time was just taken, so every list of free times goes stale. */
export function useForgetFreeTimes() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: [{ _id: "listAvailability" }] });
}
