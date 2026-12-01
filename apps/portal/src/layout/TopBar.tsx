import { Skeleton } from "@heroui/react";
import { Link } from "@tanstack/react-router";

import { TenantMark } from "../components/TenantMark";
import m from "../i18n/en/shell";
import { SECTIONS, useSectionIndex } from "./navigation";

/** The tenant's name, always on top (POR-01): see-through over the first band, cobalt once scrolled. */
export function TopBar({ name }: { name?: string }) {
  const current = useSectionIndex();
  return (
    <header
      style={{ viewTransitionName: "tt-top-bar" }}
      className="tt-bar sticky top-0 z-40 text-white"
    >
      <div className="mx-auto flex h-16 max-w-6xl animate-tt-drop items-center gap-4 px-4">
        {name ? (
          <Link
            to="/"
            className="group -mx-2 flex min-w-0 items-center gap-3 rounded-2xl px-2 py-1.5 outline-none focus-visible:ring-2 focus-visible:ring-volt active:scale-[0.98]"
          >
            <TenantMark name={name} />
            <span className="tt-display animate-tt-fade truncate text-2xl tracking-wide">
              {name}
            </span>
          </Link>
        ) : (
          <div role="status" aria-label={m.loading} className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-xl bg-white/15" />
            <Skeleton className="h-5 w-36 rounded-md bg-white/15" />
          </div>
        )}
        {name && (
          <nav aria-label={m.nav.label} className="ml-auto hidden animate-tt-fade gap-1 sm:flex">
            {SECTIONS.map(({ to, label, icon: Icon }, index) => (
              <Link
                key={to}
                to={to}
                aria-current={index === current ? "page" : undefined}
                className="group relative flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold text-white/75 outline-none transition-[background-color,color,scale] duration-200 hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-volt active:scale-[0.97] aria-[current=page]:bg-white/12 aria-[current=page]:text-white"
              >
                <Icon
                  size={17}
                  aria-hidden
                  className="transition-[color,rotate] duration-200 group-hover:-rotate-6 group-aria-[current=page]:text-volt"
                />
                {label}
                <span
                  aria-hidden
                  className="absolute inset-x-5 -bottom-0.5 h-0.5 origin-center scale-x-0 rounded-full bg-volt transition-transform duration-300 ease-[var(--tt-ease)] group-aria-[current=page]:scale-x-100"
                />
              </Link>
            ))}
          </nav>
        )}
      </div>
    </header>
  );
}
