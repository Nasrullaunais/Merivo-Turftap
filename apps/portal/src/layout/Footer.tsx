import { BrandMark } from "@turftap/ui";

import m from "../i18n/en/shell";

/** The bottom of every page: whose portal this is, and who runs the bookings. */
export function Footer({ name }: { name: string }) {
  return (
    <footer className="tt-grain relative isolate overflow-hidden bg-cobalt-deep pb-[var(--tt-nav-space)] text-white">
      <div className="relative z-10 mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm text-white/60">
        <span className="tt-display text-2xl tracking-wide text-white">{name}</span>
        <span className="flex items-center gap-2">
          <BrandMark size={18} look="dark" />
          {m.poweredBy}
        </span>
      </div>
    </footer>
  );
}
