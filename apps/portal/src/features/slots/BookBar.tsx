import { Skeleton } from "@heroui/react";
import type { Money } from "@turftap/contract";
import { formatMoney } from "@turftap/ui";
import { ArrowRight, X } from "lucide-react";
import { useState } from "react";

import m from "../../i18n/en/slots";

type Props = {
  open: boolean;
  /** "6:00 PM – 8:00 PM" */
  times: string;
  /** "Fri 27 Nov" */
  day: string;
  price?: Money;
  onBook: () => void;
  onClear: () => void;
};

/**
 * A cobalt bar floating above the phone dock while the chosen ticket is scrolled away, with the
 * server's total. It keeps the last values while it slides away or a new price loads, so nothing blinks.
 */
export function BookBar({ open, times, day, price, onBook, onClear }: Props) {
  const [kept, setKept] = useState({ times, day, price });
  const next = { times, day, price: price ?? kept.price };
  const changed = (Object.keys(next) as (keyof typeof next)[]).some((k) => kept[k] !== next[k]);
  if (open && changed) setKept(next);
  const shown = open ? next : kept;

  return (
    <div
      inert={!open}
      data-open={open}
      style={{ viewTransitionName: "tt-book-bar" }}
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--tt-nav-space)+0.5rem)] z-30 translate-y-[calc(100%+1.5rem)] scale-95 px-3 opacity-0 transition-[translate,opacity,scale] duration-400 ease-[var(--tt-ease)] data-[open=true]:pointer-events-auto data-[open=true]:translate-y-0 data-[open=true]:scale-100 data-[open=true]:opacity-100 sm:bottom-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <div
        role="region"
        aria-label={m.book}
        className="tt-book-bar mx-auto flex max-w-xl items-center gap-3 p-2 pl-2.5"
      >
        <button type="button" aria-label={m.clear} onClick={onClear} className="tt-clear shrink-0">
          <X size={18} aria-hidden />
        </button>
        <div className="grid min-w-0 flex-1 gap-1">
          <span
            key={shown.times}
            className="tt-display animate-tt-fade truncate text-[1.375rem] sm:text-2xl"
          >
            {shown.times}
          </span>
          <span className="flex items-center gap-1.5 text-xs text-white/70">
            <span className="font-semibold text-sky">{shown.day}</span>
            <span aria-hidden>·</span>
            {shown.price ? (
              <span
                key={shown.price.amount}
                data-loading={open && !price}
                className="tt-t1 animate-tt-pop font-semibold text-white tabular-nums data-[loading=true]:opacity-50"
              >
                {formatMoney(shown.price)}
              </span>
            ) : (
              <Skeleton className="h-3.5 w-16 rounded-md bg-white/15" />
            )}
          </span>
        </div>
        <button type="button" onClick={onBook} className="tt-volt-button !min-h-12 shrink-0 !px-5">
          {m.book}
          <ArrowRight size={18} aria-hidden />
        </button>
      </div>
    </div>
  );
}
