import type { OpeningHours } from "@turftap/contract";
import { useState } from "react";

export type DayHours = { weekday: number; open: boolean; opens: string; closes: string };

const DEFAULT_OPENS = "06:00";
const DEFAULT_CLOSES = "22:00";
const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

/**
 * A week of rows; closed days keep the hours they'd open with, so turning one on looks right.
 * With no hours yet, every day starts open 06:00–22:00, ready to drag.
 */
function weekFrom(openingHours: OpeningHours[] | undefined): DayHours[] {
  const known = openingHours?.length ? openingHours : undefined;
  const first = known?.[0];
  return WEEKDAYS.map((weekday) => {
    const day = known?.find((each) => each.weekday === weekday);
    return {
      weekday,
      open: known ? !!day : true,
      opens: day?.opens ?? first?.opens ?? DEFAULT_OPENS,
      closes: day?.closes ?? first?.closes ?? DEFAULT_CLOSES,
    };
  });
}

const isSameEveryDay = (days: DayHours[]) => {
  const open = days.filter((day) => day.open);
  return open.every((day) => day.opens === open[0]!.opens && day.closes === open[0]!.closes);
};

const toOpeningHours = (days: DayHours[]): OpeningHours[] =>
  days.filter((day) => day.open).map(({ weekday, opens, closes }) => ({ weekday, opens, closes }));

/**
 * One row per weekday, starting from a venue's hours (or every day 06:00–22:00 for a new one).
 * "Same every day" moves every day's hours together; days that aren't open are left out.
 */
export function useOpeningHours(initial?: OpeningHours[]) {
  const [days, setDays] = useState(() => weekFrom(initial));
  const [same, setSameState] = useState(() => isSameEveryDay(weekFrom(initial)));

  const change = (weekday: number, fields: Partial<DayHours>) => {
    const times = { opens: fields.opens, closes: fields.closes };
    setDays((current) =>
      current.map((day) => {
        if (day.weekday === weekday) return { ...day, ...fields };
        if (!same) return day;
        return {
          ...day,
          ...(times.opens && { opens: times.opens }),
          ...(times.closes && { closes: times.closes }),
        };
      }),
    );
  };

  const setSame = (on: boolean) => {
    setSameState(on);
    if (!on) return;
    setDays((current) => {
      const lead = current.find((day) => day.open) ?? current[0]!;
      return current.map((day) => ({ ...day, opens: lead.opens, closes: lead.closes }));
    });
  };

  const copy = (openingHours: OpeningHours[]) => {
    const week = weekFrom(openingHours);
    setDays(week);
    setSameState(isSameEveryDay(week));
  };

  const openingHours = toOpeningHours(days);
  return {
    days,
    same,
    setSame,
    change,
    copy,
    openingHours,
    /** Differs from what it started with: an unsaved change. */
    isChanged:
      JSON.stringify(openingHours) !==
      JSON.stringify(initial?.length ? toOpeningHours(weekFrom(initial)) : (initial ?? [])),
    reset: () => {
      const week = weekFrom(initial);
      setDays(week);
      setSameState(isSameEveryDay(week));
    },
  };
}

export type OpeningHoursState = ReturnType<typeof useOpeningHours>;
