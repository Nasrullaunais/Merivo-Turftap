import { Tooltip } from "@heroui/react";
import { dayTimeAt, localTimeAt, phoneShown } from "@turftap/contract";
import type { Booking, Resource } from "@turftap/contract/client";
import { formatMoney, instantInZone } from "@turftap/ui";
import { ArrowDownToLine, ArrowUpToLine, Phone, Plus } from "lucide-react";
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { Focusable } from "react-aria-components";

import { Avatar } from "../../components/Avatar";
import { ChannelLabel } from "../../components/ChannelLabel";
import { TONE_CLASS } from "../../components/look";
import { TYPE_ICONS } from "../../components/resourceLook";
import { StatePill } from "../../components/StatePill";
import { type Present, usePresence } from "../../components/usePresence";
import m from "../../i18n/en/calendar";
import {
  acrossMidnight,
  type CalendarView,
  type Column,
  type Entry,
  isOpen,
  isOpenAt,
  onVenueClock,
  startRows,
  type VenueNow,
} from "./calendarGrid";
import { type CalendarState, STATE_COLOURS, STATE_ICONS, STATE_TONES } from "./calendarStates";
import { StateIcon } from "./StateIcon";

const ROW_HEIGHT = "2rem";
const MINUTES_PER_HOUR = 60;
const MS_PER_MINUTE = 60_000;
/** The heading row and the time column take the first grid line of each direction. */
const FIRST_CELL = 2;
/** An entry this many rows tall has room for the customer's phone number too. */
const ROWS_FOR_PHONE = 3;
const STAGGER_MS = 25;
const HEAD_STAGGER_MS = 50;
const MAX_STAGGER = 12;

export type SlotPress = (slot: { resource: Resource; startsAt: string; timeZone: string }) => void;
export type BookingPress = (pressed: {
  booking: Booking;
  resource: Resource;
  timeZone: string;
}) => void;

type Props = {
  view: CalendarView;
  timeZone: string;
  columns: Column[];
  rows: number[];
  entries: Entry[];
  /** Only this state stands out; the others fade back. */
  filter?: CalendarState;
  onSlotPress?: SlotPress;
  onBookingPress?: BookingPress;
};

/** `at` is the same moment in milliseconds, for comparing with a booking's start and end. */
type Now = VenueNow & { at: number };
/** A free row under the pointer or in focus: the slot it would book is drawn from there. */
type Hovered = { column: number; minute: number };

export function CalendarGrid(props: Props) {
  const { view, columns, rows, timeZone } = props;
  const rowCount = Math.max(rows.length, 1);
  const now = useVenueNow(timeZone);
  const shown = usePresence(props.entries, (entry) => entry.key);
  const [hovered, setHovered] = useState<Hovered>();

  return (
    <div
      data-calendar-scroll
      className="relative min-h-0 flex-1 overflow-auto overscroll-contain tt-surface"
    >
      <div
        className="grid min-w-fit px-3 pb-4"
        onPointerLeave={() => setHovered(undefined)}
        onPointerOver={(event) => {
          if (!(event.target as Element).closest("[data-free-slot]")) setHovered(undefined);
        }}
        style={{
          gridTemplateColumns: `3.5rem repeat(${columns.length}, minmax(8.5rem, 1fr))`,
          gridTemplateRows: `auto repeat(${rowCount}, ${ROW_HEIGHT})`,
        }}
      >
        <div
          aria-hidden
          className="sticky top-0 z-50 -ms-3 mb-2 rounded-tl-[20px] border-b border-[var(--tt-line)] bg-[var(--tt-panel)]"
          style={{ gridColumn: 1, gridRow: 1 }}
        />
        {columns.map((column, index) => (
          <ColumnHead
            key={`${column.resource.id}-${column.date}`}
            view={view}
            column={column}
            index={index}
            rows={rows}
            entries={props.entries}
            now={now}
            timeZone={timeZone}
          />
        ))}
        {rows.map(
          (minute, row) =>
            (row === 0 || minute % MINUTES_PER_HOUR === 0) && (
              <div
                key={minute}
                className="-translate-y-2 text-xs font-medium text-muted tabular-nums"
                style={{ gridColumn: 1, gridRow: row + FIRST_CELL }}
              >
                {localTimeAt(minute)}
              </div>
            ),
        )}
        {columns.map((column, index) =>
          isOpen(column) ? (
            <FreeSlots
              key={index}
              {...props}
              column={column}
              index={index}
              now={now}
              onHover={setHovered}
            />
          ) : (
            <div
              key={index}
              className="mx-1 grid animate-tt-fade place-content-center rounded-xl bg-[var(--tt-field)] p-2 text-center text-sm text-muted tt-striped tt-tone-off"
              style={{
                gridColumn: index + FIRST_CELL,
                gridRow: `${FIRST_CELL} / span ${rowCount}`,
              }}
            >
              <span className="font-semibold">{m.closed}</span>
              {column.closedDate?.reason && <span>{column.closedDate.reason}</span>}
            </div>
          ),
        )}
        {columns.map((column, index) => (
          <ClosedGaps key={index} column={column} index={index} rows={rows} />
        ))}
        <PastShade columns={columns} rows={rows} now={now} />
        {hovered && <SlotGhost {...hovered} columns={columns} rows={rows} />}
        <NowLine columns={columns} rows={rows} now={now} />
        {shown.map((present, order) => (
          <EntryCard key={present.key} present={present} order={order} now={now} {...props} />
        ))}
      </div>
    </div>
  );
}

