import { CalendarDays, DoorOpen, Gauge, type LucideIcon } from "lucide-react";
import { useId } from "react";

import { CountUp } from "../../components/CountUp";
import type { Hue } from "../../components/look";
import { SkeletonLine } from "../../components/SkeletonRows";
import { TopicTile } from "../../components/TopicTile";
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
    { label: m.full, hue: "booking", icon: Gauge, value: full, format: asPercent },
  ].filter((number) => number.value !== null) as Headline[];
  if (numbers.length === 0) return null;

  return (
    <section aria-labelledby={headingId} className="grid gap-3 tt-panel p-4">
      <h2 id={headingId} className="text-lg font-semibold tracking-tight">
        {m.todaySoFar}
      </h2>
      <dl className={`grid gap-3 ${COLUMNS[numbers.length]}`}>
        {numbers.map((number) => (
          <div key={number.label} className="grid content-start gap-1">
            <dt className="flex items-center gap-1.5 text-sm text-muted">
              <TopicTile hue={number.hue} icon={number.icon} size={22} />
              {number.label}
            </dt>
            <dd className="text-3xl font-semibold tracking-tight">
              {number.value === undefined ? (
                <SkeletonLine label={m.loadingNumbers} className="h-8 w-12" />
              ) : (
                <CountUp value={number.value} format={number.format} />
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const COLUMNS: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" };

const asPercent = (value: number) => m.percent(Math.round(value));

type Headline = {
  label: string;
  hue: Hue;
  icon: LucideIcon;
  value: number | undefined;
  format?: (value: number) => string;
};
