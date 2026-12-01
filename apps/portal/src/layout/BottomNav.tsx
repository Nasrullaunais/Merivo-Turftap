import { Link } from "@tanstack/react-router";

import m from "../i18n/en/shell";
import { SECTIONS, useSectionIndex } from "./navigation";

/** POR-05: on phones the sections float in a cobalt dock under the thumb; a glass pill slides to the current one. */
export function BottomNav() {
  const current = useSectionIndex();
  return (
    <nav
      aria-label={m.nav.label}
      style={{ viewTransitionName: "tt-bottom-nav" }}
      className="fixed inset-x-0 bottom-0 z-40 animate-tt-rise px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:hidden"
    >
      <div className="relative mx-auto grid h-16 max-w-sm grid-cols-2 rounded-full bg-[color-mix(in_oklab,var(--tt-cobalt-deep)_88%,transparent)] p-1.5 shadow-[0_18px_40px_-12px_rgb(6_21_69/0.6)] ring-1 ring-white/10 backdrop-blur-xl">
        <span
          aria-hidden
          style={{ translate: `${current * 100}% 0` }}
          className="pointer-events-none absolute inset-y-1.5 left-1.5 w-[calc(50%-0.375rem)] rounded-full bg-white/14 ring-1 ring-white/20 transition-[translate] duration-400 ease-[var(--tt-ease-pop)]"
        />
        {SECTIONS.map(({ to, label, icon: Icon }, index) => (
          <Link
            key={to}
            to={to}
            aria-current={index === current ? "page" : undefined}
            className="group relative flex items-center justify-center gap-2 rounded-full text-sm font-semibold text-white/75 outline-none transition-[color,scale] duration-200 hover:text-white focus-visible:ring-2 focus-visible:ring-volt active:scale-[0.95] aria-[current=page]:text-white"
          >
            <Icon
              size={20}
              aria-hidden
              className="transition-transform duration-300 ease-[var(--tt-ease-pop)] group-aria-[current=page]:scale-110 group-aria-[current=page]:text-volt"
            />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );
}
