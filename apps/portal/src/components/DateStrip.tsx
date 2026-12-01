import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLayoutEffect, useRef } from "react";

import m from "../i18n/en/slots";

export type DayState = "open" | "closed" | "notOpen";

type Props = {
  dates: string[];
  value: string;
  /** Every day is open when left out. */
  stateOf?: (date: string) => DayState;
  onChange: (date: string) => void;
};

const SCROLL_SHARE = 0.8;

const alwaysOpen = (): DayState => "open";

/**
 * One fixture chip per day that can be picked, today first. A cobalt puck glides to the chosen one;
 * days the venue is shut are hatched, and Closed Dates keep a red dot.
 */
export function DateStrip({ dates, value, stateOf = alwaysOpen, onChange }: Props) {
  const strip = useRef<HTMLDivElement>(null);
  const puck = useGlidingPuck(strip, value);

  const scroll = (direction: 1 | -1) =>
    strip.current?.scrollBy({
      left: direction * strip.current.clientWidth * SCROLL_SHARE,
      behavior: "smooth",
    });

  return (
    <div className="relative -mx-4 sm:mx-0">
      <div
        ref={strip}
        className="tt-fixtures relative flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 pt-2 pb-4 [scrollbar-width:none] sm:scroll-px-14 sm:px-14"
      >
        <span ref={puck} aria-hidden className="tt-fixture-puck h-[5.75rem] w-[4.25rem]" />
        {dates.map((date, index) => {
          const state = stateOf(date);
          const on = date === value;
          const showMonth = index === 0 || m.dayOfMonth(date) === "1";
          return (
            <button
              key={date}
              type="button"
              aria-pressed={on}
              onClick={() => onChange(date)}
              data-state={state}
              className="tt-fixture group snap-start"
            >
              <span
                className={`text-xs font-semibold transition-colors duration-300 ${on ? "text-volt" : "text-muted"}`}
              >
                {index === 0 ? m.today : m.weekday(date)}
              </span>{" "}
              <span
                className={`tt-display text-[2rem] ${state === "open" || on ? "" : "line-through decoration-2"}`}
              >
                {m.dayOfMonth(date)}
              </span>{" "}
              <span
                className={`text-[11px] font-medium transition-colors duration-300 ${on ? "text-white/75" : "text-muted"}`}
              >
                {showMonth ? (
                  m.month(date)
                ) : (
                  <>
                    {" "}
                    <span className="sr-only">{m.month(date)}</span>
                  </>
                )}
              </span>
              {state !== "open" && <span className="sr-only">, {m.closedChip}</span>}
              {state === "closed" && (
                <span
                  aria-hidden
                  className="tt-tone-bad tt-dot absolute top-2 right-2 ring-2 ring-[var(--tt-panel)]"
                />
              )}
            </button>
          );
        })}
      </div>
      <StripArrow side="left" onPress={() => scroll(-1)} />
      <StripArrow side="right" onPress={() => scroll(1)} />
    </div>
  );
}

function StripArrow({ side, onPress }: { side: "left" | "right"; onPress: () => void }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={side === "left" ? m.earlier : m.later}
      onClick={onPress}
      className={`tt-t1 absolute top-[calc(50%-0.25rem)] hidden size-10 -translate-y-1/2 place-items-center rounded-full bg-[var(--tt-panel)] text-cobalt shadow-[var(--tt-shadow-card)] ring-1 ring-[var(--tt-line)] hover:bg-cobalt hover:text-white active:scale-90 sm:grid ${
        side === "left" ? "left-0" : "right-0"
      }`}
    >
      <Icon size={20} aria-hidden />
    </button>
  );
}

/** Moves the puck under the chosen chip: placed at once the first time, gliding after that. */
function useGlidingPuck(strip: React.RefObject<HTMLDivElement | null>, value: string) {
  const puck = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);
  useLayoutEffect(() => {
    const chosen = strip.current?.querySelector<HTMLElement>('[aria-pressed="true"]');
    const mark = puck.current;
    if (!mark) return;
    mark.style.visibility = chosen ? "" : "hidden";
    if (!chosen) return;
    mark.dataset.glide = String(placed.current);
    mark.style.translate = `${chosen.offsetLeft}px ${chosen.offsetTop}px`;
    placed.current = true;
    chosen.scrollIntoView?.({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [strip, value]);
  return puck;
}
