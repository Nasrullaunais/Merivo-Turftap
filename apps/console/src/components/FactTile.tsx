import type { LucideIcon } from "lucide-react";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

import { HUE_CLASS, type Hue } from "./look";

type Props = {
  hue: Hue;
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  /** What screen readers hear in place of a drawn value, such as a little week of hours. */
  words?: string;
  /** Still needs setting up: amber, with an arrow and `setUpLabel` for screen readers. */
  needsSetUp?: boolean;
  setUpLabel?: string;
  onPress: () => void;
};

/** One part of a record at a glance in its header; pressing it brings that part into view. */
export function FactTile({ hue, icon: Icon, label, value, words, needsSetUp, ...props }: Props) {
  return (
    <button
      type="button"
      onClick={props.onPress}
      className={`group relative flex min-h-16 w-full min-w-0 cursor-pointer items-center gap-2.5 rounded-2xl border p-2.5 text-start @xl:min-h-[4.5rem] @xl:gap-3 @xl:p-3 outline-none transition-[translate,box-shadow,background-color,border-color] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-0.5 hover:shadow-[var(--tt-shadow-raised)] focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.98] ${HUE_CLASS[hue]} ${
        needsSetUp
          ? "tt-tone-watch border-[color-mix(in_oklab,var(--tt-tone)_45%,transparent)] bg-[color-mix(in_oklab,var(--tt-tone)_8%,var(--tt-panel))]"
          : "border-[var(--tt-line)] bg-[var(--tt-panel)] hover:border-[var(--tt-line-strong)]"
      }`}
    >
      <span className="size-9 tt-tile-solid transition-transform duration-(--tt-dur-2) group-hover:scale-105 group-hover:-rotate-3 @xl:size-10">
        <Icon aria-hidden size={18} />
      </span>
      <span className="grid min-w-0 flex-1 gap-0.5">
        <span className="truncate text-xs text-muted">{label}</span>
        <span
          className={`line-clamp-2 text-sm leading-snug font-semibold break-words ${needsSetUp ? "tt-tone-text" : ""}`}
        >
          {words && <span className="sr-only">{words}</span>}
          <span aria-hidden={!!words || undefined}>{value}</span>
        </span>
      </span>
      {needsSetUp && (
        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold tt-tone-text">
          <span className="sr-only">{props.setUpLabel}</span>
          <ArrowRight
            aria-hidden
            size={14}
            className="transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
          />
        </span>
      )}
    </button>
  );
}
