import { Skeleton } from "@heroui/react";
import { addDays, onVenueClock } from "@turftap/ui";
import { CalendarDays, CalendarX2, ChevronDown } from "lucide-react";
import { type ReactNode, useState } from "react";

import m from "../i18n/en/walkIns";
import type { FreeTime } from "../lib/booking-times/freeTimes";
import { type FreeTimesQuery, useFreeTimes } from "../lib/booking-times/useFreeTimes";
import { Collapse } from "./Collapse";
import { CHOICE_PILL, CHOICE_PRESS, CHOICE_TILE, sweepIndex } from "./look";
import { TopicTile } from "./TopicTile";

/** How many of the soonest free times show before "Later times". */
const SOONEST_SHOWN = 9;

type Choosing<T> = { picked: T | undefined; onPick: (value: T) => void };

type TimeProps = Choosing<FreeTime> &
  FreeTimesQuery & {
    /** Lengths to offer when nothing is free; only shorter ones show. */
    lengths: number[];
    today: string;
    onOtherDay: () => void;
    onLength: (minutes: number) => void;
    /** BKG-11: the minute of the day to show times around, such as the booking's own start. */
    around?: number;
  };

/** Which times show at first: the soonest, or those nearest `around`, in order of the clock. */
function shownFirst(times: FreeTime[], around: number | undefined) {
  if (around === undefined) return 0;
  const after = times.findIndex(
    ({ slot, venue }) => onVenueClock(slot.startsAt, venue.timeZone).minute >= around,
  );
  const nearest = after === -1 ? times.length : after;
  const centred = nearest - Math.floor(SOONEST_SHOWN / 2);
  return Math.max(0, Math.min(centred, times.length - SOONEST_SHOWN));
}

/** TOD-02, BKG-11: the free start times of a day, the soonest or those near `around` first. */
export function TimeStep(props: TimeProps) {
  const { minutes, lengths, date, resources, picked, onPick, onLength } = props;
  const times = useFreeTimes(props);

  if (!times)
    return (
      <div role="status" aria-label={m.loadingTimes} className="grid grid-cols-3 gap-2">
        {Array.from({ length: SOONEST_SHOWN }, (_, index) => (
          <Skeleton key={index} className="h-16 rounded-xl" />
        ))}
      </div>
    );
  if (times.length === 0)
    return (
      <NothingFree
        minutes={minutes}
        when={date === props.today ? undefined : date}
        shorter={lengths.filter((length) => length < minutes)}
        onLength={onLength}
        onOtherDay={props.onOtherDay}
      />
    );

  const atManyVenues = new Set(resources.map((resource) => resource.venueId)).size > 1;
  const grid = (shown: FreeTime[]) => (
    <ul className="grid grid-cols-3 gap-2 tt-sweep">
      {shown.map((time, index) => (
        <li key={`${time.slot.startsAt}-${time.resource.id}`} style={sweepIndex(index)}>
          <TimeChoice
            time={time}
            withVenue={atManyVenues}
            isPicked={
              picked?.slot.startsAt === time.slot.startsAt &&
              picked.resource.id === time.resource.id
            }
            onPick={() => onPick(time)}
          />
        </li>
      ))}
    </ul>
  );
  const first = shownFirst(times, props.around);
  const last = first + SOONEST_SHOWN;
  return (
    <div className="grid">
      <MoreTimes label={m.earlierTimes} side="earlier">
        {first > 0 && grid(times.slice(0, first))}
      </MoreTimes>
      {grid(times.slice(first, last))}
      <MoreTimes label={m.laterTimes} side="later">
        {last < times.length && grid(times.slice(last))}
      </MoreTimes>
      <button
        type="button"
        onClick={props.onOtherDay}
        className={`${CHOICE_PRESS} mt-1 inline-flex h-10 items-center gap-1.5 justify-self-start rounded-lg px-2 text-sm font-medium text-accent hover:bg-accent-soft hover:text-accent-soft-foreground`}
      >
        <CalendarDays aria-hidden size={16} />
        {m.otherDay}
      </button>
    </div>
  );
}

type MoreTimesProps = { label: string; side: "earlier" | "later"; children: ReactNode };

