import { fireEvent, screen } from "@testing-library/react";
import { dayMinuteOf, DAY_STARTS_AT_MINUTE } from "@turftap/contract";

const DAY_PX = 100;
const HALF_HOUR_PX = 10;
const HALF_HOURS = 48;
const HALF_HOUR = 30;

/** The middle of the half hour starting at `time` on `weekday`, in the grid's own pixels. */
const pointAt = (weekday: number, time: string, edge: "start" | "end" = "start") => ({
  clientX: (weekday - 1) * DAY_PX + DAY_PX / 2,
  clientY: ((dayMinuteOf(time, edge) - DAY_STARTS_AT_MINUTE) / HALF_HOUR) * HALF_HOUR_PX + 1,
  button: 0,
  pointerId: 1,
});

/**
 * Drags across the opening hours grid from `from` on the first weekday to `until` on the last, as
 * a finger would: it opens those half hours, or closes them when the drag starts on an open one.
 */
export function paintHours(firstDay: number, lastDay: number, from: string, until: string) {
  const grid = screen.getByRole("group", { name: /^Opening hours, Monday to Sunday/ });
  // jsdom lays nothing out, so the grid gets a size: 100px a day, 10px a half hour.
  grid.getBoundingClientRect = () =>
    ({ left: 0, top: 0, width: 7 * DAY_PX, height: HALF_HOURS * HALF_HOUR_PX }) as DOMRect;
  grid.setPointerCapture = () => {};
  const last = pointAt(lastDay, until, "end");
  const end = { ...last, clientY: last.clientY - HALF_HOUR_PX };
  fireEvent.pointerDown(grid, pointAt(firstDay, from));
  fireEvent.pointerMove(grid, end);
  fireEvent.pointerUp(grid, end);
}
