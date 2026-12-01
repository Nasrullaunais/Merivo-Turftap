import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type CheckInRefusal, checkInRefusal, MAX_PAGE_SIZE } from "@turftap/contract";
import type { CheckIn, Membership } from "@turftap/contract/client";
import {
  createCheckInMutation,
  deleteCheckInMutation,
  listCheckInsOptions,
  listCheckInsQueryKey,
  listMembershipsOptions,
  listVenuesOptions,
} from "@turftap/contract/client/react-query";

/** Open venues the caller works at that have a gym (VEN-08); the desk checks people in at one. */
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
    ...listCheckInsOptions({
      query: { venueId, on: today, size: MAX_PAGE_SIZE, sort: "checkedInAt,desc" },
    }),
    select: (reply) => reply.data.content,
  });
}

/** Enough of the latest check-ins to put the regulars first. */
const CHECK_INS_LOOKED_AT = 80;
const FACES_SHOWN = 12;

/** `membership` is the one they come in on; `owes` when its Balance must be taken first. */
export type DeskCustomer = {
  id: number;
  name: string;
  phone: string;
  membership: Membership;
  owes: boolean;
};

const COMES_IN: (CheckInRefusal | undefined)[] = [undefined, "BALANCE_OWED"];

/**
 * MEM-05: customers who can come in today and haven't yet, the latest regulars first, so the
 * desk picks a face instead of typing a number.
 */
export function useFacesAtDesk(venueId: number, today: string, inToday: CheckIn[] | undefined) {
  const recent = useQuery({
    ...listCheckInsOptions({
      query: { venueId, sort: "checkedInAt,desc", size: CHECK_INS_LOOKED_AT },
    }),
    select: (reply) => reply.data.content,
  });
  const members = useQuery({
    ...listMembershipsOptions({ query: { venueId, status: "ACTIVE", size: MAX_PAGE_SIZE } }),
    select: (reply) =>
      reply.data.content.filter((membership) =>
        COMES_IN.includes(checkInRefusal(membership, today)),
      ),
  });
  if (!recent.data || !members.data || !inToday) return undefined;
  const already = new Set(inToday.map((checkIn) => checkIn.customerId));
  // The membership the desk would use: one that lets them straight in, the soonest to end.
  const comesInOn = new Map<number, Membership>();
  for (const membership of members.data) {
    const held = comesInOn.get(membership.customerId);
    const isBetter =
      !held ||
      (held.balance.amount > 0 && membership.balance.amount === 0) ||
      (held.balance.amount > 0 === membership.balance.amount > 0 &&
        membership.endsOn < held.endsOn);
    if (isBetter) comesInOn.set(membership.customerId, membership);
  }
  const faces = new Map<number, DeskCustomer>();
  const add = (id: number, name: string, phone: string) => {
    const membership = comesInOn.get(id);
    if (membership && !already.has(id) && !faces.has(id))
      faces.set(id, { id, name, phone, membership, owes: membership.balance.amount > 0 });
  };
  for (const checkIn of recent.data)
    add(checkIn.customerId, checkIn.customerName, checkIn.customerPhone);
  for (const membership of members.data)
    add(membership.customerId, membership.customerName, membership.customerPhone);
  return [...faces.values()].slice(0, FACES_SHOWN);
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
