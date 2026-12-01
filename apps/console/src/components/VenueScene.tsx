import type { ResourceType } from "@turftap/contract";
import type { ReactNode } from "react";

const DRAW_STAGGER_MS = 110;

/** Each line draws itself in turn; `pathLength` lets one dash cover any shape. */
const draw = (order: number, delay = 0) => ({
  pathLength: 1,
  strokeDasharray: 1,
  className: "animate-tt-draw",
  style: { animationDelay: `${delay + order * DRAW_STAGGER_MS}ms` },
});

type Drawing = (delay: number) => ReactNode;

const futsalCourt: Drawing = (delay) => (
  <>
    <rect x="20" y="14" width="160" height="92" rx="4" {...draw(0, delay)} />
    <line x1="100" y1="14" x2="100" y2="106" {...draw(1, delay)} />
    <circle cx="100" cy="60" r="16" {...draw(2, delay)} />
    <path d="M20 36 A24 24 0 0 1 44 60 A24 24 0 0 1 20 84" {...draw(3, delay)} />
    <path d="M180 36 A24 24 0 0 0 156 60 A24 24 0 0 0 180 84" {...draw(3, delay)} />
    <rect x="12" y="50" width="8" height="20" {...draw(4, delay)} />
    <rect x="180" y="50" width="8" height="20" {...draw(4, delay)} />
  </>
);

const tableTennisTable: Drawing = (delay) => (
  <>
    <rect x="34" y="26" width="132" height="68" rx="3" {...draw(0, delay)} />
    <line x1="34" y1="60" x2="166" y2="60" {...draw(1, delay)} />
    <line x1="100" y1="18" x2="100" y2="102" strokeWidth="3" {...draw(2, delay)} />
    <circle cx="140" cy="40" r="3" {...draw(3, delay)} />
  </>
);

const poolTable: Drawing = (delay) => (
  <>
    <rect x="22" y="18" width="156" height="84" rx="10" {...draw(0, delay)} />
    <rect x="34" y="30" width="132" height="60" rx="2" {...draw(1, delay)} />
    {[
      [34, 30],
      [100, 28],
      [166, 30],
      [34, 90],
      [100, 92],
      [166, 90],
    ].map(([cx, cy], index) => (
      <circle key={index} cx={cx} cy={cy} r="4.5" {...draw(2, delay)} />
    ))}
    {[
      [120, 60],
      [127, 56],
      [127, 64],
      [134, 52],
      [134, 60],
      [134, 68],
    ].map(([cx, cy], index) => (
      <circle key={`ball-${index}`} cx={cx} cy={cy} r="3.4" {...draw(3, delay)} />
    ))}
    <circle cx="66" cy="60" r="3.4" {...draw(3, delay)} />
  </>
);

const gym: Drawing = (delay) => (
  <>
    <line x1="62" y1="60" x2="138" y2="60" strokeWidth="3" {...draw(0, delay)} />
    <rect x="44" y="38" width="12" height="44" rx="3" {...draw(1, delay)} />
    <rect x="144" y="38" width="12" height="44" rx="3" {...draw(1, delay)} />
    <rect x="30" y="46" width="10" height="28" rx="3" {...draw(2, delay)} />
    <rect x="160" y="46" width="10" height="28" rx="3" {...draw(2, delay)} />
  </>
);

/** A venue with nothing in it yet: an empty plot waiting to be filled. */
const emptyPlot: Drawing = (delay) => (
  <>
    <rect x="40" y="22" width="120" height="76" rx="8" strokeDasharray="6 6" opacity="0.6" />
    <path d="M100 44 v32 M84 60 h32" {...draw(0, delay)} />
  </>
);

const DRAWINGS: Record<ResourceType, Drawing> = {
  FUTSAL_COURT: futsalCourt,
  TABLE_TENNIS_TABLE: tableTennisTable,
  POOL_TABLE: poolTable,
};

type Props = {
  /** What the venue holds, most first; the first is drawn. */
  types: ResourceType[];
  hasGym: boolean;
  /** Waits this long before drawing, so a grid of cards draws one after another. */
  delay?: number;
  className?: string;
};

/** A line drawing of what a venue or resource holds, in its hue: its picture until a photo is added. */
export function VenueScene({ types, hasGym, delay = 0, className = "" }: Props) {
  const main = types[0] ? DRAWINGS[types[0]] : hasGym ? gym : emptyPlot;
  return (
    <svg
      aria-hidden
      viewBox="0 0 200 120"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      className={`text-[var(--tt-hue)] ${className}`}
    >
      {main(delay)}
    </svg>
  );
}
