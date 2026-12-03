import { LONGEST_ONLINE_MAX_MINUTES } from "@turftap/contract";
import { useLayoutEffect, useRef } from "react";
import { Label, Slider, SliderThumb, SliderTrack } from "react-aria-components";

import dates from "../../i18n/en/dates";
import m from "../../i18n/en/resources";

const MINUTES_PER_HOUR = 60;
const HOURS = Array.from(
  { length: LONGEST_ONLINE_MAX_MINUTES / MINUTES_PER_HOUR },
  (_, index) => index + 1,
);

const at = (minutes: number) => `${(minutes / LONGEST_ONLINE_MAX_MINUTES) * 100}%`;

type Props = {
  slotMinutes: number;
  value: number;
  onChange: (minutes: number) => void;
  /** Where it sits in a form, to tell it apart from the slot length. */
  className?: string;
};

/** D-104: the Longest online booking, one block per slot along 6 hours, dragged or tapped. */
export function LongestOnlineTrack({ slotMinutes, value, onChange, className = "" }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const length = dates.length(value);
  // react-aria reads the value as minutes; screen readers should hear "3 hours".
  useLayoutEffect(() => input.current?.setAttribute("aria-valuetext", length));
  const blocks = Array.from(
    { length: LONGEST_ONLINE_MAX_MINUTES / slotMinutes },
    (_, index) => index * slotMinutes,
  );

  return (
    <Slider
      value={value}
      // From 0, so each block's right edge is where the thumb stops; one slot is the least.
      minValue={0}
      maxValue={LONGEST_ONLINE_MAX_MINUTES}
      step={slotMinutes}
      onChange={(picked) => onChange(Math.max(slotMinutes, picked as number))}
      className={`grid min-w-0 gap-1.5 ${className}`}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <Label className="text-sm font-medium">{m.longest.label}</Label>
        <span className="text-xl font-semibold tracking-tight text-[color-mix(in_oklab,var(--tt-hue,var(--accent))_80%,black)] tabular-nums">
          {m.longest.upTo(length)}
        </span>
      </div>
      <SliderTrack className="group/track relative h-11 w-full cursor-pointer">
        {blocks.map((start) => (
          <span
            key={start}
            aria-hidden
            className={`absolute top-1/2 h-7 -translate-y-1/2 rounded-[4px] transition-[background-color,scale] duration-(--tt-dur-2) ease-(--tt-ease) ${start < value ? "bg-[var(--tt-hue,var(--accent))] group-hover/track:scale-y-110" : "bg-[var(--tt-field)] group-hover/track:bg-[var(--tt-hover)]"}`}
            style={{ left: at(start), width: `calc(${at(slotMinutes)} - 3px)` }}
          />
        ))}
        <SliderThumb
          inputRef={input}
          className="group top-1/2 grid h-11 w-8 cursor-grab place-items-center outline-none data-dragging:cursor-grabbing"
        >
          <span
            aria-hidden
            className="h-9 w-3 rounded-full border-2 border-[var(--tt-hue,var(--accent))] bg-[var(--tt-panel)] shadow-md transition-[scale,box-shadow] duration-(--tt-dur-1) group-hover:scale-110 group-data-dragging:scale-125 group-data-focus-visible:ring-4 group-data-focus-visible:ring-focus/40"
          />
        </SliderThumb>
      </SliderTrack>
      <span aria-hidden className="relative h-4 text-[0.7rem] text-muted tabular-nums">
        {HOURS.map((hour) => (
          <span
            key={hour}
            className={`absolute -translate-x-full pe-0.5 transition-colors duration-(--tt-dur-2) ${hour * MINUTES_PER_HOUR <= value ? "font-medium text-foreground" : ""}`}
            style={{ left: at(hour * MINUTES_PER_HOUR) }}
          >
            {m.longest.mark(hour)}
          </span>
        ))}
      </span>
      <p className="text-xs text-muted">{m.longest.hint}</p>
    </Slider>
  );
}
