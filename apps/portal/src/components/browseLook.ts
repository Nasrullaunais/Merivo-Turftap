/** Cards on a sheet land after the band's title and line (PageBand), one after another. */
const CARDS_START_MS = 380;
const CARD_STEP_MS = 90;
const MAX_STAGGERED = 8;
const HEADING_MS = 300;

// Written out in full so Tailwind finds each class name.
const GRIDS = [
  "grid gap-5",
  "grid gap-5 sm:grid-cols-2",
  "grid gap-5 sm:grid-cols-2 lg:grid-cols-3",
] as const;

/** One card spans the sheet, two share it, three or more fill three columns on wide screens. */
export const gridFor = (count: number) => GRIDS[Math.min(count, GRIDS.length) - 1] ?? GRIDS[0];

export const cardArrival = (index: number, extraMs = 0): React.CSSProperties =>
  ({
    "--tt-arrive-delay": `${CARDS_START_MS + extraMs + Math.min(index, MAX_STAGGERED) * CARD_STEP_MS}ms`,
  }) as React.CSSProperties;

export const headingArrival = (extraMs = 0): React.CSSProperties =>
  ({ "--tt-arrive-delay": `${HEADING_MS + extraMs}ms` }) as React.CSSProperties;

/** Inside the light sheet under a band (portal-design.md §2): the page's sections. */
export const SHEET_BODY = "mx-auto grid max-w-5xl gap-14 px-4 pt-10 pb-20 sm:gap-20 sm:pt-14";
