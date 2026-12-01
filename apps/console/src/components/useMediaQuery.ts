import { useSyncExternalStore } from "react";

/** Tailwind's `lg`: wide enough for a list and the record it opens side by side. */
export const SIDE_BY_SIDE = "(min-width: 64rem)";

/** The person asked for less motion: view transitions are skipped (console-design.md §6.3). */
export const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Whether the screen matches `query` now, kept up to date as the window resizes or turns. */
export function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia?.(query);
      media?.addEventListener?.("change", onChange);
      return () => media?.removeEventListener?.("change", onChange);
    },
    // Without matchMedia (tests, old browsers) the wide layout shows.
    () => window.matchMedia?.(query).matches ?? true,
  );
}
