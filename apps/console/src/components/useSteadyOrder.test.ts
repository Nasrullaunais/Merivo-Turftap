import { renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { useSteadyOrder } from "./useSteadyOrder";

type Item = { id: number; rank: number };
const byRank = (a: Item, b: Item) => a.rank - b.rank || a.id - b.id;

function renderOrder(items: Item[] | undefined) {
  return renderHook(
    ({ items }) => useSteadyOrder(items, byRank, (item) => item.id).map((item) => item.id),
    { initialProps: { items } },
  );
}

describe("useSteadyOrder", () => {
  it("firstItems_arriveSorted", () => {
    const { result } = renderOrder([
      { id: 3, rank: 2 },
      { id: 1, rank: 0 },
      { id: 2, rank: 1 },
    ]);
    expect(result.current).toEqual([1, 2, 3]);
  });

  it("anItemThatWouldSortElsewhere_staysWhereItWas", () => {
    const { result, rerender } = renderOrder([
      { id: 1, rank: 0 },
      { id: 2, rank: 1 },
      { id: 3, rank: 2 },
    ]);
    rerender({
      items: [
        { id: 1, rank: 0 },
        { id: 2, rank: 9 },
        { id: 3, rank: 2 },
      ],
    });
    expect(result.current).toEqual([1, 2, 3]);
  });

  it("aNewItem_goesWhereTheSortPutsIt_andAGoneOneLeaves", () => {
    const { result, rerender } = renderOrder([
      { id: 1, rank: 0 },
      { id: 3, rank: 2 },
      { id: 4, rank: 3 },
    ]);
    rerender({
      items: [
        { id: 1, rank: 0 },
        { id: 2, rank: 1 },
        { id: 4, rank: 3 },
      ],
    });
    expect(result.current).toEqual([1, 2, 4]);
  });

  it("nothingYet_isAnEmptyList", () => {
    expect(renderOrder(undefined).result.current).toEqual([]);
  });
});
