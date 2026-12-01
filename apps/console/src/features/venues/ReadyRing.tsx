const RADIUS = 8;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/** How much of the way to bookings a venue is: a ring that fills as steps are done. */
export function ReadyRing({ done, of, size = 22 }: { done: number; of: number; size?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 20 20" width={size} height={size} className="-rotate-90">
      <circle cx="10" cy="10" r={RADIUS} fill="none" strokeWidth="3" stroke="var(--tt-field)" />
      <circle
        cx="10"
        cy="10"
        r={RADIUS}
        fill="none"
        strokeWidth="3"
        strokeLinecap="round"
        stroke="var(--tt-tone)"
        strokeDasharray={CIRCUMFERENCE}
        strokeDashoffset={CIRCUMFERENCE * (1 - done / of)}
        className="transition-[stroke-dashoffset] duration-700 ease-(--tt-ease)"
      />
    </svg>
  );
}
