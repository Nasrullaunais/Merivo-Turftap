import { onVenueClock } from "@turftap/ui";
import type { ReactNode } from "react";

import { SkeletonLine } from "../../components/SkeletonRows";
import m from "../../i18n/en/today";

type Props = {
  now: Date;
  /** The venues' clock; missing until the venues load. */
  timeZone: string | undefined;
  /** The signed-in person's first name, or the tenant's name when they have none. */
  name: string;
  /** How many things wait; `null` when the role sees none of them, `undefined` while loading. */
  needCount: number | null | undefined;
  pills?: ReactNode;
  shortcuts?: ReactNode;
};

/** The top of Today: who it's for, the venue's clock, and whether anything waits. */
export function TodayHero({ now, timeZone, name, needCount, pills, shortcuts }: Props) {
  const clock = timeZone ? onVenueClock(now, timeZone) : undefined;
  return (
    <section
      aria-labelledby="today-greeting"
      className="relative isolate overflow-hidden tt-surface tt-glow tt-hue-booking px-5 py-6 sm:px-8 sm:py-7"
    >
      <CourtLines />
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div className="grid min-w-0 gap-1">
          <p className="text-sm font-medium text-muted">
            {clock ? m.longDate(clock.date) : <SkeletonLine label={m.title} className="h-4 w-40" />}
          </p>
          <h2
            id="today-greeting"
            className="text-3xl leading-tight font-semibold tracking-tight text-balance sm:text-4xl"
          >
            {m.greeting(clock ? clock.minute : undefined, name)}
          </h2>
          <div className="mt-2 min-h-8">
            <NeedPill count={needCount} />
          </div>
        </div>
        {timeZone && (
          <p className="grid justify-items-end leading-none">
            <span className="sr-only">{m.venueTime}</span>
            <span className="text-5xl font-semibold tracking-tight text-[var(--tt-hue)] tabular-nums sm:text-6xl">
              {m.clock(now, timeZone)}
            </span>
          </p>
        )}
      </div>
      {pills && <div className="mt-5 min-w-0">{pills}</div>}
      {shortcuts && <div className="mt-6">{shortcuts}</div>}
    </section>
  );
}

function NeedPill({ count }: { count: number | null | undefined }) {
  if (count === null) return null;
  if (count === undefined) return <SkeletonLine label={m.loadingNeedsYou} className="h-8 w-44" />;
  // Nothing waiting: Needs you says "All clear" itself, so the greeting stays quiet.
  if (count === 0) return null;
  return (
    <span key={count} className="tt-pill h-8 animate-tt-pop px-3 text-sm tt-tone-watch">
      <span aria-hidden className="relative grid size-2.5 place-items-center">
        <span className="absolute inset-0 animate-tt-breathe rounded-full bg-[var(--tt-tone)]" />
        <span className="size-2.5 rounded-full bg-[var(--tt-tone)]" />
      </span>
      {m.thingsNeedYou(count)}
    </span>
  );
}

const DRAW_STAGGER_MS = 120;

/** Each line draws itself in turn; `pathLength` lets one dash cover any shape. */
const draw = (order: number) => ({
  pathLength: 1,
  strokeDasharray: 1,
  className: "animate-tt-draw",
  style: { animationDelay: `${order * DRAW_STAGGER_MS}ms` },
});

/** A futsal court's markings, drawn once as the page opens: TurfTap's own mark on its first page. */
function CourtLines() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 400 240"
      className="pointer-events-none absolute top-1/2 -right-32 -z-10 hidden h-[135%] -translate-y-1/2 text-[var(--tt-hue)] opacity-30 [mask-image:linear-gradient(to_left,black_45%,transparent_90%)] sm:block"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
    >
      <rect x="10" y="10" width="380" height="220" rx="6" {...draw(0)} />
      <line x1="200" y1="10" x2="200" y2="230" {...draw(1)} />
      <circle cx="200" cy="120" r="38" {...draw(2)} />
      <path d="M10 62 A58 58 0 0 1 68 120 A58 58 0 0 1 10 178" {...draw(3)} />
      <path d="M390 62 A58 58 0 0 0 332 120 A58 58 0 0 0 390 178" {...draw(3)} />
      <rect x="0" y="98" width="10" height="44" {...draw(4)} />
      <rect x="390" y="98" width="10" height="44" {...draw(4)} />
    </svg>
  );
}
