import { type CSSProperties, useEffect, useRef, useState } from "react";

const FADE_PX = 28;
/** Less than this past an end is rounding, not more to scroll to. */
const EDGE_PX = 1;

type Edges = { start: boolean; end: boolean };

function readEdges(row: HTMLElement | null, setEdges: (update: (was: Edges) => Edges) => void) {
  if (!row) return;
  const start = row.scrollLeft > EDGE_PX;
  const end = row.scrollLeft + row.clientWidth < row.scrollWidth - EDGE_PX;
  setEdges((was) => (was.start === start && was.end === end ? was : { start, end }));
}

/** For a row that scrolls sideways: its ends fade out while there is more to scroll to that way,
 * so a cut-off pill reads as "more this way" instead of a mistake. */
export function useScrollEdges<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  const [edges, setEdges] = useState<Edges>({ start: false, end: false });

  useEffect(() => {
    const row = ref.current;
    if (!row) return;
    const update = () => readEdges(row, setEdges);
    update();
    row.addEventListener("scroll", update, { passive: true });
    const resize = typeof ResizeObserver === "function" ? new ResizeObserver(update) : undefined;
    resize?.observe(row);
    // Pills can arrive or change their labels without the row itself changing size.
    const change =
      typeof MutationObserver === "function" ? new MutationObserver(update) : undefined;
    change?.observe(row, { childList: true, subtree: true, characterData: true });
    return () => {
      row.removeEventListener("scroll", update);
      resize?.disconnect();
      change?.disconnect();
    };
  }, []);

  const mask =
    edges.start || edges.end
      ? `linear-gradient(to right, ${edges.start ? `transparent, black ${FADE_PX}px` : "black"}, ${edges.end ? `black calc(100% - ${FADE_PX}px), transparent` : "black"})`
      : undefined;
  const style: CSSProperties | undefined = mask
    ? { maskImage: mask, WebkitMaskImage: mask }
    : undefined;
  return { ref, style };
}

/** Slides `row` sideways only as far as it takes to show all of `item`. */
export function scrollIntoRow(row: HTMLElement | null, item: Element | null | undefined) {
  if (!row || !item || typeof row.scrollTo !== "function") return;
  const rowBox = row.getBoundingClientRect();
  const itemBox = item.getBoundingClientRect();
  const left = itemBox.left - rowBox.left + row.scrollLeft - FADE_PX;
  const right = itemBox.right - rowBox.left + row.scrollLeft + FADE_PX - row.clientWidth;
  const target = left < row.scrollLeft ? left : right > row.scrollLeft ? right : row.scrollLeft;
  if (Math.abs(target - row.scrollLeft) < EDGE_PX) return;
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  row.scrollTo({ left: Math.max(0, target), behavior: calm ? "auto" : "smooth" });
}
