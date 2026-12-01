import { CircleCheck } from "lucide-react";

import { CountUp } from "../../components/CountUp";
import { SkeletonLine } from "../../components/SkeletonRows";
import { TypeCounts } from "../../components/TypeCounts";
import m from "../../i18n/en/venues";
import { ReadyRing } from "./ReadyRing";
import { useVenuesOverview } from "./useVenuesOverview";

/** The top of Venues: how many there are, which are open now, and whether any need finishing. */
export function VenuesHero() {
  const overview = useVenuesOverview();
  return (
    <section
      aria-label={m.title}
      className="relative isolate overflow-hidden tt-surface tt-glow tt-hue-place px-5 py-6 sm:px-8 sm:py-7"
    >
      <VenueMap open={overview?.open} />
      <div className="grid gap-3 lg:max-w-[calc(100%-16rem)]">
        <div className="text-4xl leading-tight font-semibold tracking-tight sm:text-5xl">
          {overview ? (
            <span key={overview.venues} className="inline-block animate-tt-pop">
              <CountUp value={overview.venues} className="text-[var(--tt-hue)]" />{" "}
              {m.hero.venuesWord(overview.venues)}
            </span>
          ) : (
            <SkeletonLine label={m.hero.loading} className="h-12 w-56" />
          )}
        </div>
        <div className="flex min-h-8 flex-wrap items-center gap-x-5 gap-y-2">
          {overview && overview.venues > 0 && (
            <>
              <span className="inline-flex items-center gap-2 text-sm font-medium tt-tone-good">
                <span aria-hidden className="relative grid size-2.5 place-items-center">
                  {overview.openNow > 0 && (
                    <span className="absolute inset-0 animate-tt-breathe rounded-full bg-[var(--tt-tone)]" />
                  )}
                  <span className="size-2.5 rounded-full bg-[var(--tt-tone)]" />
                </span>
                {m.hero.openNow(overview.openNow, overview.venues)}
              </span>
              <TypeCounts resources={overview.resources} named />
              {overview.toFinish > 0 ? (
                <span className="inline-flex items-center gap-2 text-sm font-medium tt-tone-watch">
                  <ReadyRing
                    done={overview.venues - overview.toFinish}
                    of={overview.venues}
                    size={18}
                  />
                  <span className="tt-tone-text">{m.hero.toFinish(overview.toFinish)}</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium tt-tone-good">
                  <CircleCheck aria-hidden size={16} className="tt-tone-text" />
                  <span className="text-muted">{m.hero.allReady}</span>
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/** Where pins land on the little map, in the order venues are listed. */
const PIN_SPOTS = [
  [262, 92],
  [330, 58],
  [300, 150],
  [372, 120],
  [228, 46],
  [356, 178],
  [214, 132],
  [392, 70],
];
const PIN_DROP_MS = 140;
const PIN_FIRST_MS = 400;
/** `--animate-tt-pin-drop`'s length. */
const PIN_LAND_MS = 520;
const pinDelay = (index: number) => PIN_FIRST_MS + index * PIN_DROP_MS;
const ROAD_DRAW_MS = 120;

const road = (order: number) => ({
  pathLength: 1,
  strokeDasharray: 1,
  className: "animate-tt-draw",
  style: { animationDelay: `${order * ROAD_DRAW_MS}ms` },
});

/** A small town drawn in the place hue, with one pin per venue; open ones breathe. */
function VenueMap({ open }: { open: boolean[] | undefined }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 420 210"
      className="pointer-events-none absolute inset-y-0 -right-6 -z-10 hidden h-full text-[var(--tt-hue)] [mask-image:linear-gradient(to_left,black_55%,transparent_95%)] lg:block"
      fill="none"
    >
      <g stroke="currentColor" strokeWidth="1.4" opacity="0.32" strokeLinecap="round">
        <path d="M150 30 C 230 60, 260 20, 420 40" {...road(0)} />
        <path d="M140 120 C 220 100, 300 130, 420 100" {...road(1)} />
        <path d="M200 0 C 210 70, 190 140, 230 210" {...road(2)} />
        <path d="M320 0 C 300 80, 340 140, 310 210" {...road(3)} />
        <path d="M160 190 C 250 170, 330 200, 420 160" strokeDasharray="4 6" opacity="0.7" />
      </g>
      {open?.slice(0, PIN_SPOTS.length).map((isOpen, index) => {
        const [x, y] = PIN_SPOTS[index]!;
        return (
          <g key={index} transform={`translate(${x} ${y})`} className="tt-hue-place">
            <ellipse cx="0" cy="2" rx="7" ry="2.5" fill="currentColor" opacity="0.18" />
            {isOpen && (
              <circle
                r="9"
                cy="2"
                className="origin-center animate-tt-breathe tt-tone-good [transform-box:fill-box]"
                fill="var(--tt-tone)"
                // Hidden until its pin has landed; the breathing then shows it.
                style={{ opacity: 0, animationDelay: `${pinDelay(index) + PIN_LAND_MS}ms` }}
              />
            )}
            <g
              className="animate-tt-pin-drop [transform-box:fill-box]"
              style={{ animationDelay: `${pinDelay(index)}ms` }}
            >
              <path
                d="M0 0 C -9 -11, -10 -15, -10 -19 A 10 10 0 0 1 10 -19 C 10 -15, 9 -11, 0 0 Z"
                fill="var(--tt-hue)"
              />
              <circle cx="0" cy="-19" r="3.6" fill="var(--tt-panel)" />
            </g>
          </g>
        );
      })}
    </svg>
  );
}
