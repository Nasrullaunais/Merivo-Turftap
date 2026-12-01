import { Label, Switch } from "@heroui/react";
import { localTimeAt, minuteOfDay, type OpeningHours } from "@turftap/contract";
import { CopyPlus } from "lucide-react";
import { useLayoutEffect, useRef } from "react";
import { Checkbox, CheckboxGroup, Slider, SliderThumb, SliderTrack } from "react-aria-components";

import { sweepIndex } from "../../components/look";
import { PILL } from "../../components/Pills";
import m from "../../i18n/en/venues";
import type { DayHours, OpeningHoursState } from "./useOpeningHours";

const MINUTES_PER_DAY = 1440;
const STEP_MINUTES = 30;
const HOUR_MARKS = [0, 6, 12, 18, 24];

type Props = {
  hours: OpeningHoursState;
  /** Other venues whose hours can be copied in one press. */
  copies?: { name: string; openingHours: OpeningHours[] }[];
};

/** A week's opening hours set by dragging, never typed: one track for every day, or one a day. */
export function HoursEditor({ hours, copies = [] }: Props) {
  const lead = hours.days.find((day) => day.open) ?? hours.days[0]!;
  const noneOpen = !hours.days.some((day) => day.open);
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <Switch isSelected={hours.same} onChange={hours.setSame}>
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb />
            </Switch.Control>
            <Label>{m.sameEveryDay}</Label>
          </Switch.Content>
        </Switch>
        {copies.length > 0 && (
          <div role="group" aria-label={m.copyHours} className="flex flex-wrap gap-1.5">
            {copies.map((venue) => (
              <button
                key={venue.name}
                type="button"
                onClick={() => hours.copy(venue.openingHours)}
                className="inline-flex h-8 cursor-pointer pointer-coarse:h-11 pointer-coarse:px-4 items-center gap-1.5 rounded-full border border-dashed border-[var(--tt-line-strong)] px-3 text-xs font-medium text-muted outline-none tt-t1 hover:border-accent hover:bg-accent-soft hover:text-accent-soft-foreground focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97]"
              >
                <CopyPlus aria-hidden size={14} />
                {m.likeVenue(venue.name)}
              </button>
            ))}
          </div>
        )}
      </div>

      {hours.same ? (
        <div className="grid gap-4 rounded-2xl bg-[var(--tt-field)]/60 p-4">
          <CheckboxGroup
            aria-label={m.openDays}
            value={hours.days.filter((day) => day.open).map((day) => String(day.weekday))}
            onChange={(picked) =>
              hours.days.forEach((day) =>
                hours.change(day.weekday, { open: picked.includes(String(day.weekday)) }),
              )
            }
            className="flex flex-wrap gap-1.5"
          >
            {hours.days.map((day) => (
              <Checkbox
                key={day.weekday}
                value={String(day.weekday)}
                aria-label={m.openOn(m.weekdays[day.weekday - 1]!)}
                className={`${PILL} min-w-12 justify-center px-3`}
              >
                {m.shortDays[day.weekday - 1]}
              </Checkbox>
            ))}
          </CheckboxGroup>
          {noneOpen ? (
            <p className="animate-tt-rise text-sm font-medium tt-tone-watch tt-tone-text">
              {m.noDaysOpen}
            </p>
          ) : (
            <div className="grid gap-1">
              <div className="flex items-baseline justify-between gap-3">
                <TimeSpan opens={lead.opens} closes={lead.closes} large />
              </div>
              <HoursTrack
                day={lead}
                name={m.everyDay}
                opensLabel={m.opensLabel}
                closesLabel={m.closesLabel}
                onChange={(fields) => hours.change(lead.weekday, fields)}
                large
              />
            </div>
          )}
        </div>
      ) : (
        <ul className="grid gap-1 tt-sweep">
          {hours.days.map((day, index) => {
            const name = m.weekdays[day.weekday - 1]!;
            return (
              <li
                key={day.weekday}
                style={sweepIndex(index)}
                className="grid grid-cols-[3.75rem_minmax(0,1fr)] items-center gap-x-3 gap-y-0.5 sm:grid-cols-[3.75rem_minmax(0,1fr)_7.5rem]"
              >
                <Checkbox
                  aria-label={m.openOn(name)}
                  isSelected={day.open}
                  onChange={(open) => hours.change(day.weekday, { open })}
                  className={`${PILL} justify-center px-0`}
                >
                  {m.shortDays[day.weekday - 1]}
                </Checkbox>
                {day.open ? (
                  <HoursTrack
                    day={day}
                    name={name}
                    opensLabel={m.opensOn(name)}
                    closesLabel={m.closesOn(name)}
                    onChange={(fields) => hours.change(day.weekday, fields)}
                  />
                ) : (
                  <span
                    aria-hidden
                    className="h-2 animate-tt-fade rounded-full tt-striped tt-tone-off bg-[var(--tt-field)]"
                  />
                )}
                <span className="col-start-2 text-sm sm:col-start-3 sm:text-end">
                  {day.open ? (
                    <TimeSpan opens={day.opens} closes={day.closes} />
                  ) : (
                    <span className="text-muted">{m.closedDay}</span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function TimeSpan({ opens, closes, large }: { opens: string; closes: string; large?: boolean }) {
  const length = minuteOfDay(closes) - minuteOfDay(opens);
  return (
    <span className="inline-flex items-baseline gap-2 tabular-nums">
      <span className={large ? "text-2xl font-semibold tracking-tight" : "font-medium"}>
        {m.hoursSpan(opens, closes)}
      </span>
      {large && <span className="text-sm text-muted">{m.hoursLength(length)}</span>}
    </span>
  );
}

const percent = (minute: number) => `${(minute / MINUTES_PER_DAY) * 100}%`;

type TrackProps = {
  day: DayHours;
  name: string;
  opensLabel: string;
  closesLabel: string;
  onChange: (fields: Pick<DayHours, "opens" | "closes">) => void;
  large?: boolean;
};

/** A day from midnight to midnight; the filled part is when it's open. Arrow keys move by 30 min. */
function HoursTrack({ day, name, opensLabel, closesLabel, onChange, large }: TrackProps) {
  const opens = minuteOfDay(day.opens);
  const closes = minuteOfDay(day.closes);
  return (
    <Slider
      aria-label={name}
      value={[opens, closes]}
      minValue={0}
      maxValue={MINUTES_PER_DAY}
      step={STEP_MINUTES}
      onChange={(value) => {
        const [from, to] = value as number[];
        if (from! >= to!) return;
        onChange({ opens: localTimeAt(from!), closes: localTimeAt(to!) });
      }}
      className="grid min-w-0 gap-1"
    >
      <SliderTrack className={`relative w-full ${large ? "h-11" : "h-9"}`}>
        <span
          aria-hidden
          className={`absolute inset-x-0 top-1/2 -translate-y-1/2 rounded-full bg-[var(--tt-field)] ${large ? "h-3" : "h-2"}`}
        />
        <span
          aria-hidden
          className={`absolute top-1/2 -translate-y-1/2 rounded-full bg-accent transition-[left,right] duration-(--tt-dur-1) ${large ? "h-3" : "h-2"}`}
          style={{ left: percent(opens), right: `calc(100% - ${percent(closes)})` }}
        />
        <Thumb index={0} label={opensLabel} time={day.opens} large={large} />
        <Thumb index={1} label={closesLabel} time={day.closes} large={large} />
      </SliderTrack>
      {large && (
        <span aria-hidden className="relative h-4 text-[0.7rem] text-muted tabular-nums">
          {HOUR_MARKS.map((hour) => (
            <span
              key={hour}
              className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
              style={{ left: percent(hour * 60) }}
            >
              {String(hour).padStart(2, "0")}
            </span>
          ))}
        </span>
      )}
    </Slider>
  );
}

function Thumb({
  index,
  label,
  time,
  large,
}: {
  index: number;
  label: string;
  time: string;
  large?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  // react-aria reads the value as a number of minutes; screen readers should hear "06:00".
  useLayoutEffect(() => input.current?.setAttribute("aria-valuetext", time));
  return (
    <SliderThumb
      index={index}
      inputRef={input}
      aria-label={label}
      className="group top-1/2 grid size-8 cursor-grab place-items-center outline-none data-dragging:cursor-grabbing"
    >
      <span
        aria-hidden
        className={`rounded-full border-2 border-accent bg-[var(--tt-panel)] shadow-md transition-[scale,box-shadow] duration-(--tt-dur-1) group-hover:scale-110 group-data-dragging:scale-125 group-data-focus-visible:ring-4 group-data-focus-visible:ring-focus/40 ${large ? "size-6" : "size-5"}`}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute bottom-full mb-0.5 scale-90 rounded-md bg-foreground px-1.5 py-0.5 text-[0.7rem] font-semibold text-background tabular-nums opacity-0 transition-[opacity,scale] duration-(--tt-dur-1) group-hover:scale-100 group-hover:opacity-100 group-data-dragging:scale-100 group-data-dragging:opacity-100 group-data-focus-visible:scale-100 group-data-focus-visible:opacity-100"
      >
        {time}
      </span>
    </SliderThumb>
  );
}
