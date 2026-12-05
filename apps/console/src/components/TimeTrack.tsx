import { dayTimeAt } from "@turftap/contract";
import { type ReactNode, useLayoutEffect, useRef } from "react";
import { Slider, SliderThumb, SliderTrack } from "react-aria-components";

import { trackPercent } from "./trackPercent";

type Props = {
  /** The whole track's name, such as "Monday". */
  label: string;
  /** One thumb for a single time, two for a span; each is heard as its label and "06:00". */
  thumbs: { label: string; minute: number }[];
  min: number;
  max: number;
  step: number;
  onChange: (minutes: number[]) => void;
  large?: boolean;
  /** The part to fill, in minutes; two thumbs fill between them unless this says otherwise. */
  fill?: [number, number];
  /** The fill's look: the accent unless given, such as a Blocked Time's grey stripes. */
  fillClassName?: string;
  /** Drawn on the rail behind the fill, such as the day's bookings; place them with `trackPercent`. */
  behind?: ReactNode;
  /** Minutes to write under the track, such as every 6 hours. */
  marks?: number[];
};

/** Times picked by dragging or with arrow keys along a day, never typed (console-design.md §9). */
export function TimeTrack({
  label,
  thumbs,
  min,
  max,
  step,
  onChange,
  large,
  fill,
  fillClassName = "bg-accent",
  behind,
  marks,
}: Props) {
  const values = thumbs.map((thumb) => thumb.minute);
  const [from, to] = fill ?? (values.length === 2 ? [values[0]!, values[1]!] : [min, min]);
  const rail = large ? "h-3" : "h-2";
  const at = (minute: number) => trackPercent(minute, min, max);
  return (
    <Slider
      aria-label={label}
      value={values}
      minValue={min}
      maxValue={max}
      step={step}
      onChange={(value) => onChange(Array.isArray(value) ? value : [value])}
      className="grid min-w-0 gap-1"
    >
      <SliderTrack className={`relative w-full ${large ? "h-11" : "h-9"}`}>
        <span
          aria-hidden
          className={`absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden rounded-full bg-[var(--tt-field)] ${rail}`}
        >
          {behind}
        </span>
        {to > from && (
          <span
            aria-hidden
            className={`absolute top-1/2 -translate-y-1/2 rounded-full transition-[left,right] duration-(--tt-dur-1) ${rail} ${fillClassName}`}
            style={{ left: at(from), right: `calc(100% - ${at(to)})` }}
          />
        )}
        {thumbs.map((thumb, index) => (
          <Thumb
            key={index}
            index={index}
            label={thumb.label}
            minute={thumb.minute}
            large={large}
          />
        ))}
      </SliderTrack>
      {marks && (
        <span aria-hidden className="relative h-4 text-[0.7rem] text-muted tabular-nums">
          {marks.map((minute) => (
            <span
              key={minute}
              className="absolute -translate-x-1/2 first:translate-x-0 last:-translate-x-full"
              style={{ left: at(minute) }}
            >
              {dayTimeAt(minute).slice(0, 2)}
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
  minute,
  large,
}: {
  index: number;
  label: string;
  minute: number;
  large?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  // Past 1440 is after midnight: 1500 reads "01:00".
  const time = dayTimeAt(minute);
  // react-aria reads the value as a number of minutes; screen readers should hear "06:00".
  useLayoutEffect(() => input.current?.setAttribute("aria-valuetext", time));
  return (
    <SliderThumb
      index={index}
      inputRef={input}
      aria-label={label}
      className="group top-1/2 grid size-8 cursor-grab place-items-center outline-none pointer-coarse:size-11 data-dragging:cursor-grabbing"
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
