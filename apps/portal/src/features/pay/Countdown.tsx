import { CalendarClock } from "lucide-react";

import m from "../../i18n/en/booking";

/** In the last minutes the clock turns red, so a customer still typing hurries. */
const HURRY_MS = 5 * 60_000;

type Props = {
  leftMs: number;
  totalMs: number;
  /** "By 4:34 PM, Fri 27 Nov", on the venue's clock. */
  by: string;
};

/** PAY-01: the time left to send the receipt, as a scoreboard clock with a bar that drains. */
export function Countdown({ leftMs, totalMs, by }: Props) {
  const share = totalMs > 0 ? Math.min(1, Math.max(0, leftMs / totalMs)) : 0;
  const hurry = leftMs <= HURRY_MS;
  const time = m.pay.timeLeft(leftMs);
  return (
    <div
      data-hurry={hurry}
      className="tt-clock relative flex flex-wrap items-center gap-x-5 gap-y-2 overflow-hidden px-4 pt-3 pb-4"
    >
      <div role="timer" aria-label={m.pay.timeLeftLabel(time)} className="grid gap-1">
        <span
          aria-hidden
          className="text-[11px] font-bold tracking-[0.14em] text-white/75 uppercase"
        >
          {m.pay.leftToPay}
        </span>
        <span aria-hidden className="tt-clock-digits text-6xl sm:text-7xl">
          {time}
        </span>
      </div>
      <p className="flex max-w-44 items-start gap-2 text-sm font-medium text-pretty text-white/85">
        <CalendarClock size={16} aria-hidden className="mt-0.5 shrink-0 text-volt" />
        {by}
      </p>
      <span aria-hidden className="absolute inset-x-0 bottom-0 h-1.5 bg-white/10">
        <span
          className={`block h-full transition-[width,background-color] duration-1000 ease-linear ${hurry ? "bg-[#ff8a7a]" : "bg-[var(--tt-tone-watch)]"}`}
          style={{ width: `${share * 100}%` }}
        />
      </span>
    </div>
  );
}
