import { type ReactNode, useEffect, useRef } from "react";

import { HUE_CLASS, type Hue } from "./look";

/** How long to keep the part in view while the page above it is still loading. */
const SETTLE_MS = 1500;
const USER_SCROLLS = ["wheel", "touchstart", "keydown"] as const;

type Props = {
  hue: Hue;
  /** Bumped each time someone asks to see this part: it scrolls into view and flashes. */
  askedAt?: number;
  children: ReactNode;
};

/** A part of a page that a tile or link can bring into view, flashing in its hue on arrival. */
export function Spot({ hue, askedAt, children }: Props) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const part = box.current;
    if (!askedAt || !part) return;
    // Parts above may still be loading and push this one down: follow it until they settle.
    const show = () => part.scrollIntoView?.({ behavior: "smooth", block: "start" });
    const page = part.closest("main") ?? document.body;
    const growth = typeof ResizeObserver === "undefined" ? undefined : new ResizeObserver(show);
    [...page.children].forEach((child) => growth?.observe(child));
    show();
    const stop = () => growth?.disconnect();
    const timer = setTimeout(stop, SETTLE_MS);
    USER_SCROLLS.forEach((type) => window.addEventListener(type, stop, { once: true }));
    return () => {
      stop();
      clearTimeout(timer);
      USER_SCROLLS.forEach((type) => window.removeEventListener(type, stop));
    };
  }, [askedAt]);
  return (
    <div ref={box} className="relative min-w-0 scroll-mt-4">
      {children}
      {askedAt && (
        <span
          key={askedAt}
          aria-hidden
          className={`pointer-events-none absolute inset-0 rounded-[20px] tt-flash ${HUE_CLASS[hue]}`}
        />
      )}
    </div>
  );
}
