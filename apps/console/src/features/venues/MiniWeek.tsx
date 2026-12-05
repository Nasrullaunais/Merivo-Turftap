import { type OpenStretch, stretchesOf } from "@turftap/contract";

import m from "../../i18n/en/venues";
import { onDayBar, stretchTimes } from "./venueModel";

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7];

type Props = {
  openingHours: OpenStretch[];
  /** Today's weekday on the venue's clock, marked in the accent. */
  today?: number;
  /** Bars grow in after this delay, so they follow their card in. */
  delay?: number;
  /** Shorter bars, to sit inside a small tile. */
  compact?: boolean;
  className?: string;
};

/** The week as seven small columns, each filled where the day is open: a timetable at a glance. */
export function MiniWeek({ openingHours, today, delay = 0, compact, className = "" }: Props) {
  const days = WEEKDAYS.map((weekday) => ({
    weekday,
    spans: stretchesOf(openingHours, weekday),
  }));
  return (
    <div
      role="img"
      aria-label={`${m.weekLabel}. ${days
        .map(({ weekday, spans }) =>
          m.weekDay(
            m.weekdays[weekday - 1]!,
            spans.length > 0 ? m.stretches(stretchTimes(openingHours, weekday)) : null,
            weekday === today,
          ),
        )
        .join("; ")}`}
      className={`grid grid-cols-7 gap-1.5 ${className}`}
    >
      {days.map(({ weekday, spans }, index) => {
        const isToday = weekday === today;
        return (
          <div key={weekday} className="grid justify-items-center gap-1">
            <span
              aria-hidden
              className={`relative w-full max-w-5 ${compact ? "h-5" : "h-9"} overflow-hidden rounded-[5px] ${spans.length > 0 ? "bg-[var(--tt-field)]" : "tt-striped tt-tone-off bg-[var(--tt-field)]"}`}
            >
              {spans.map((span) => {
                const { from, to } = onDayBar(span);
                return (
                  <span
                    key={span.start}
                    className={`absolute inset-x-0 origin-top animate-tt-bar-up rounded-[4px] ${isToday ? "bg-accent" : "bg-[color-mix(in_oklab,var(--tt-hue-place)_45%,var(--tt-panel))]"}`}
                    style={{
                      top: `${from * 100}%`,
                      bottom: `${100 - to * 100}%`,
                      animationDelay: `${delay + index * 40}ms`,
                    }}
                  />
                );
              })}
            </span>
            <span
              aria-hidden
              className={`text-[0.65rem] leading-none font-medium ${isToday ? "text-accent" : "text-muted"}`}
            >
              {m.letters[index]}
            </span>
          </div>
        );
      })}
    </div>
  );
}