/** The slot a press would book, drawn over every row it covers, so its length is never a guess. */
function SlotGhost({
  column,
  minute,
  columns,
  rows,
}: Hovered & { columns: Column[]; rows: number[] }) {
  const { slotMinutes } = columns[column]!.resource;
  const first = rows.indexOf(minute);
  const span = rows.filter((row) => row >= minute && row < minute + slotMinutes).length;
  if (first < 0 || span === 0) return null;
  return (
    <div
      key={column}
      aria-hidden
      className="pointer-events-none relative z-20 mx-1 my-0.5 flex animate-tt-fade items-start gap-1 rounded-lg border border-dashed border-accent bg-accent-soft/90 px-2 py-1 text-xs font-semibold text-accent-soft-foreground shadow-[0_6px_16px_-8px_var(--accent)] tabular-nums"
      style={{
        gridColumn: column + FIRST_CELL,
        gridRow: `${first + FIRST_CELL} / span ${span}`,
      }}
    >
      <Plus size={14} strokeWidth={2.5} className="mt-px shrink-0" />
      {m.slotRange(localTimeAt(minute), localTimeAt(minute + slotMinutes))}
    </div>
  );
}

/** A column's name, what it is doing now, and a bar of how much of its open time is taken. */
function ColumnHead({
  view,
  column,
  index,
  rows,
  entries,
  now,
  timeZone,
}: {
  view: CalendarView;
  column: Column;
  index: number;
  rows: number[];
  entries: Entry[];
  now: Now;
  timeZone: string;
}) {
  const share = takenShare(column, index, rows, entries);
  const isToday = column.date === now.date;
  const TypeIcon = TYPE_ICONS[column.resource.type];
  return (
    <div
      className="sticky top-0 z-40 mb-2 grid animate-tt-rise gap-2 border-b border-[var(--tt-line)] bg-[var(--tt-panel)] px-2 pt-3 pb-2.5"
      style={{
        gridColumn: index + FIRST_CELL,
        gridRow: 1,
        animationDelay: `${Math.min(index, MAX_STAGGER) * HEAD_STAGGER_MS}ms`,
      }}
    >
      <span className="flex min-w-0 items-center gap-2.5">
        {view === "day" && (
          <span aria-hidden className="tt-tile-solid tt-hue-place size-7 rounded-[10px] sm:size-8">
            <TypeIcon size={15} />
          </span>
        )}
        <span className="grid min-w-0 flex-1">
          <span
            className={`truncate text-sm font-semibold ${isToday && view === "week" ? "text-accent" : ""}`}
          >
            {view === "day" ? column.resource.name : m.dayColumn(column.date)}
          </span>
          <ColumnStatus
            column={column}
            index={index}
            entries={entries}
            now={now}
            timeZone={timeZone}
          />
        </span>
        <span
          className={`shrink-0 self-start pt-0.5 text-xs font-semibold text-muted tabular-nums max-sm:hidden ${view === "week" ? "hidden" : ""}`}
        >
          {m.percent(Math.round(share * 100))}
        </span>
      </span>
      <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-[var(--tt-field)]">
        <span
          className="block h-full origin-left animate-tt-grow rounded-full bg-linear-to-r from-[color-mix(in_oklab,var(--accent)_70%,white)] to-accent transition-[width] duration-(--tt-dur-3) ease-(--tt-ease)"
          style={{ width: `${Math.round(share * 100)}%` }}
        />
      </span>
    </div>
  );
}

