import { TONE_CLASS, type Tone } from "../../components/look";
import m from "../../i18n/en/venues";
import type { NextOpening, OpenState } from "./venueModel";

const opensLabel = (next: NextOpening | undefined) => {
  if (!next) return m.open.noHours;
  if (next.inDays === 0) return m.open.opensToday(next.opens);
  if (next.inDays === 1) return m.open.opensTomorrow(next.opens);
  return m.open.opensOn(next.date, next.opens);
};

function look(state: OpenState): { tone: Tone; label: string; detail?: string } {
  if (state.kind === "open")
    return state.closingSoon
      ? { tone: "watch", label: m.open.closesAt(state.closes) }
      : { tone: "good", label: m.open.openUntil(state.closes) };
  if (state.kind === "closedDate")
    return { tone: "off", label: m.open.closedDate(state.reason), detail: opensLabel(state.next) };
  return { tone: "off", label: m.open.closed, detail: opensLabel(state.next) };
}

type Props = { state: OpenState; className?: string };

/** Open right now on the venue's clock, with a live dot; closed says when it opens next. */
export function OpenPill({ state, className = "" }: Props) {
  const { tone, label, detail } = look(state);
  return (
    <span
      key={`${state.kind}-${label}`}
      className={`tt-pill h-7 animate-tt-pop px-3 text-[0.8rem] ${TONE_CLASS[tone]} ${className}`}
    >
      <span aria-hidden className="relative grid size-2 place-items-center">
        {state.kind === "open" && (
          <span className="absolute inset-0 animate-tt-breathe rounded-full bg-[var(--tt-tone)]" />
        )}
        <span className="size-2 rounded-full bg-[var(--tt-tone)]" />
      </span>
      {label}
      {detail && <span className="font-normal opacity-80">· {detail}</span>}
    </span>
  );
}
