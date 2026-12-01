import { useState } from "react";

type Key = string | number;

const sameKeys = (a: Key[], b: Key[]) =>
  a.length === b.length && a.every((key, index) => key === b[index]);

/** Sorted on arrival, then kept in place: an edit that would sort an item elsewhere leaves it where
 * the person is looking. New items go where the sort puts them. */
export function useSteadyOrder<T>(
  items: T[] | undefined,
  compare: (a: T, b: T) => number,
  keyOf: (item: T) => Key,
): T[] {
  const [order, setOrder] = useState<Key[]>([]);
  if (!items) return [];
  const sorted = [...items].sort(compare);
  const byKey = new Map(sorted.map((item) => [keyOf(item), item]));
  const next = order.filter((key) => byKey.has(key));
  const placed = new Set(next);
  let after: Key | undefined;
  for (const item of sorted) {
    const key = keyOf(item);
    if (!placed.has(key)) {
      next.splice(after === undefined ? 0 : next.indexOf(after) + 1, 0, key);
      placed.add(key);
    }
    after = key;
  }
  if (!sameKeys(order, next)) setOrder(next);
  return next.map((key) => byKey.get(key)!);
}
