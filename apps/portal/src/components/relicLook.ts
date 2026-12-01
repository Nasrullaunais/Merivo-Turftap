import type { Offer } from "./sportLook";

export type RelicKind =
  | "football"
  | "cricketBall"
  | "paddle"
  | "pingPong"
  | "eightBall"
  | "nineBall"
  | "kettlebell"
  | "stopwatch"
  | "cone";

/** What floats over a page comes from what the business really offers: a pool hall gets pool balls. */
const RELICS_OF: Record<Offer, RelicKind[]> = {
  FUTSAL_COURT: ["football", "cricketBall", "cone"],
  TABLE_TENNIS_TABLE: ["paddle", "pingPong"],
  POOL_TABLE: ["eightBall", "nineBall"],
  GYM: ["kettlebell"],
};

/** A place in a field: where (% of the field), how big (in field units) and how near it is. */
export type RelicSlot = { x: number; y: number; size: number; depth: number; tilt: number };

/** Big hero: things gather to the right on wide screens and above the words on phones. */
export const HERO_SLOTS: RelicSlot[] = [
  { x: 76, y: 34, size: 5.2, depth: 1, tilt: -12 },
  { x: 30, y: 26, size: 3.4, depth: 0.6, tilt: 18 },
  { x: 54, y: 72, size: 4, depth: 0.85, tilt: -6 },
  { x: 10, y: 66, size: 2.2, depth: 0.3, tilt: 30 },
  { x: 94, y: 80, size: 2.6, depth: 0.4, tilt: -24 },
  { x: 50, y: 6, size: 1.9, depth: 0.2, tilt: 12 },
  { x: 82, y: 96, size: 3, depth: 0.7, tilt: 8 },
];

/** A page's top band: a few things along its right side. */
export const BAND_SLOTS: RelicSlot[] = [
  { x: 82, y: 40, size: 3.6, depth: 1, tilt: -14 },
  { x: 58, y: 18, size: 2, depth: 0.4, tilt: 22 },
  { x: 95, y: 86, size: 2.4, depth: 0.5, tilt: -8 },
  { x: 66, y: 82, size: 1.6, depth: 0.25, tilt: 40 },
];

/** A band on a phone: a few small things beside the way back, above the title. */
export const PHONE_BAND_SLOTS: RelicSlot[] = [
  { x: 58, y: 52, size: 3.2, depth: 1, tilt: -14 },
  { x: 18, y: 30, size: 1.8, depth: 0.4, tilt: 22 },
  { x: 88, y: 24, size: 2.2, depth: 0.6, tilt: -8 },
];

/** Fills the slots in turn from each offer, with the stopwatch (booking a time) always among them. */
export function relicsFor(offers: readonly Offer[], count: number): RelicKind[] {
  const lists = offers.length ? offers.map((offer) => RELICS_OF[offer]) : [["football" as const]];
  const longest = Math.max(...lists.map((list) => list.length));
  const mixed: RelicKind[] = [];
  for (let round = 0; round < longest; round++) {
    for (const list of lists) if (list[round]) mixed.push(list[round]!);
    if (round === 0) mixed.push("stopwatch");
  }
  return Array.from({ length: count }, (_, index) => mixed[index % mixed.length]!);
}
