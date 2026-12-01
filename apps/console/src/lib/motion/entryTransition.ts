/** The moves between the pages outside the shell and the console; globals.css animates each one. */
export type EntryMove = "tt-arrive" | "tt-step" | "tt-leave";

const ENTRY_PAGES = ["/sign-in", "/choose-tenant", "/no-access"];

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** A router `viewTransition` for that move, or none when the person asked for less motion. */
export function entryTransition(move: EntryMove): { types: string[] } | false {
  if (typeof window === "undefined" || window.matchMedia?.(REDUCED_MOTION).matches) return false;
  return { types: [move] };
}

/** The view-transition name the picked tenant's mark and the sidebar's mark share. */
export const TENANT_MARK_NAME = "tt-tenant";

type PageChange = { fromLocation?: { pathname: string }; toLocation: { pathname: string } };

/** The router's default for moves inside the console: the old page fades away as the new one
 * rises in (globals.css `tt-page`). Search changes, such as the calendar's date, play their own. */
export const pageTransition = {
  types: ({ fromLocation, toLocation }: PageChange) => {
    if (!fromLocation || fromLocation.pathname === toLocation.pathname) return false;
    const isEntry = (pathname: string) => ENTRY_PAGES.some((page) => pathname.startsWith(page));
    if (isEntry(fromLocation.pathname) || isEntry(toLocation.pathname)) return false;
    if (window.matchMedia?.(REDUCED_MOTION).matches) return false;
    return ["tt-page"];
  },
};
