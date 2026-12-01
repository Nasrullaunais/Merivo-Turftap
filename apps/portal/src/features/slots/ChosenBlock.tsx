import type { Money } from "@turftap/contract";
import { formatMoney } from "@turftap/ui";
import { ArrowRight, Minus, Plus, X, type LucideIcon } from "lucide-react";
import { useEffect, useEffectEvent, useRef, useState } from "react";

import common from "../../i18n/en/common";
import m from "../../i18n/en/slots";
import { prefersCalm } from "../../lib/motion/viewTransition";
import { Clock } from "./Clock";
import type { Selection } from "./selection";

/** Long enough for the Book press to play before the next page opens. */
const BOOK_PRESS_MS = 460;
/** The block counts as on screen while this much of it shows below the top bar. */
const SEEN_RATIO = 0.6;
const TOP_BAR_PX = 64;

/** Whether + can add one more slot, and if not, why. */
export type Longer = "yes" | "checking" | "notFree" | "longest";

type Props = {
  choice: Selection;
  endsAt: string;
  /** "Wed 2 Dec" */
  day: string;
  timeZone: string;
  slotMinutes: number;
  longestMinutes: number;
  total?: Money;
  longer: Longer;
  onLength: (count: number) => void;
  onClear: () => void;
  onBook: () => void;
  /** Told whether the block is on screen, so the Book bar shows only when it isn't. */
  onSeen: (seen: boolean) => void;
};

/**
 * BKG-02: the chosen time as a matchday ticket, from start to end, with − and +, × and Book.
 * The stub with Book tears off below on phones and to the right on wider screens.
 */
export function ChosenBlock(props: Props) {
  const { choice, endsAt, day, timeZone, slotMinutes, longestMinutes, total, longer } = props;
  const { onLength, onClear, onBook, onSeen } = props;
  const slotLength = common.lengthOf(slotMinutes);
  const shown = useKept(total);
  const [going, setGoing] = useState(false);
  const ref = useSeen(onSeen);

  const hint =
    longer === "notFree"
      ? m.nextNotFree
      : longer === "longest"
        ? m.longestOnline(common.lengthOf(longestMinutes))
        : m.tapToGrow;

  const book = () => {
    if (prefersCalm()) return onBook();
    setGoing(true);
    window.setTimeout(onBook, BOOK_PRESS_MS);
  };

  return (
    <div ref={ref} role="group" aria-label={m.yourTime} inert={going} className="tt-ticket-glow">
      <div
        data-going={going}
        className="tt-ticket-chosen tt-shine grid grid-rows-[auto_var(--tt-stub-h)] [--tt-stub-h:5.5rem] [--tt-stub-w:17rem] sm:grid-cols-[1fr_var(--tt-stub-w)] sm:grid-rows-1"
      >
        <button
          type="button"
          aria-label={m.clear}
          onClick={onClear}
          className="tt-clear absolute top-3.5 right-3.5 z-10"
        >
          <X size={18} aria-hidden />
        </button>

        <div className="flex min-w-0 flex-col gap-4 p-5 pr-14 sm:gap-5 sm:p-6 sm:pr-6 lg:flex-row lg:items-end lg:justify-between lg:gap-8 lg:p-7">
          <div className="grid gap-2">
            <p className="text-sm font-semibold text-sky">{day}</p>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Clock
                at={choice.startsAt}
                timeZone={timeZone}
                className="text-[2.75rem] sm:text-5xl lg:text-6xl"
              />
              <ArrowRight size={26} strokeWidth={2.5} aria-hidden className="text-sky" />
              <span key={endsAt} className="inline-block animate-tt-rise">
                <Clock
                  at={endsAt}
                  timeZone={timeZone}
                  className="text-[2.75rem] sm:text-5xl lg:text-6xl"
                />
              </span>
            </p>
          </div>

          <div className="grid w-full max-w-sm gap-3 lg:w-72 lg:pb-1">
            <div className="flex items-center gap-3">
              <Step
                icon={Minus}
                label={m.shorter(slotLength)}
                off={choice.count === 1}
                onPress={() => onLength(choice.count - 1)}
              />
              <div className="grid min-w-0 flex-1 gap-2">
                <span key={choice.count} className="animate-tt-fade text-sm font-semibold">
                  {common.lengthOf(choice.count * slotMinutes)}
                </span>
                <Pieces
                  count={choice.count}
                  most={Math.round(longestMinutes / slotMinutes)}
                  nextTaken={longer === "notFree"}
                />
              </div>
              <Step
                icon={Plus}
                label={m.longer(slotLength)}
                off={longer === "notFree" || longer === "longest"}
                busy={longer === "checking"}
                onPress={() => onLength(choice.count + 1)}
              />
            </div>

            <p key={hint} className="animate-tt-fade text-xs text-white/70">
              {hint}
            </p>
          </div>
        </div>

        <div className="relative flex items-center justify-between gap-4 px-5 sm:grid sm:content-center sm:justify-items-stretch sm:px-6">
          <span
            aria-hidden
            className="tt-perforation absolute inset-x-4 top-0 h-[1.5px] sm:inset-x-auto sm:inset-y-4 sm:left-0 sm:h-auto sm:w-[1.5px]"
          />
          <span className="min-h-8">
            {shown && (
              <span
                key={shown.amount}
                data-loading={!total}
                className="tt-display inline-block animate-tt-pop text-[2rem] transition-opacity data-[loading=true]:opacity-50 sm:text-4xl"
              >
                {formatMoney(shown)}
              </span>
            )}
          </span>
          <button type="button" onClick={book} className="tt-volt-button tt-book tt-book-ring">
            {m.book}
            <ArrowRight size={18} aria-hidden className="tt-book-arrow" />
          </button>
        </div>
      </div>
    </div>
  );
}

/** One piece per slot up to the online limit: the chosen ones lit, the next one hatched if taken. */
function Pieces({ count, most, nextTaken }: { count: number; most: number; nextTaken: boolean }) {
  return (
    <span aria-hidden className="flex gap-1">
      {Array.from({ length: most }, (_, index) => (
        <span
          key={index}
          data-piece={index < count ? "in" : index === count && nextTaken ? "taken" : "open"}
          className="tt-piece flex-1"
        />
      ))}
    </span>
  );
}

type StepProps = {
  icon: LucideIcon;
  label: string;
  off: boolean;
  /** Waiting for the server: looks ready so it doesn't flicker, but ignores presses. */
  busy?: boolean;
  onPress: () => void;
};

function Step({ icon: Icon, label, off, busy = false, onPress }: StepProps) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={off}
      aria-disabled={busy || undefined}
      onClick={() => !busy && onPress()}
      className="tt-step"
    >
      <Icon size={20} strokeWidth={2.5} aria-hidden />
    </button>
  );
}

/** The last price known, so a new length dims the old total instead of blanking it. */
function useKept(total?: Money) {
  const [kept, setKept] = useState(total);
  if (total && total.amount !== kept?.amount) setKept(total);
  return total ?? kept;
}

function useSeen(onSeen: (seen: boolean) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const report = useEffectEvent(onSeen);
  useEffect(() => {
    const block = ref.current;
    if (!block || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => entry && report(entry.intersectionRatio >= SEEN_RATIO),
      { threshold: [0, SEEN_RATIO, 1], rootMargin: `-${TOP_BAR_PX}px 0px 0px 0px` },
    );
    observer.observe(block);
    return () => observer.disconnect();
  }, []);
  return ref;
}
