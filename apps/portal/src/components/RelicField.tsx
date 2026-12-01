import { Relic } from "./Relic";
import { relicsFor, type RelicSlot } from "./relicLook";
import type { Offer } from "./sportLook";

const ENTRY_START_MS = 250;
const ENTRY_STEP_MS = 90;
const FAR_BLUR_PX = 1.5;

type Props = {
  offers: readonly Offer[];
  slots: readonly RelicSlot[];
  className?: string;
};

/**
 * Sports things that fly in once, then float. Far ones are smaller, blurred and move less as the
 * page scrolls, so the field has depth.
 */
export function RelicField({ offers, slots, className = "" }: Props) {
  const kinds = relicsFor(offers, slots.length);
  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute [--u:clamp(1.2rem,2.8vw,2.1rem)] ${className}`}
    >
      {slots.map((slot, index) => {
        const fromRight = slot.x > 50;
        const style = {
          left: `${slot.x}%`,
          top: `${slot.y}%`,
          width: `calc(var(--u) * ${slot.size})`,
          zIndex: Math.round(slot.depth * 10),
          "--tt-depth": slot.depth,
          "--tt-tilt": `${slot.tilt}deg`,
          "--tt-relic-blur": `${(1 - slot.depth) ** 2 * FAR_BLUR_PX}px`,
          "--tt-relic-delay": `${ENTRY_START_MS + index * ENTRY_STEP_MS}ms`,
          "--tt-relic-from-x": `${fromRight ? 140 : -140}px`,
          "--tt-relic-spin": `${fromRight ? 120 : -120}deg`,
          "--tt-float-for": `${6 + (index % 3) * 1.6}s`,
          "--tt-float-delay": `${-index * 1.3}s`,
          "--tt-float-by": `${-8 - slot.depth * 10}px`,
        } as React.CSSProperties;
        return (
          <span key={index} className="tt-relic" style={style}>
            <span className="tt-relic-drift">
              <span className="tt-relic-float">
                <Relic kind={kinds[index]!} className="block w-full" />
              </span>
            </span>
          </span>
        );
      })}
    </div>
  );
}
