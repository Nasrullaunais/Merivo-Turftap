import type { HistoryEntry } from "@turftap/contract/client";
import { addDays, onVenueClock } from "@turftap/ui";
import { useState } from "react";

import m from "../i18n/en/history";
import { type Present, usePresence } from "./usePresence";

/** "Today", "Yesterday" or "Mon 30 Nov", on the venue's clock. */
export function dayHeading(date: string, today: string) {
  if (date === today) return m.today;
  if (date === addDays(today, -1)) return m.yesterday;
  return m.date(date);
}

export type DayItem = Present<HistoryEntry> & { sweep: number; isLanded: boolean };
export type HistoryDay = { date: string; timeZone: string; items: DayItem[] };

/**
 * The entries under a day each on the venue's clock. Rows that arrive later rise in as a group
 * of their own (`sweep` counts from their first); only rows added above the old ones land.
 */
export function useHistoryDays(
  entries: HistoryEntry[],
  timeZoneOf: (entry: HistoryEntry) => string,
): HistoryDay[] {
  const present = usePresence(entries, (entry) => entry.id);
  const [sweeps, setSweeps] = useState(() => new Map<number, number>());
  const unseen = present.filter((one) => !sweeps.has(one.item.id));
  if (unseen.length > 0)
    setSweeps(new Map([...sweeps, ...unseen.map((one, at) => [one.item.id, at] as const)]));

  const firstOld = present.findIndex((one) => !one.isNew);
  const days: HistoryDay[] = [];
  for (const [index, one] of present.entries()) {
    const item = {
      ...one,
      sweep: sweeps.get(one.item.id) ?? unseen.findIndex((fresh) => fresh.key === one.key),
      isLanded: one.isNew && index < firstOld,
    };
    const timeZone = timeZoneOf(one.item);
    const date = onVenueClock(one.item.createdAt, timeZone).date;
    const last = days.at(-1);
    if (last?.date === date) last.items.push(item);
    else days.push({ date, timeZone, items: [item] });
  }
  return days;
}
