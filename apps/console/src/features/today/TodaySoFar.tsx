import { CalendarDays, DoorOpen, type LucideIcon } from "lucide-react";
import { useId } from "react";

import { CountUp } from "../../components/CountUp";
import { HUE_CLASS, type Hue } from "../../components/look";
import { SkeletonLine } from "../../components/SkeletonRows";
import m from "../../i18n/en/today";

type Props = {
  /** `null` when the person can't see it or there is no gym; `undefined` while it loads. */
  bookings: number | null | undefined;
  checkIns: number | null | undefined;
  /** How full today is, 0 to 100. */
  full: number | null | undefined;
};

/** TOD-04: today's headline numbers, for every role. */
export function TodaySoFar({ bookings, checkIns, full }: Props) {
  const headingId = useId();
  const numbers = [
    { label: m.bookings, hue: "booking", icon: CalendarDays, value: bookings },
    { label: m.checkIns, hue: "membership", icon: DoorOpen, value: checkIns },
  ].filter((number) => number.value !== null) as Headline[];
  if (numbers.length === 0 && full === null) return null;

  return (
    <section
      aria-labelledby={headingId}
      className={`grid gap-4 tt-surface p-5 tt-glow ${HUE_CLASS.booking}`}
    >
      <h2 id={headingId} className="text-lg font-semibold tracking-tight">
        {m.todaySoFar}
      </h2>
      <div className="flex items-center gap-5">
        {full !== null && <FullRing value={full} />}
        <dl className="grid flex-1 gap-3">
          {numbers.map((number) => (
            <div key={number.label} className={`flex items-center gap-3 ${HUE_CLASS[number.hue]}`}>
              <span aria-hidden className="tt-tile-solid size-10 rounded-xl">
                <number.icon size={19} />
              </span>
              <dt className="flex-1 text-sm font-medium text-muted">{number.label}</dt>
              <dd className="text-3xl font-semibold tracking-tight">
                {number.value === undefined ? (
                  <SkeletonLine label={m.loadingNumbers} className="h-8 w-10" />
                ) : (
                  <CountUp value={number.value} />
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

const RING_SIZE = 104;
const RING_STROKE = 10;
const RING_DELAY_MS = 250;

/** How full today is, as a ring that fills once on arrival. */
function FullRing({ value }: { value: number | undefined }) {
  const radius = (RING_SIZE - RING_STROKE) / 2;
  const share = Math.min(1, Math.max(0, (value ?? 0) / 100));
  return (
    <div
      role="meter"
      aria-label={m.full}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value ?? 0)}
      className={`relative grid shrink-0 place-items-center ${HUE_CLASS.booking}`}
      style={{ width: RING_SIZE, height: RING_SIZE }}
    >
      <svg viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`} className="absolute inset-0 -rotate-90">
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={radius}
          fill="none"
          strokeWidth={RING_STROKE}
          className="stroke-[color-mix(in_oklab,var(--tt-hue)_14%,var(--tt-panel))]"
        />
        {value !== undefined && (
          <circle
            cx={RING_SIZE / 2}
            cy={RING_SIZE / 2}
            r={radius}
            fill="none"
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={`${share} 2`}
            className="animate-tt-draw stroke-[var(--tt-hue)]"
            style={{ animationDelay: `${RING_DELAY_MS}ms` }}
          />
        )}
      </svg>
      <span className="grid justify-items-center leading-none">
        {value === undefined ? (
          <SkeletonLine label={m.loadingNumbers} className="h-6 w-10" />
        ) : (
          <CountUp value={value} format={asPercent} className="text-2xl font-semibold" />
        )}
        <span className="mt-1 text-xs font-medium text-muted">{m.full}</span>
      </span>
    </div>
  );
}

const asPercent = (value: number) => m.percent(Math.round(value));

type Headline = {
  label: string;
  hue: Hue;
  icon: LucideIcon;
  value: number | undefined;
};
