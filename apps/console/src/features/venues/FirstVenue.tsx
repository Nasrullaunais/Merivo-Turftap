import {
  ArrowRight,
  CalendarDays,
  LayoutGrid,
  type LucideIcon,
  MapPin,
  Wallet,
} from "lucide-react";
import { useId } from "react";

import { HUE_CLASS, type Hue, sweepIndex } from "../../components/look";
import m from "../../i18n/en/venues";

const PATH: { key: keyof typeof m.first.path; hue: Hue; icon: LucideIcon }[] = [
  { key: "venue", hue: "place", icon: MapPin },
  { key: "resources", hue: "place", icon: LayoutGrid },
  { key: "payment", hue: "money", icon: Wallet },
  { key: "bookings", hue: "booking", icon: CalendarDays },
];

/** A new Owner with no venue yet: the road to a first booking, with its first step one press away. */
export function FirstVenue({ onAdd }: { onAdd: () => void }) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="@container relative isolate grid animate-tt-card-in gap-6 overflow-hidden tt-surface tt-glow tt-hue-place px-5 py-8 sm:px-10 sm:py-12"
    >
      <EmptyPlot />
      <div className="grid max-w-xl gap-2">
        <h2 id={headingId} className="text-3xl font-semibold tracking-tight sm:text-4xl">
          {m.first.title}
        </h2>
      </div>
      <ol
        aria-label={m.first.pathLabel}
        className="grid justify-items-start gap-1 tt-sweep @xl:flex @xl:flex-wrap @xl:items-center @xl:gap-2"
      >
        {PATH.map(({ key, hue, icon: Icon }, index) => {
          const isFirst = index === 0;
          return (
            <li
              key={key}
              style={sweepIndex(index)}
              className="grid justify-items-start gap-1 @xl:flex @xl:items-center @xl:gap-2"
            >
              {index > 0 && (
                <span
                  aria-hidden
                  className="ms-5 h-3 w-0 border-s-2 border-dashed border-[var(--tt-line-strong)] @xl:ms-0 @xl:h-0 @xl:w-8 @xl:border-s-0 @xl:border-t-2"
                />
              )}
              <span
                className={`inline-flex h-10 items-center gap-2 rounded-full pe-3.5 ps-1.5 text-sm font-medium ${HUE_CLASS[hue]} ${
                  isFirst
                    ? "bg-[var(--tt-panel)] shadow-[var(--tt-shadow-card)] ring-2 ring-accent"
                    : "bg-[var(--tt-panel)]/70 text-muted"
                }`}
              >
                <span
                  className={`size-7 rounded-full! ${isFirst ? "tt-tile-solid" : "grid place-items-center bg-[color-mix(in_oklab,var(--tt-hue)_12%,var(--tt-panel))] text-[var(--tt-hue)]"}`}
                >
                  <Icon aria-hidden size={15} />
                </span>
                {m.first.path[key]}
              </span>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        onClick={onAdd}
        className="group inline-flex h-12 w-fit animate-tt-rise cursor-pointer items-center gap-2 rounded-full bg-accent px-6 text-base font-semibold text-accent-foreground shadow-[0_10px_24px_-10px_var(--accent)] outline-none transition-[background-color,scale] duration-(--tt-dur-1) [animation-delay:240ms] hover:bg-[color-mix(in_oklab,var(--accent)_88%,black)] focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-2 active:scale-[0.97]"
      >
        {m.addTitle}
        <ArrowRight
          aria-hidden
          size={18}
          className="transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
        />
      </button>
    </section>
  );
}

/** An empty plot drawn in the place hue, with a pin dropping onto it: where the venue will be. */
function EmptyPlot() {
  return (
    <svg
      aria-hidden
      viewBox="0 0 240 180"
      fill="none"
      className="pointer-events-none absolute -end-6 top-1/2 -z-10 hidden h-[115%] -translate-y-1/2 text-[var(--tt-hue)] opacity-80 @2xl:block"
    >
      <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.35">
        <path
          d="M0 140 C 60 120, 150 150, 240 120"
          pathLength={1}
          strokeDasharray={1}
          className="animate-tt-draw"
        />
        <path
          d="M40 0 C 60 60, 30 120, 70 180"
          pathLength={1}
          strokeDasharray={1}
          className="animate-tt-draw [animation-delay:120ms]"
        />
      </g>
      <rect
        x="86"
        y="58"
        width="112"
        height="70"
        rx="8"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeDasharray="6 6"
        opacity="0.5"
      />
      <ellipse cx="142" cy="94" rx="9" ry="3" fill="currentColor" opacity="0.18" />
      <g transform="translate(142 92)">
        <g className="animate-tt-pin-drop [animation-delay:500ms] [transform-box:fill-box]">
          <path
            d="M0 0 C -11 -13, -12 -18, -12 -23 A 12 12 0 0 1 12 -23 C 12 -18, 11 -13, 0 0 Z"
            fill="currentColor"
          />
          <circle cx="0" cy="-23" r="4.4" fill="var(--tt-panel)" />
        </g>
      </g>
    </svg>
  );
}
