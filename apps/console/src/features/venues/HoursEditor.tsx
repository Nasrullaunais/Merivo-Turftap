import { dayTimeAt, type OpenStretch } from "@turftap/contract";
import { CopyPlus, Moon } from "lucide-react";
import { type KeyboardEvent, type PointerEvent, useRef, useState } from "react";

import m from "../../i18n/en/venues";
import {
  CELL_MINUTES,
  CELLS_PER_DAY,
  type Cells,
  minuteOfCell,
  type OpeningHoursState,
  runsOf,
  WEEKDAYS,
} from "./useOpeningHours";

const DAYS = WEEKDAYS.length;
const CELLS_PER_HOUR = 60 / CELL_MINUTES;
/** 00:00, the first half hour after midnight. */
const MIDNIGHT_CELL = 20 * CELLS_PER_HOUR;
const LABEL_EVERY_CELLS = 2 * CELLS_PER_HOUR;
/** A block this many half hours tall has room to write its times. */
const ROOM_FOR_TIMES = 4;

type Spot = { day: number; cell: number };
type Drag = { anchor: Spot; at: Spot; open: boolean };

type Props = {
  hours: OpeningHoursState;
  /** Other venues whose hours can be copied in one press. */
  copies?: { name: string; openingHours: OpenStretch[] }[];
};

const cellsBetween = (a: Spot, b: Spot): Cells => ({
  fromDay: Math.min(a.day, b.day),
  toDay: Math.max(a.day, b.day),
  fromCell: Math.min(a.cell, b.cell),
  toCell: Math.max(a.cell, b.cell),
});

const timeOf = (cell: number) => dayTimeAt(minuteOfCell(cell));
const spanOf = (cells: Cells) => m.hoursSpan(timeOf(cells.fromCell), timeOf(cells.toCell + 1));
const daysOf = (cells: Cells) => m.dayRange(cells.fromDay + 1, cells.toDay + 1);
const percent = (cells: number, of: number) => `${(cells / of) * 100}%`;

/**
 * A week painted on a grid, never typed: Monday to Sunday across, 04:00 to 04:00 down, so a late
 * night stays in its own day's column. Pressing or dragging opens the half hours, or closes them
 * when the press starts on an open one.
 */
