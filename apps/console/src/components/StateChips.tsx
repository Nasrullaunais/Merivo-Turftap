import type { LucideIcon } from "lucide-react";
import type { CSSProperties } from "react";

import { sweepIndex } from "./look";
import { useScrollEdges } from "./useScrollEdges";

export type StateChip<Show> = {
  show: Show | undefined;
  label: string;
  icon: LucideIcon;
  /** `HUE_COLOUR` or `TONE_COLOUR` of what the chip counts. */
  colour: string;
  count: number | undefined;
};

type Props<Show> = {
  /** What the chips count, for screen readers: "Bookings by state". */
  label: string;
  chips: StateChip<Show>[];
  /** A share from 0 to 1, drawn as a ring on the first chip, with what screen readers hear. */
  share?: { value: number; label: (percent: number) => string };
  show: Show | undefined;
  onShow: (show: Show | undefined) => void;
};

const RING_RADIUS = 9;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;
const PERCENT = 100;

/** Counts that double as filters, small enough to leave the grid the room; pressing again clears. */
export function StateChips<Show>({ label, chips, share, show, onShow }: Props<Show>) {
  const { ref, style } = useScrollEdges<HTMLDivElement>();
  return (
    <div
      ref={ref}
      style={style}
      role="group"
      aria-label={label}
      className="-m-1 flex min-w-0 gap-2 overflow-x-auto p-1 tt-sweep [scrollbar-width:none]"
    >
      {chips.map((chip, index) => {
        const isOn = show === chip.show;
        const isEmpty = chip.count === 0;
        return (
          <button
            key={chip.label}
            type="button"
            aria-pressed={isOn}
            disabled={chip.count === undefined}
            onClick={() => onShow(isOn ? undefined : chip.show)}
            style={{ ...sweepIndex(index), "--c": chip.colour } as CSSProperties}
            className={`group inline-flex h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border ps-1.5 pe-3.5 text-sm font-medium whitespace-nowrap outline-none transition-[translate,scale,box-shadow,background-color,border-color,opacity] duration-(--tt-dur-2) ease-(--tt-ease) focus-visible:ring-2 focus-visible:ring-focus enabled:hover:-translate-y-0.5 enabled:hover:shadow-[var(--tt-shadow-raised)] enabled:active:translate-y-0 enabled:active:scale-[0.97] disabled:cursor-default ${isOn ? "border-[color-mix(in_oklab,var(--c)_55%,transparent)] bg-[color-mix(in_oklab,var(--c)_12%,var(--tt-panel))] ring-2 ring-[color-mix(in_oklab,var(--c)_22%,transparent)]" : "border-[var(--tt-line)] bg-[var(--tt-panel)]/85 enabled:hover:border-[color-mix(in_oklab,var(--c)_45%,transparent)]"} ${isEmpty && !isOn ? "opacity-70" : ""}`}
          >
            {index === 0 && share ? (
              <ShareRing share={share.value} isOn={isOn} />
            ) : (
              <span
                aria-hidden
                className={`grid size-8 place-items-center rounded-full transition-[background-color,color,scale] duration-(--tt-dur-2) group-enabled:group-hover:scale-110 ${isOn ? "bg-[var(--c)] text-white" : "bg-[color-mix(in_oklab,var(--c)_14%,var(--tt-panel))] text-[var(--c)]"}`}
              >
                <chip.icon size={16} strokeWidth={2.25} />
              </span>
            )}
            <span>{chip.label}</span>
            <span
              key={String(chip.count)}
              className="min-w-5 animate-tt-pop text-center text-base font-semibold tabular-nums text-[color-mix(in_oklab,var(--c)_75%,black)]"
            >
              {chip.count ?? "–"}
            </span>
            {index === 0 && share && (
              <span className="sr-only">{share.label(Math.round(share.value * PERCENT))}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** How full the shown time is, as a ring with the percentage in it. */
function ShareRing({ share, isOn }: { share: number; isOn: boolean }) {
  const percent = Math.round(share * PERCENT);
  return (
    <span className="relative grid size-8 place-items-center">
      <svg aria-hidden viewBox="0 0 24 24" className="absolute inset-0 -rotate-90">
        <circle
          cx="12"
          cy="12"
          r={RING_RADIUS}
          fill={isOn ? "var(--c)" : "none"}
          stroke="color-mix(in oklab, var(--c) 18%, transparent)"
          strokeWidth="3"
        />
        <circle
          cx="12"
          cy="12"
          r={RING_RADIUS}
          fill="none"
          stroke={isOn ? "white" : "var(--c)"}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={RING_LENGTH}
          strokeDashoffset={RING_LENGTH * (1 - share)}
          className="transition-[stroke-dashoffset] duration-700 ease-(--tt-ease)"
        />
      </svg>
      <span
        aria-hidden
        className={`relative text-[9px] font-bold tabular-nums ${isOn ? "text-white" : "text-[var(--c)]"}`}
      >
        {`${percent}%`}
      </span>
    </span>
  );
}