/** One short line under a column's name: what is on now, how long it stays free, or the day's count. */
function ColumnStatus({
  column,
  index,
  entries,
  now,
  timeZone,
}: {
  column: Column;
  index: number;
  entries: Entry[];
  now: Now;
  timeZone: string;
}) {
  const line = "flex min-w-0 items-center gap-1.5 truncate text-xs";
  if (!isOpen(column)) return <span className={`${line} text-muted`}>{m.closed}</span>;
  const own = entries.filter((entry) => entry.column === index);
  if (column.date !== now.date)
    return (
      <span className={`${line} text-muted`}>
        {m.bookingCount(own.filter((entry) => entry.booking).length, column.date > now.date)}
      </span>
    );

  const { at } = now;
  const current = own.find(
    (entry) => Date.parse(entry.startsAt) <= at && at < Date.parse(entry.endsAt),
  );
  const ends = current && m.clock(current.endsAt, timeZone);
  if (current?.booking)
    return (
      <span className={`${line} font-medium text-accent`}>
        <LiveDot />
        {m.onNowUntil(ends!)}
      </span>
    );
  if (current) return <span className={`${line} text-muted`}>{m.blockedUntil(ends!)}</span>;
  const stretch = column.open.find((span) => span.start <= now.minute && now.minute < span.end);
  if (!stretch) {
    const later = column.open.find((span) => span.start > now.minute);
    const text = later ? m.opensAgain(dayTimeAt(later.start)) : m.doneForToday;
    return <span className={`${line} text-muted`}>{text}</span>;
  }
  const next = own
    .filter((entry) => Date.parse(entry.startsAt) > at)
    .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))[0];
  const nextMinute = next && now.minute + (Date.parse(next.startsAt) - at) / MS_PER_MINUTE;
  const isLastStretch = stretch === column.open.at(-1);
  return (
    <span className={`${line} font-medium text-accent`}>
      <span aria-hidden className="size-1.5 shrink-0 rounded-full border border-accent" />
      {nextMinute !== undefined && nextMinute < stretch.end
        ? m.freeUntil(m.clock(next!.startsAt, timeZone))
        : isLastStretch
          ? m.freeRestOfDay
          : m.freeUntil(dayTimeAt(stretch.end))}
    </span>
  );
}

/** A dot with a soft ring that keeps growing: something is happening right now. */
function LiveDot() {
  return (
    <span aria-hidden className="relative grid size-1.5 shrink-0 place-items-center">
      <span className="absolute inset-0 animate-tt-breathe rounded-full bg-current" />
      <span className="size-1.5 rounded-full bg-current" />
    </span>
  );
}

function takenShare(column: Column, index: number, rows: number[], entries: Entry[]) {
  if (!isOpen(column)) return 0;
  const open = rows.filter((minute) => isOpenAt(column, minute)).length;
  const taken = entries
    .filter((entry) => entry.column === index)
    .reduce((sum, entry) => sum + entry.last - entry.first + 1, 0);
  return open === 0 ? 0 : Math.min(taken / open, 1);
}

