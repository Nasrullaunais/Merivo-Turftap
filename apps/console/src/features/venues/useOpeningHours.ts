import { DAY_STARTS_AT_MINUTE, dayTimeAt, type OpenStretch, stretchesOf } from "@turftap/contract";
import { useState } from "react";

/** Each weekday is 48 half hours from 04:00 to 04:00 the next morning (ADR 0015). */
export const CELL_MINUTES = 30;
export const CELLS_PER_DAY = (24 * 60) / CELL_MINUTES;
export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

const NEW_VENUE_HOURS = WEEKDAYS.map((weekday) => ({ weekday, opens: "06:00", closes: "22:00" }));

/** `week[weekday - 1][cell]` is true where the venue is open. */
export type Week = boolean[][];
/** Days and half hours, both counted from 0: the corners of a painted rectangle. */
export type Cells = { fromDay: number; toDay: number; fromCell: number; toCell: number };

export const minuteOfCell = (cell: number) => DAY_STARTS_AT_MINUTE + cell * CELL_MINUTES;

/** Half hours a stretch only partly covers count as open, so nothing open is lost. */
function weekFrom(openingHours: OpenStretch[]): Week {
  return WEEKDAYS.map((weekday) => {
    const day = Array<boolean>(CELLS_PER_DAY).fill(false);
    for (const { start, end } of stretchesOf(openingHours, weekday)) {
      const first = Math.floor((start - DAY_STARTS_AT_MINUTE) / CELL_MINUTES);
      const last = Math.ceil((end - DAY_STARTS_AT_MINUTE) / CELL_MINUTES);
      day.fill(true, first, last);
    }
    return day;
  });
}

/** Runs of open half hours, as cell numbers: [start, end). */
export function runsOf(day: boolean[]): [number, number][] {
  const runs: [number, number][] = [];
  day.forEach((open, cell) => {
    if (!open) return;
    const last = runs.at(-1);
    if (last && last[1] === cell) last[1] = cell + 1;
    else runs.push([cell, cell + 1]);
  });
  return runs;
}

const toOpeningHours = (week: Week): OpenStretch[] =>
  week.flatMap((day, index) =>
    runsOf(day).map(([start, end]) => ({
      weekday: index + 1,
      opens: dayTimeAt(minuteOfCell(start)),
      closes: dayTimeAt(minuteOfCell(end)),
    })),
  );

export const inCells = (cells: Cells, day: number, cell: number) =>
  day >= cells.fromDay && day <= cells.toDay && cell >= cells.fromCell && cell <= cells.toCell;

/**
 * The week as half hours painted open or closed, starting from a venue's hours (or every day
 * 06:00–22:00 for a new one). The last day painted can be copied to every day.
 */
export function useOpeningHours(initial?: OpenStretch[]) {
  const start = () => weekFrom(initial?.length ? initial : NEW_VENUE_HOURS);
  const [week, setWeek] = useState(start);
  const [lastDay, setLastDay] = useState<number>();

  const paint = (cells: Cells, open: boolean) => {
    setWeek((current) =>
      current.map((day, index) =>
        day.map((was, cell) => (inCells(cells, index, cell) ? open : was)),
      ),
    );
    setLastDay(cells.fromDay === cells.toDay ? cells.fromDay : undefined);
  };

  const copyToEveryDay = (from: number) => {
    setWeek((current) => current.map(() => [...current[from]!]));
    setLastDay(undefined);
  };

  const copy = (openingHours: OpenStretch[]) => {
    setWeek(weekFrom(openingHours));
    setLastDay(undefined);
  };

  const openingHours = toOpeningHours(week);
  return {
    week,
    paint,
    /** The one day the last paint touched, offered to copy to every day. */
    lastDay,
    copyToEveryDay,
    copy,
    openingHours,
    /** Differs from what it started with: an unsaved change. */
    isChanged:
      JSON.stringify(openingHours) !==
      JSON.stringify(initial?.length ? toOpeningHours(weekFrom(initial)) : []),
  };
}

export type OpeningHoursState = ReturnType<typeof useOpeningHours>;
