import { TONE_CLASS, type Tone, sweepIndex } from "../../components/look";
import { useScrollEdges } from "../../components/useScrollEdges";
import m from "../../i18n/en/gym";
import type { Show } from "./gymModel";

const CHIPS: { show: Show; tone?: Tone }[] = [
  { show: "all" },
  { show: "active", tone: "good" },
  { show: "endingSoon", tone: "watch" },
  { show: "owing", tone: "watch" },
  { show: "toCheck", tone: "busy" },
  { show: "unpaid", tone: "watch" },
  { show: "finished", tone: "off" },
];

type Props = {
  show: Show;
  onShow: (show: Show) => void;
  countOf: (show: Show) => number | undefined;
};

/** Which memberships the list shows, with how many each holds; empty ones step aside. */
export function ShowChips({ show, onShow, countOf }: Props) {
  const shown = CHIPS.filter(
    (chip) => chip.show === "all" || chip.show === show || (countOf(chip.show) ?? 0) > 0,
  );
  const { ref, style } = useScrollEdges<HTMLDivElement>();
  return (
    <div
      ref={ref}
      style={style}
      role="group"
      aria-label={m.shows}
      className="-mx-1 flex min-w-0 gap-1.5 overflow-x-auto px-1 py-1 [scrollbar-width:none] tt-sweep"
    >
      {shown.map(({ show: each, tone }, index) => {
        const count = countOf(each);
        return (
          <button
            key={each}
            type="button"
            aria-pressed={each === show}
            onClick={() => onShow(each)}
            style={sweepIndex(index)}
            className={`group inline-flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[var(--tt-line)] bg-[var(--tt-panel)] ps-3 pe-1.5 text-sm font-medium whitespace-nowrap outline-none select-none transition-[background-color,border-color,color,box-shadow,scale] duration-(--tt-dur-2) ease-(--tt-ease) hover:bg-[var(--tt-hover)] focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] aria-pressed:border-transparent aria-pressed:bg-accent aria-pressed:text-accent-foreground aria-pressed:shadow-[0_6px_14px_-6px_var(--accent)] pointer-coarse:h-11 ${tone ? TONE_CLASS[tone] : ""}`}
          >
            {tone && <span aria-hidden className="tt-dot" />}
            {m.show[each]}
            <span
              key={count}
              className="grid h-6 min-w-6 animate-tt-pop place-items-center rounded-full bg-[var(--tt-field)] px-1.5 text-xs font-semibold text-muted tabular-nums group-aria-pressed:bg-white/20 group-aria-pressed:text-accent-foreground"
            >
              {count ?? "–"}
            </span>
          </button>
        );
      })}
    </div>
  );
}
