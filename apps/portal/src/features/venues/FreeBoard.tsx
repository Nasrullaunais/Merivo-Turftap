import { Skeleton } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import type { ResourceType } from "@turftap/contract";
import { onVenueClock } from "@turftap/ui";

import { arrivalDelay } from "../../components/look";
import { TYPE_ICONS } from "../../components/resourceLook";
import m from "../../i18n/en/home";
import slots from "../../i18n/en/slots";
import sports from "../../i18n/en/sports";
import type { useBrowse } from "./useBrowse";
import { useFreeNext } from "./useFreeNext";

const BOARD_START_MS = 700;
const SKELETONS = [0, 1, 2];

/** Live, at the bottom of the hero: each sport's next free time today, one tap from booking it. */
export function FreeBoard({ browse }: { browse: ReturnType<typeof useBrowse> }) {
  const types = (browse?.offers ?? [])
    .map((one) => one.offer)
    .filter((offer): offer is ResourceType => offer !== "GYM");
  const timeZone = browse?.venues[0]?.timeZone;
  const free = useFreeNext(types, timeZone);

  if (browse && types.length === 0) return null;
  if (free && free.length === 0) return null;

  return (
    <section aria-label={m.free.title} className="grid gap-3">
      <h2
        className="tt-arrive flex items-center gap-2 text-sm font-semibold text-white/70"
        style={arrivalDelay(0, BOARD_START_MS)}
      >
        <span className="tt-tone-good relative inline-grid">
          <span className="tt-dot" />
          <span className="tt-beacon" />
        </span>
        {m.free.title}
      </h2>
      <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] sm:overflow-visible sm:px-0">
        {!free || !timeZone
          ? SKELETONS.map((index) => (
              <li
                key={index}
                className="w-56 shrink-0 sm:w-auto"
                role="status"
                aria-label={m.free.loading}
              >
                <Skeleton className="h-[5.5rem] rounded-3xl bg-white/10" />
              </li>
            ))
          : free.map((one, index) => {
              const Icon = TYPE_ICONS[one.type];
              const time = slots.clock(one.startsAt, timeZone);
              return (
                <li
                  key={one.type}
                  className="tt-arrive w-60 shrink-0 snap-start sm:w-auto"
                  style={
                    {
                      "--tt-arrive-delay": `${BOARD_START_MS + 80 + index * 80}ms`,
                    } as React.CSSProperties
                  }
                >
                  <Link
                    to="/resources/$resourceId"
                    params={{ resourceId: one.resourceId }}
                    search={{ date: onVenueClock(one.startsAt, timeZone).date }}
                    className="group flex items-center gap-4 rounded-3xl bg-white/8 p-4 ring-1 ring-white/15 backdrop-blur-xl transition-[background-color,translate,box-shadow,scale] duration-200 ease-[var(--tt-ease)] outline-none hover:-translate-y-1 hover:bg-white/14 hover:ring-volt/60 focus-visible:ring-2 focus-visible:ring-volt active:scale-[0.98]"
                  >
                    <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-sky text-white transition-[rotate,background-color,color] duration-300 ease-[var(--tt-ease-pop)] group-hover:-rotate-8 group-hover:bg-volt group-hover:text-cobalt">
                      <Icon size={24} aria-hidden />
                    </span>
                    <span className="grid min-w-0 gap-1">
                      <span className="truncate text-sm text-white/70">
                        {sports.names[one.type]}
                      </span>{" "}
                      <span className="tt-display text-3xl whitespace-nowrap">{time}</span>{" "}
                      <span className="text-xs text-white/60">{m.free.more(one.more)}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
      </ul>
    </section>
  );
}
