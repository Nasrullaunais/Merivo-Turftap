/** The moves between the pages outside the shell and the console; globals.css animates each one. */
export type EntryMove = "tt-arrive" | "tt-step" | "tt-leave";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** A router `viewTransition` for that move, or none when the person asked for less motion. */
export function entryTransition(move: EntryMove): { types: string[] } | false {
  if (typeof window === "undefined" || window.matchMedia?.(REDUCED_MOTION).matches) return false;
  return { types: [move] };
}

/** The view-transition name the picked tenant's mark and the sidebar's mark share. */
export const TENANT_MARK_NAME = "tt-tenant";
