import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MAX_PAGE_SIZE } from "@turftap/contract";
import {
  createCheckInMutation,
  deleteCheckInMutation,
  listCheckInsOptions,
  listCheckInsQueryKey,
  listMembershipsOptions,
  listVenuesOptions,
} from "@turftap/contract/client/react-query";

/** Open venues the caller works at; the desk checks people in at one of them. */
/** VEN-08: only venues with a gym check members in. */
export function useDeskVenues() {
  return useQuery({
    ...listVenuesOptions({ query: { active: "true", size: MAX_PAGE_SIZE } }),
    select: (reply) => reply.data.content.filter((venue) => venue.hasGym),
  });
}

export function useCustomerMemberships(customerId: number | undefined, venueId: number) {
  return useQuery({
    ...listMembershipsOptions({
      query: { customerId: customerId ?? 0, venueId, size: MAX_PAGE_SIZE },
    }),
    enabled: customerId !== undefined,
    select: (reply) => reply.data.content,
  });
}

/** MEM-05: who came in at the venue today, newest first. */
export function useTodaysCheckIns(venueId: number, today: string) {
  return useQuery({
    ...listCheckInsOptions({ query: { venueId, on: today, size: MAX_PAGE_SIZE } }),
    select: (reply) => reply.data.content,
  });
}

/** The card shows why a check-in was refused, such as one a day already used. */
export function useCheckIn() {
  const queryClient = useQueryClient();
  return useMutation({
    ...createCheckInMutation(),
    meta: { silent: true },
    onSettled: () => queryClient.invalidateQueries({ queryKey: listCheckInsQueryKey() }),
  });
}

export function useUndoCheckIn() {
  const queryClient = useQueryClient();
  return useMutation({
    ...deleteCheckInMutation(),
    onSettled: () => queryClient.invalidateQueries({ queryKey: listCheckInsQueryKey() }),
  });
}