/** Times folded away above or below the ones on show; nothing when there are none. */
function MoreTimes({ label, side, children }: MoreTimesProps) {
  const [isOpen, setOpen] = useState(false);
  if (!children) return null;
  const toggle = (
    <button
      type="button"
      aria-expanded={isOpen}
      onClick={() => setOpen(!isOpen)}
      className={`${CHOICE_PRESS} group inline-flex h-10 items-center gap-1.5 justify-self-start rounded-lg px-2 text-sm font-medium text-accent hover:bg-accent-soft hover:text-accent-soft-foreground ${side === "later" ? "mt-2" : "mb-2"}`}
    >
      {label}
      <ChevronDown
        aria-hidden
        size={16}
        className={`transition-transform duration-(--tt-dur-3) ${side === "earlier" ? "rotate-180 group-aria-expanded:rotate-0" : "group-aria-expanded:rotate-180"}`}
      />
    </button>
  );
  const folded = (
    <Collapse isOpen={isOpen}>
      <div className={side === "later" ? "p-1 pt-2" : "p-1 pb-2"}>{children}</div>
    </Collapse>
  );
  return side === "later" ? (
    <>
      {toggle}
      {folded}
    </>
  ) : (
    <>
      {folded}
      {toggle}
    </>
  );
}

type TimeChoiceProps = {
  time: FreeTime;
  withVenue: boolean;
  isPicked: boolean;
  onPick: () => void;
};

function TimeChoice({ time, withVenue, isPicked, onPick }: TimeChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={isPicked}
      onClick={onPick}
      className={`${CHOICE_TILE} grid h-full w-full content-start gap-0.5 px-3 py-2.5 text-start`}
    >
      <span className="text-lg font-semibold text-foreground tabular-nums">
        {m.clock(time.slot.startsAt, time.venue.timeZone)}
      </span>{" "}
      <span className="line-clamp-2 text-xs text-muted">{time.resource.name}</span>
      {withVenue && (
        <>
          {" "}
          <span className="line-clamp-2 text-xs text-muted">{time.venue.name}</span>
        </>
      )}
    </button>
  );
}

type NothingFreeProps = {
  minutes: number;
  /** The day asked about, when it isn't today. */
  when: string | undefined;
  shorter: number[];
  onLength: (minutes: number) => void;
  onOtherDay: () => void;
};

/** TOD-02: nothing free that day for that length, so a shorter one or another day is offered. */
function NothingFree({ minutes, when, shorter, onLength, onOtherDay }: NothingFreeProps) {
  return (
    <div className="grid animate-tt-rise justify-items-start gap-3 rounded-2xl border border-[var(--tt-line)] p-4">
      <p className="flex items-center gap-3 font-medium">
        <TopicTile hue="plain" icon={CalendarX2} size={32} />
        {m.nothingFree(minutes, when)}
      </p>
      <div className="flex flex-wrap gap-2">
        {shorter.length > 0 && (
          <div role="group" aria-label={m.shorter} className="flex flex-wrap gap-2">
            {shorter.map((length) => (
              <button
                key={length}
                type="button"
                onClick={() => onLength(length)}
                className={CHOICE_PILL}
              >
                {m.length(length)}
              </button>
            ))}
          </div>
        )}
        <button type="button" onClick={onOtherDay} className={`${CHOICE_PILL} gap-2`}>
          <CalendarDays aria-hidden size={16} />
          {m.otherDay}
        </button>
      </div>
    </div>
  );
}

/** How many days ahead a booking can be picked for, today included. */
const DAYS_OFFERED = 14;

export function DayStep({ today, picked, onPick }: Choosing<string> & { today: string }) {
  return (
    <ul className="grid grid-cols-4 gap-2 tt-sweep sm:grid-cols-7">
      {Array.from({ length: DAYS_OFFERED }, (_, index) => {
        const day = addDays(today, index);
        return (
          <li key={day} style={sweepIndex(index)}>
            <button
              type="button"
              aria-pressed={day === picked}
              aria-label={m.dayChoice(day, today)}
              onClick={() => onPick(day)}
              className={`${CHOICE_TILE} grid w-full justify-items-center gap-0.5 px-1 py-2`}
            >
              <span aria-hidden className="text-xs text-muted">
                {m.dayWord(day, today)}
              </span>
              <span aria-hidden className="text-lg font-semibold text-foreground tabular-nums">
                {m.dayNumber(day)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
