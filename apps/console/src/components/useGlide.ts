import { useEffect, useLayoutEffect, useRef } from "react";

const GLIDE_MS = 320;
const GLIDE_EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";
/** Moves smaller than this are rounding, not a change of place. */
const STILL_PX = 1;

type Spot = { x: number; y: number };

/** Where the layout puts an element on the page, leaving out any slide or entry animation. */
const layoutSpot = (element: HTMLElement): Spot => {
  let x = 0;
  let y = 0;
  for (let at: Element | null = element; at instanceof HTMLElement; at = at.offsetParent) {
    x += at.offsetLeft;
    y += at.offsetTop;
  }
  return { x, y };
};

/** Things marked `data-glide="<key>"` inside the returned box slide to their new place when a
 * filter, a removal or a new item moves them, instead of jumping there. */
export function useGlide<E extends HTMLElement>() {
  const box = useRef<E>(null);
  const last = useRef(new Map<string, Spot>());
  const slides = useRef(new WeakMap<HTMLElement, Animation>());

  const measure = () => {
    const parent = box.current;
    const spots = new Map<string, Spot>();
    if (!parent) return spots;
    const origin = layoutSpot(parent);
    for (const child of parent.querySelectorAll<HTMLElement>("[data-glide]")) {
      const spot = layoutSpot(child);
      spots.set(child.dataset.glide!, { x: spot.x - origin.x, y: spot.y - origin.y });
    }
    return spots;
  };

  useLayoutEffect(() => {
    const parent = box.current;
    if (!parent) return;
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const now = measure();
    for (const child of parent.querySelectorAll<HTMLElement>("[data-glide]")) {
      const was = last.current.get(child.dataset.glide!);
      const is = now.get(child.dataset.glide!)!;
      if (!was || calm || typeof child.animate !== "function") continue;
      if (Math.abs(was.x - is.x) < STILL_PX && Math.abs(was.y - is.y) < STILL_PX) continue;
      // Moved again mid-slide: carry on from where it is drawn now, not from its old place.
      const drawn = child.getBoundingClientRect();
      slides.current.get(child)?.cancel();
      const resting = child.getBoundingClientRect();
      const dx = was.x - is.x + drawn.left - resting.left;
      const dy = was.y - is.y + drawn.top - resting.top;
      const slide = child.animate([{ translate: `${dx}px ${dy}px` }, { translate: "0 0" }], {
        duration: GLIDE_MS,
        easing: GLIDE_EASE,
      });
      slides.current.set(child, slide);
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