function FreeSlots({
  column,
  index,
  rows,
  entries,
  timeZone,
  now,
  onSlotPress,
  onHover,
}: Props & { column: Column; index: number; now: Now; onHover: (at?: Hovered) => void }) {
  const starts = onSlotPress ? startRows(column, index, rows, entries, now) : new Set<number>();
  const where = `${column.resource.name}, ${m.dayColumn(column.date)}`;

  return rows.map((minute, row) => {
    if (!isOpenAt(column, minute)) return null;
    const lines = `shadow-[inset_1px_0_0_var(--tt-line)] ${minute % MINUTES_PER_HOUR === 0 ? "border-t border-[var(--tt-line)]" : "border-t border-dashed border-[var(--tt-line)]/70"}`;
    const style = { gridColumn: index + FIRST_CELL, gridRow: row + FIRST_CELL };
    if (!starts.has(minute))
      return <div key={minute} aria-hidden className={lines} style={style} />;
    const time = localTimeAt(minute);
    const hover = () => onHover({ column: index, minute });
    return (
      <button
        key={minute}
        type="button"
        data-free-slot
        aria-label={m.freeSlot(where, time)}
        className={`cursor-pointer outline-none focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset active:scale-[0.99] ${lines}`}
        style={style}
        onPointerEnter={hover}
        onFocus={hover}
        onBlur={() => onHover(undefined)}
        onClick={() =>
          onSlotPress?.({
            resource: column.resource,
            startsAt: instantInZone(column.date, time, timeZone).toISOString(),
            timeZone,
          })
        }
      />
    );
  });
}

/** A break between two Open Stretches, striped like a closed day. */
function ClosedGaps({ column, index, rows }: { column: Column; index: number; rows: number[] }) {
  if (!isOpen(column)) return null;
  const gaps: [number, number][] = [];
  rows.forEach((minute, row) => {
    if (isOpenAt(column, minute)) return;
    const last = gaps.at(-1);
    if (last && last[1] === row) last[1] = row + 1;
    else gaps.push([row, row + 1]);
  });
  return gaps.map(([first, end]) => (
    <div
      key={first}
      aria-hidden
      className="mx-1 my-0.5 animate-tt-fade rounded-xl bg-[var(--tt-field)] tt-striped tt-tone-off"
      style={{
        gridColumn: index + FIRST_CELL,
        gridRow: `${first + FIRST_CELL} / ${end + FIRST_CELL}`,
      }}
    />
  ));
}

