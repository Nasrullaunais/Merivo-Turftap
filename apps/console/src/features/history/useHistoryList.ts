import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { HISTORY_SUBJECT_TYPES, type HistorySubjectType } from "@turftap/contract";
import type { ListHistoryData } from "@turftap/contract/client";
import {
  listHistoryInfiniteOptions,
  listStaffOptions,
  listVenuesOptions,
} from "@turftap/contract/client/react-query";
import { addDays, instantInZone, onVenueClock } from "@turftap/ui";

import { SUBJECT_LOOK } from "../../components/historyLook";
import type { Hue } from "../../components/look";

const PAGE_SIZE = 30;
const LIST_SIZE = 100;
const PERIOD_DAYS = { today: 1, week: 7, month: 30 } as const;

/** `days` is a first and last day picked on a calendar. */
export type Period = keyof typeof PERIOD_DAYS | "all" | "days";
export const PERIODS = ["today", "week", "month", "all"] as const;

type Query = NonNullable<ListHistoryData["query"]>;
export type HistoryChoice = Pick<Query, "userId" | "subjectType" | "action" | "venueId"> & {
  period: Period;
  /** The picked days on the venue's clock, when `period` is `days`. */
  days?: { start: string; end: string };
};

export const NO_CHOICE: HistoryChoice = { period: "all" };

export const isNarrowed = (choice: HistoryChoice) =>
  Object.entries(choice).some(
    ([part, value]) => value !== undefined && !(part === "period" && value === "all"),
  );

/** The first and last day a period covers on the venue's clock; none for all time. */
export function daysOf(choice: HistoryChoice, today: string) {
  if (choice.period === "all") return undefined;
  if (choice.period === "days") return choice.days;
  return { start: addDays(today, 1 - PERIOD_DAYS[choice.period]), end: today };
}

/** "Last 7 days" counts today; picked days run to the end of the last one. */
function rangeOf(choice: HistoryChoice, timeZone: string) {
  const days = daysOf(choice, onVenueClock(new Date(), timeZone).date);
  if (!days) return {};
  const from = instantInZone(days.start, "00:00", timeZone).toISOString();
  if (choice.period !== "days") return { from };
  return { from, to: instantInZone(addDays(days.end, 1), "00:00", timeZone).toISOString() };
}

const HUE_ORDER: Hue[] = ["booking", "place", "money", "membership", "people", "plain"];

/** The kinds of change, those of one hue side by side in the sidebar's order. */
export const KIND_ORDER: HistorySubjectType[] = HUE_ORDER.flatMap((hue) =>
  HISTORY_SUBJECT_TYPES.filter((subject) => SUBJECT_LOOK[subject].hue === hue),
);

/** HIS-03: the tenant's History, newest first, a page at a time. */
export function useHistoryList({ period, days, ...choice }: HistoryChoice, timeZone: string) {
  const range = rangeOf({ period, days }, timeZone);
  return useInfiniteQuery({
    ...listHistoryInfiniteOptions({ query: { ...choice, ...range, size: PAGE_SIZE } }),
    initialPageParam: 0,
    // The last list stays on screen, dimmed, until the narrowed one arrives: nothing jumps.
    placeholderData: keepPreviousData,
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
