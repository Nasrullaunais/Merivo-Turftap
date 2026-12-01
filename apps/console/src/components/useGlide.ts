import { useEffect, useLayoutEffect, useRef } from "react";

const GLIDE_MS = 320;
const GLIDE_EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
/** Moves smaller than this are rounding, not a change of place. */
const STILL_PX = 1;

type Spot = { x: number; y: number };

/** Things marked `data-glide="<key>"` inside the returned box slide to their new place when a
 * filter, a removal or a new item moves them, instead of jumping there. */
export function useGlide<E extends HTMLElement>() {
  const box = useRef<E>(null);
  const last = useRef(new Map<string, Spot>());

  const measure = () => {
    const parent = box.current;
    const spots = new Map<string, Spot>();
    if (!parent) return spots;
    const origin = parent.getBoundingClientRect();
    for (const child of parent.querySelectorAll<HTMLElement>("[data-glide]")) {
      const rect = child.getBoundingClientRect();
      spots.set(child.dataset.glide!, { x: rect.left - origin.left, y: rect.top - origin.top });
    }
    return spots;
  };

  useLayoutEffect(() => {
    const parent = box.current;
    if (!parent) return;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const now = measure();
    for (const child of parent.querySelectorAll<HTMLElement>("[data-glide]")) {
      const key = child.dataset.glide!;
      const was = last.current.get(key);
      const is = now.get(key)!;
      if (!was || calm || typeof child.animate !== "function") continue;
      const dx = was.x - is.x;
      const dy = was.y - is.y;
      if (Math.abs(dx) < STILL_PX && Math.abs(dy) < STILL_PX) continue;
      child.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], {
        duration: GLIDE_MS,
        easing: GLIDE_EASE,
      });
    }
    last.current = now;
  });

  useEffect(() => {
    // A new window size moves everything at once; that is not a change to show.
    const remember = () => (last.current = measure());
    window.addEventListener("resize", remember);
    return () => window.removeEventListener("resize", remember);
  }, []);

  return box;
}