function EntryCard({
  present,
  order,
  timeZone,
  columns,
  filter,
  now,
  onBookingPress,
}: Props & { present: Present<Entry>; order: number; now: Now }) {
  const { item: entry, isNew, isLeaving } = present;
  const { booking } = entry;
  const { resource, date } = columns[entry.column]!;
  const { startedBefore, endsLater } = acrossMidnight(entry, date, timeZone);
  const who = booking?.customerName ?? entry.reason ?? m.states.BLOCKED;
  const isTall = entry.last - entry.first + 1 >= ROWS_FOR_PHONE;
  const isDimmed = filter !== undefined && filter !== entry.state;
  const { at } = now;
  const isOnNow = booking && Date.parse(entry.startsAt) <= at && at < Date.parse(entry.endsAt);
  const owes = booking && booking.balance.amount > 0;
  const MidnightIcon = startedBefore ? ArrowUpToLine : endsLater ? ArrowDownToLine : undefined;
  const card = (
    <>
      <span className="flex min-w-0 items-center gap-1 font-semibold tabular-nums">
        <StateIcon state={entry.state} />
        <span className="truncate">
          {startedBefore
            ? m.fromBefore(entry.startsAt, entry.endsAt, timeZone)
            : endsLater
              ? m.continuesTo(entry.startsAt, entry.endsAt, timeZone)
              : m.window(entry.startsAt, entry.endsAt, timeZone)}
        </span>
        {MidnightIcon && <MidnightIcon aria-hidden size={12} className="shrink-0 opacity-70" />}
      </span>
      <span className="flex min-w-0 items-center gap-1.5 font-medium">
        {booking && <Avatar name={booking.customerName} size={22} className="shadow-none!" />}
        <span className="truncate">{who}</span>
      </span>
      {owes && (
        <span
          role="img"
          aria-label={m.balanceOwed}
          className="absolute end-2 top-2 size-2 rounded-full bg-[var(--tt-tone-watch)] ring-2 ring-white/70"
        />
      )}
      {isTall && booking && (
        <span className="inline-flex items-center gap-1 truncate opacity-80 tabular-nums">
          <Phone aria-hidden size={11} />
          {phoneShown(booking.customerPhone)}
        </span>
      )}
      {isOnNow && (
        <span className="mt-auto inline-flex items-center gap-1 self-start rounded-full bg-[var(--tt-tone)] px-1.5 py-px text-[10px] font-semibold text-white">
          <LiveDot />
          {m.onNow}
        </span>
      )}
      {isNew && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-0 rounded-[inherit] tt-landed"
        />
      )}
    </>
  );
  const className = `relative z-10 mx-1 my-0.5 flex flex-col gap-0.5 overflow-hidden rounded-xl px-2 py-1.5 text-left text-xs outline-none focus-visible:ring-2 focus-visible:ring-focus animate-tt-card-in ${STATE_COLOURS[entry.state]} ${booking ? "cursor-pointer hover:z-20 hover:-translate-y-0.5 hover:shadow-[var(--tt-shadow-raised)] active:translate-y-0 active:scale-[0.99]" : ""} ${isOnNow ? "ring-2 ring-[color-mix(in_oklab,var(--tt-tone)_55%,transparent)]" : ""} ${isDimmed ? "opacity-25 saturate-0" : ""} ${isLeaving ? "tt-leaving" : ""}`;
  const style: CSSProperties = {
    gridColumn: entry.column + FIRST_CELL,
    gridRow: `${entry.first + FIRST_CELL} / ${entry.last + FIRST_CELL + 1}`,
    animationDelay: `${Math.min(order, MAX_STAGGER) * STAGGER_MS}ms`,
  };

  if (!booking)
    return (
      <div className={className} style={style} inert={isLeaving}>
        {card}
      </div>
    );
  return (
    <Tooltip delay={350} closeDelay={0}>
      <Focusable>
        <button
          type="button"
          className={className}
          style={style}
          inert={isLeaving}
          onClick={() => onBookingPress?.({ booking, resource, timeZone })}
        >
          {card}
        </button>
      </Focusable>
      <Tooltip.Content placement="end top" offset={8} className="max-w-xs p-0">
        <BookingDetails booking={booking} state={entry.state} timeZone={timeZone} />
      </Tooltip.Content>
    </Tooltip>
  );
}

