import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MAX_PAGE_SIZE } from "@turftap/contract";
import type { Booking, Resource, Venue } from "@turftap/contract/client";
import {
  createBookingMutation,
  createRepeatSeriesMutation,
  listAvailabilityQueryKey,
  listAvailabilityOptions,
  listBookingsQueryKey,
  listResourcesOptions,
} from "@turftap/contract/client/react-query";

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
