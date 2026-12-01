import { gridFor } from "./browseLook";
import { arrivalDelay } from "./look";

const SKELETON_CARDS = 3;

type Props = {
  label: string;
  count?: number;
  /** The height of the cards that replace them, so nothing moves when they land. */
  className?: string;
};

/** Tall cobalt cards shaped like the picture cards on their way, with their words as faint bars. */
export function CardSkeletons({
  label,
  count = SKELETON_CARDS,
  className = "min-h-[23rem]",
}: Props) {
  return (
    <ul role="status" aria-label={label} className={gridFor(count)}>
      {Array.from({ length: count }, (_, index) => (
        <li key={index} className="animate-tt-fade" style={arrivalDelay(index)}>
          <div
            className={`tt-band tt-waiting grid h-full content-end gap-3 rounded-[1.75rem] p-5 opacity-90 ${className}`}
          >
            <span className="h-10 w-2/3 rounded-lg bg-white/14" />
            <span className="h-5 w-1/2 rounded-full bg-white/10" />
            <span className="h-16 rounded-2xl bg-white/8" />
          </div>
        </li>
      ))}
    </ul>
  );
}
