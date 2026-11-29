import { useEffect, useRef, useState } from "react";

const COUNT_UP_MS = 520;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const easeOut = (progress: number) => 1 - (1 - progress) ** 3;

/**
 * A number that counts up from zero the first time it is known, then follows its value
 * without counting again (console-design.md §6.2 "Count-up"). Reduced motion shows it at once.
 */
export function useCountUp(target: number | undefined): number | undefined {
  const [shown, setShown] = useState<number>();
  const hasCounted = useRef(false);

  useEffect(() => {
    if (target === undefined) return;
    const still =
      hasCounted.current ||
      window.matchMedia?.(REDUCED_MOTION).matches ||
      typeof requestAnimationFrame !== "function";
    hasCounted.current = true;
    if (still) {
      setShown(target);
      return;
    }
    const start = performance.now();
    let frame = requestAnimationFrame(function step(time) {
      const progress = Math.min(1, Math.max(0, time - start) / COUNT_UP_MS);
      setShown(target * easeOut(progress));
      if (progress < 1) frame = requestAnimationFrame(step);
    });
    return () => {
      cancelAnimationFrame(frame);
      setShown(target);
    };
  }, [target]);

  if (target === undefined) return undefined;
  return shown ?? 0;
}