export function HoursEditor({ hours, copies = [] }: Props) {
  const body = useRef<HTMLDivElement>(null);
  const [drag, setDrag] = useState<Drag>();
  const [hover, setHover] = useState<Spot>();
  const [cursor, setCursor] = useState<Spot>({ day: 0, cell: 2 * CELLS_PER_HOUR });
  const [heard, setHeard] = useState("");
  const isOpen = ({ day, cell }: Spot) => hours.week[day]![cell]!;

  const spotAt = (event: PointerEvent) => {
    const box = body.current!.getBoundingClientRect();
    const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max - 1);
    return {
      day: clamp(Math.floor(((event.clientX - box.left) / box.width) * DAYS), DAYS),
      cell: clamp(
        Math.floor(((event.clientY - box.top) / box.height) * CELLS_PER_DAY),
        CELLS_PER_DAY,
      ),
    };
  };

  const finish = (open: boolean, cells: Cells) => {
    hours.paint(cells, open);
    setHeard(m.grid.heard(daysOf(cells), spanOf(cells), open));
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const spot = spotAt(event);
    setDrag({ anchor: spot, at: spot, open: !isOpen(spot) });
    setCursor(spot);
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const spot = spotAt(event);
    if (drag) setDrag({ ...drag, at: spot });
    else if (event.pointerType === "mouse") setHover(spot);
  };
  const onPointerUp = () => {
    if (!drag) return;
    finish(drag.open, cellsBetween(drag.anchor, drag.at));
    setCursor(drag.at);
    setDrag(undefined);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const moves: Record<string, Spot> = {
      ArrowUp: { day: cursor.day, cell: Math.max(cursor.cell - 1, 0) },
      ArrowDown: { day: cursor.day, cell: Math.min(cursor.cell + 1, CELLS_PER_DAY - 1) },
      ArrowLeft: { day: Math.max(cursor.day - 1, 0), cell: cursor.cell },
      ArrowRight: { day: Math.min(cursor.day + 1, DAYS - 1), cell: cursor.cell },
    };
    const next = moves[event.key];
    if (next) {
      event.preventDefault();
      setCursor(next);
      setHeard(m.grid.at(m.weekdays[next.day]!, timeOf(next.cell), isOpen(next)));
    } else if (event.key === " " || event.key === "Enter") {
      event.preventDefault();
      finish(!isOpen(cursor), cellsBetween(cursor, cursor));
    }
  };

  const painting = drag && cellsBetween(drag.anchor, drag.at);
  const readout = painting
    ? (drag.open ? m.grid.opening : m.grid.closing)(daysOf(painting), spanOf(painting))
    : hover
      ? m.grid.at(m.shortDays[hover.day]!, timeOf(hover.cell), isOpen(hover))
      : m.grid.hint;

  return (
    <div className="grid gap-3">
      {copies.length > 0 && (
        <div role="group" aria-label={m.copyHours} className="flex flex-wrap gap-1.5">
          {copies.map((venue) => (
            <button
              key={venue.name}
              type="button"
              onClick={() => hours.copy(venue.openingHours)}
              className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-dashed border-[var(--tt-line-strong)] px-3 text-xs font-medium text-muted outline-none tt-t1 hover:border-accent hover:bg-accent-soft hover:text-accent-soft-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] pointer-coarse:h-11 pointer-coarse:px-4"
            >
              <CopyPlus aria-hidden size={14} />
              {m.likeVenue(venue.name)}
            </button>
          ))}
        </div>
      )}

      <p
        aria-hidden
        className={`line-clamp-2 min-h-10 text-sm tabular-nums transition-colors duration-(--tt-dur-1) ${painting ? (drag.open ? "font-semibold text-accent" : "font-semibold tt-tone-off tt-tone-text") : "text-muted"}`}
      >
        {readout}
      </p>

      <div className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-1.5 [--cell:0.625rem] pointer-coarse:[--cell:0.75rem]">
        <span />
        <div aria-hidden className="grid grid-cols-7 pb-1.5 text-center text-xs font-medium">
          {m.shortDays.map((day, index) => (
            <span
              key={day}
              className={`transition-colors duration-(--tt-dur-1) ${hover?.day === index || cursor.day === index ? "text-foreground" : "text-muted"}`}
            >
              {day}
            </span>
          ))}
        </div>

        <Gutter />

        <div
          ref={body}
          role="group"
          tabIndex={0}
          aria-label={m.grid.label}
          aria-describedby="hours-grid-keys"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => setDrag(undefined)}
          onPointerLeave={() => setHover(undefined)}
          onKeyDown={onKeyDown}
          style={{ height: `calc(var(--cell) * ${CELLS_PER_DAY})` }}
          className="group relative grid cursor-crosshair touch-none grid-cols-7 overflow-hidden rounded-xl border border-[var(--tt-line)] bg-[var(--tt-panel)] outline-none select-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <NightBand />
          {hours.week.map((day, index) => (
            <Column
              key={index}
              day={day}
              isHovered={hover?.day === index && !drag}
              isLast={index === DAYS - 1}
            />
          ))}
          {painting && <Painting cells={painting} open={drag.open} />}
          {hover && !drag && <Mark spot={hover} className="bg-accent/25" />}
          <Mark
            spot={cursor}
            className="opacity-0 ring-2 ring-focus group-focus-visible:opacity-100"
          />
        </div>
      </div>

      <div className="flex min-h-11 flex-wrap items-center gap-2">
        {hours.lastDay !== undefined && (
          <button
            key={hours.lastDay}
            type="button"
            onClick={() => {
              hours.copyToEveryDay(hours.lastDay!);
              setHeard(m.grid.copied(m.weekdays[hours.lastDay!]!));
            }}
            className="inline-flex h-9 animate-tt-pop cursor-pointer items-center gap-1.5 rounded-full bg-accent-soft px-3.5 text-sm font-medium text-accent-soft-foreground outline-none tt-t1 hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] pointer-coarse:h-11"
          >
            <CopyPlus aria-hidden size={15} />
            {m.grid.copyToEveryDay(m.weekdays[hours.lastDay]!)}
          </button>
        )}
        <span id="hours-grid-keys" className="sr-only">
          {m.grid.keys}
        </span>
      </div>

      <ul className="sr-only">
        {hours.week.map((day, index) => (
          <li key={index}>
            {m.weekDay(
              m.weekdays[index]!,
              runsOf(day)
                .map(([start, end]) => m.hoursSpan(timeOf(start), timeOf(end)))
                .join(", ") || null,
              false,
            )}
          </li>
        ))}
      </ul>
      <p aria-live="polite" className="sr-only">
        {heard}
      </p>
    </div>
  );
}