/** What staff want to know at a glance: who, when, how it was booked and what is still owed. */
function BookingDetails({
  booking,
  state,
  timeZone,
}: {
  booking: Booking;
  state: CalendarState;
  timeZone: string;
}) {
  return (
    <div className="grid gap-2.5 p-3 text-sm">
      <div className="grid gap-0.5">
        <span className="font-semibold">{booking.customerName}</span>
        <span className="inline-flex items-center gap-1.5 text-xs text-muted tabular-nums">
          <Phone aria-hidden size={12} />
          {phoneShown(booking.customerPhone)}
        </span>
        <span className="text-xs text-muted">
          <ChannelLabel channel={booking.channel} size={12} />
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StatePill tone={STATE_TONES[state]} icon={STATE_ICONS[state]} label={m.states[state]} />
        <span className="text-xs text-muted tabular-nums">
          {m.window(booking.startsAt, booking.endsAt, timeZone)}
        </span>
      </div>
      <dl className="grid grid-cols-3 gap-2 border-t border-[var(--tt-line)] pt-2.5 text-xs">
        {(
          [
            [m.price, booking.price, ""],
            [m.paid, booking.paid, ""],
            [m.balance, booking.balance, booking.balance.amount > 0 ? TONE_CLASS.watch : ""],
          ] as const
        ).map(([label, money, tone]) => (
          <div key={label} className="grid gap-0.5">
            <dt className="text-muted">{label}</dt>
            <dd className={`font-semibold tabular-nums ${tone ? `${tone} tt-tone-text` : ""}`}>
              {formatMoney(money)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const NOW_REFRESH_MS = 60_000;
/** Where the current time sits when the grid opens: a third of the way down, so what's next shows. */
const NOW_FROM_TOP = 1 / 3;

/** The venue's date and minute now, moved on once a minute. */
function readNow(timeZone: string): Now {
  const at = new Date();
  return { ...onVenueClock(at, timeZone), at: at.getTime() };
}

function useVenueNow(timeZone: string) {
  const [now, setNow] = useState(() => readNow(timeZone));
  useEffect(() => {
    const timer = setInterval(() => setNow(readNow(timeZone)), NOW_REFRESH_MS);
    return () => clearInterval(timer);
  }, [timeZone]);
  return now;
}

/** Where now falls among the rows: the row it is in and how far through that row. */
function nowAt(rows: number[], now: Now) {
  const row = rows.findLastIndex((minute) => minute <= now.minute);
  const step = rows[1] !== undefined ? rows[1] - rows[0]! : MINUTES_PER_HOUR;
  if (row < 0 || now.minute >= rows.at(-1)! + step) return undefined;
  return { row, offset: (now.minute - rows[row]!) / step };
}

/** Time already gone is greyed, so the eye goes to what is still ahead. */
function PastShade({ columns, rows, now }: { columns: Column[]; rows: number[]; now: Now }) {
  const at = nowAt(rows, now);
  return columns.map((column, index) => {
    if (!isOpen(column) || column.date > now.date) return null;
    const span =
      column.date < now.date ? rows.length : at ? at.row : now.minute < rows[0]! ? 0 : rows.length;
    if (span <= 0) return null;
    return (
      <div
        key={index}
        aria-hidden
        className="pointer-events-none relative z-[5] bg-[color-mix(in_oklab,var(--tt-canvas)_55%,transparent)]"
        style={{ gridColumn: index + FIRST_CELL, gridRow: `${FIRST_CELL} / span ${span}` }}
      />
    );
  });
}

/** A red line across today's columns at the current time: the one loud thing on the calendar. */
function NowLine({ columns, rows, now }: { columns: Column[]; rows: number[]; now: Now }) {
  const line = useRef<HTMLDivElement>(null);
  const first = columns.findIndex((column) => column.date === now.date);
  const at = nowAt(rows, now);
  const isShown = first >= 0 && at !== undefined;

  useEffect(() => {
    const scroller = line.current?.closest<HTMLElement>("[data-calendar-scroll]");
    if (!scroller || !line.current) return;
    const ahead = line.current.offsetTop - scroller.clientHeight * NOW_FROM_TOP;
    scroller.scrollTo?.({ top: Math.max(ahead, 0), behavior: "smooth" });
    // Once, when the calendar first shows today; later minutes shouldn't move the grid.
  }, [isShown]);

  if (!isShown) return null;
  const span = columns.filter((column) => column.date === now.date).length;
  const top = `calc(${ROW_HEIGHT} * ${at.offset})`;

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none relative z-30 h-0 self-start"
        style={{ gridColumn: 1, gridRow: at.row + FIRST_CELL, top }}
      >
        <span className="absolute -top-2.5 end-1 rounded-full bg-[color-mix(in_oklab,var(--danger)_90%,black)] px-1.5 py-0.5 text-[10px] leading-none font-semibold text-white tabular-nums">
          {localTimeAt(now.minute)}
        </span>
      </div>
      <div
        ref={line}
        aria-hidden
        className="pointer-events-none relative z-30 h-0 self-start"
        style={{
          gridColumn: `${first + FIRST_CELL} / span ${span}`,
          gridRow: at.row + FIRST_CELL,
          top,
        }}
      >
        <div className="absolute inset-x-0 -top-px h-0.5 origin-left animate-tt-grow rounded-full bg-danger" />
        <div className="absolute -start-1.5 -top-[5px] size-3">
          <span className="absolute inset-0 animate-tt-breathe rounded-full bg-danger" />
          <span className="absolute inset-0 rounded-full bg-danger ring-2 ring-[var(--tt-panel)]" />
        </div>
      </div>
    </>
  );
}
