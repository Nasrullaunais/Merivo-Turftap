import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import type { ListHistoryData } from "@turftap/contract/client";
import {
  listHistoryInfiniteOptions,
  listStaffOptions,
  listVenuesOptions,
} from "@turftap/contract/client/react-query";
import { addDays, instantInZone, onVenueClock } from "@turftap/ui";

const PAGE_SIZE = 30;
const LIST_SIZE = 100;
const PERIOD_DAYS = { today: 1, week: 7, month: 30 } as const;

export type Period = keyof typeof PERIOD_DAYS | "all";

type Query = NonNullable<ListHistoryData["query"]>;
export type HistoryChoice = Pick<Query, "userId" | "subjectType" | "action" | "venueId"> & {
  period: Period;
};

export const NO_CHOICE: HistoryChoice = { period: "all" };

/** The start of the period's first day on the venue's clock: "last 7 days" counts today. */
function fromOf(period: Period, timeZone: string) {
  if (period === "all") return undefined;
  const today = onVenueClock(new Date(), timeZone).date;
  return instantInZone(addDays(today, 1 - PERIOD_DAYS[period]), "00:00", timeZone).toISOString();
}

/** HIS-03: the tenant's History, newest first, a page at a time. */
export function useHistoryList({ period, ...choice }: HistoryChoice, timeZone: string) {
  return useInfiniteQuery({
    ...listHistoryInfiniteOptions({
      query: { ...choice, from: fromOf(period, timeZone), size: PAGE_SIZE },
    }),
    initialPageParam: 0,
    getNextPageParam: (last) => {
      const next = last.data.page + 1;
      return next < last.data.totalPages ? next : undefined;
    },
    select: (data) => ({
      entries: data.pages.flatMap((page) => page.data.content),
      total: data.pages[0]?.data.totalElements ?? 0,
    }),
  });
}

/** Staff to narrow the list by, as the Owner or Manager may see them. */
export function useStaffChoices() {
  return useQuery({
    ...listStaffOptions({ query: { size: LIST_SIZE } }),
    select: (reply) => reply.data.content,
  });
}

export function useHistoryVenues() {
  return useQuery({
    ...listVenuesOptions({ query: { size: LIST_SIZE } }),
    select: (reply) => reply.data.content,
  });
}