/** Every second hour written beside the grid, 06 to 02, with midnight called out. */
function Gutter() {
  const labelled = Array.from(
    { length: CELLS_PER_DAY / LABEL_EVERY_CELLS - 1 },
    (_, index) => (index + 1) * LABEL_EVERY_CELLS,
  );
  return (
    <div
      aria-hidden
      className="relative text-end text-[0.65rem] leading-none text-muted tabular-nums"
    >
      {labelled.map((cell) => (
        <span
          key={cell}
          className={`absolute inset-x-0 -translate-y-1/2 ${cell === MIDNIGHT_CELL ? "font-semibold text-foreground" : ""}`}
          style={{ top: percent(cell, CELLS_PER_DAY) }}
        >
          {cell === MIDNIGHT_CELL ? m.grid.midnight : timeOf(cell)}
        </span>
      ))}
    </div>
  );
}

/** The hours after midnight, tinted like night, so a late close reads as the next morning. */
function NightBand() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-x-0 bottom-0 border-t border-dashed border-[color-mix(in_oklab,var(--tt-tone-busy)_45%,transparent)] bg-[color-mix(in_oklab,var(--tt-tone-busy)_7%,transparent)]"
      style={{ top: percent(MIDNIGHT_CELL, CELLS_PER_DAY) }}
    >
      <span className="absolute end-1 bottom-1 inline-flex items-center gap-1 text-[0.6rem] font-medium text-[color-mix(in_oklab,var(--tt-tone-busy)_70%,black)]">
        <Moon size={10} />
        <span className="hidden sm:inline">{m.grid.afterMidnight}</span>
      </span>
    </span>
  );
}

function Column({
  day,
  isHovered,
  isLast,
}: {
  day: boolean[];
  isHovered: boolean;
  isLast: boolean;
}) {
  const runs = runsOf(day);
  return (
    <div
      className={`relative transition-colors duration-(--tt-dur-1) ${isLast ? "" : "border-e border-[var(--tt-line)]"} ${runs.length === 0 ? "tt-striped tt-tone-off" : ""} ${isHovered ? "bg-accent/5" : ""}`}
      style={{
        backgroundImage:
          runs.length === 0
            ? undefined
            : `repeating-linear-gradient(to bottom, transparent 0 calc(var(--cell) * ${CELLS_PER_HOUR} - 1px), var(--tt-line) calc(var(--cell) * ${CELLS_PER_HOUR} - 1px) calc(var(--cell) * ${CELLS_PER_HOUR}))`,
      }}
    >
      {runs.map(([start, end], index) => (
        <span
          key={index}
          className="absolute inset-x-[3px] grid content-between overflow-hidden rounded-md bg-accent px-1 py-0.5 text-[0.6rem] leading-tight font-semibold text-accent-foreground tabular-nums shadow-sm transition-[top,height] duration-(--tt-dur-2) ease-(--tt-ease)"
          style={{
            top: percent(start, CELLS_PER_DAY),
            height: percent(end - start, CELLS_PER_DAY),
          }}
        >
          {end - start >= ROOM_FOR_TIMES && (
            <>
              <span className="hidden truncate sm:block">{timeOf(start)}</span>
              <span className="hidden truncate sm:block">{timeOf(end)}</span>
            </>
          )}
        </span>
      ))}
    </div>
  );
}

/** What the drag will do once let go: a dashed teal outline to open, grey stripes to close. */
function Painting({ cells, open }: { cells: Cells; open: boolean }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute rounded-md border-2 border-dashed ${open ? "border-accent bg-accent/20" : "tt-striped tt-tone-off border-[var(--tt-line-strong)] bg-[var(--tt-panel)]/70"}`}
      style={{
        left: percent(cells.fromDay, DAYS),
        width: percent(cells.toDay - cells.fromDay + 1, DAYS),
        top: percent(cells.fromCell, CELLS_PER_DAY),
        height: percent(cells.toCell - cells.fromCell + 1, CELLS_PER_DAY),
      }}
    />
  );
}

function Mark({ spot, className }: { spot: Spot; className: string }) {
  const cells = cellsBetween(spot, spot);
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute rounded-[3px] transition-[top,left,opacity] duration-(--tt-dur-1) ${className}`}
      style={{
        left: `calc(${percent(cells.fromDay, DAYS)} + 2px)`,
        width: `calc(${percent(1, DAYS)} - 4px)`,
        top: percent(cells.fromCell, CELLS_PER_DAY),
        height: percent(1, CELLS_PER_DAY),
      }}
    />
  );
}
