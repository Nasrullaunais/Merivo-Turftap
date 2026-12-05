import { Link } from "@tanstack/react-router";
import { BadgeCheck, CalendarClock, History, type LucideIcon } from "lucide-react";
import { useLayoutEffect, useRef, useState } from "react";

import m from "../../i18n/en/myBookings";
import type { Show } from "./shows";

const SHOW_ICONS: Record<Show, LucideIcon> = {
  upcoming: CalendarClock,
  past: History,
  memberships: BadgeCheck,
};

type Props = { tabs: readonly Show[]; shown: Show; counts: Partial<Record<Show, number>> };

/** Which list is shown, kept in the address so Back returns to it. A volt pill springs to it. */
export function ShowSwitch({ tabs, shown, counts }: Props) {
  const nav = useRef<HTMLElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number }>();

  // Tabs are as wide as their labels, so the pill measures the chosen one.
  useLayoutEffect(() => {
    const measure = () => {
      const current = nav.current?.querySelector<HTMLElement>("[aria-current=page]");
      if (current) setPill({ left: current.offsetLeft, width: current.offsetWidth });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (nav.current) observer.observe(nav.current);
    return () => observer.disconnect();
  }, [shown, tabs.length, counts.upcoming, counts.memberships]);

  return (
    <nav ref={nav} aria-label={m.show.label} className="tt-mine-switch">
      {pill && (
        <span
          aria-hidden
          style={{ width: pill.width, translate: `${pill.left}px 0` }}
          className="pointer-events-none absolute inset-y-1.5 left-0 rounded-full bg-volt shadow-[inset_0_-2px_0_rgb(10_36_112/0.14),0_8px_24px_-6px_color-mix(in_oklab,var(--tt-volt)_70%,transparent)] transition-[translate,width] duration-500 ease-[var(--tt-ease-pop)]"
        />
      )}
      {tabs.map((tab) => {
        const Icon = SHOW_ICONS[tab];
        const count = counts[tab];
        return (
          <Link
            key={tab}
            to="/me"
            search={(prev) => ({ ...prev, show: tab })}
            replace
            resetScroll={false}
            aria-current={tab === shown ? "page" : undefined}
            className="group relative flex h-11 flex-auto items-center justify-center gap-1.5 rounded-full px-3 text-sm font-bold text-white/75 outline-none transition-[color,background-color,scale] duration-200 hover:bg-white/8 hover:text-white focus-visible:ring-2 focus-visible:ring-volt active:scale-[0.96] aria-[current=page]:text-cobalt aria-[current=page]:hover:bg-transparent sm:flex-none sm:gap-2 sm:px-5"
          >
            <Icon
              size={17}
              aria-hidden
              className="shrink-0 transition-[rotate,scale] duration-300 ease-[var(--tt-ease-pop)] group-hover:-rotate-8 group-aria-[current=page]:scale-110 max-sm:hidden"
            />
            {m.show[tab]}
            {count !== undefined && count > 0 && (
              <span
                key={count}
                className="grid h-5 min-w-5 animate-tt-pop place-items-center rounded-full bg-white/16 px-1.5 text-[11px] font-bold text-white tabular-nums transition-colors duration-300 group-aria-[current=page]:bg-cobalt group-aria-[current=page]:text-volt"
              >
                {count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
