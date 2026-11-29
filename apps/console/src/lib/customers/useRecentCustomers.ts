import { useQuery } from "@tanstack/react-query";
import { listBookingsOptions } from "@turftap/contract/client/react-query";

/** Enough of the latest bookings to find a handful of different people. */
const BOOKINGS_LOOKED_AT = 60;
const MAX_SHOWN = 6;

export type RecentCustomer = { id: number; name: string; phone: string };

/** BKG-04: the people booked most recently, so staff pick a regular instead of typing them. */
export function useRecentCustomers() {
  return useQuery({
    ...listBookingsOptions({ query: { sort: "createdAt,desc", size: BOOKINGS_LOOKED_AT } }),
    select: (reply): RecentCustomer[] => {
      const seen = new Map<number, RecentCustomer>();
      for (const booking of reply.data.content)
        if (!seen.has(booking.customerId))
          seen.set(booking.customerId, {
            id: booking.customerId,
            name: booking.customerName,
            phone: booking.customerPhone,
          });
      return [...seen.values()].slice(0, MAX_SHOWN);
    },
  });
}
