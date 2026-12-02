import { Relic } from "./Relic";
import { relicsFor, type RelicSlot } from "./relicLook";
import type { Offer } from "./sportLook";

const ENTRY_START_MS = 250;
const ENTRY_STEP_MS = 90;
const FAR_BLUR_PX = 1.5;
const FLOAT_FOR_MS = 5000;
const SWING_MS = 2200;
const SWING_STEP_MS = 600;

type Props = {
  offers: readonly Offer[];
  slots: readonly RelicSlot[];
  className?: string;
};

/**
 * Sports things that fly in once, float for a few seconds, then rest. Far ones are smaller,
 * blurred and move less as the page scrolls, so the field has depth.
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
        const swingMs = SWING_MS + (index % 3) * SWING_STEP_MS;
        const swings = Math.ceil(FLOAT_FOR_MS / swingMs);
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
          "--tt-float-for": `${swingMs}ms`,
          "--tt-float-swings": swings,
          // Starts part-way into the swings, so every item comes to rest at FLOAT_FOR_MS.
          "--tt-float-delay": `${FLOAT_FOR_MS - swings * swingMs}ms`,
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
