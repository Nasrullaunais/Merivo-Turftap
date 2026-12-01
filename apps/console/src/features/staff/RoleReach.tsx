import type { StaffRole } from "@turftap/contract";
import type { LucideIcon } from "lucide-react";

import { HUE_CLASS, type Hue } from "../../components/look";
import m from "../../i18n/en/staff";
import { AREAS, ROLE_REACH, type Reach } from "./roleLook";

const MARK: Record<Reach, string> = {
  change: "border-transparent bg-[var(--tt-hue)] text-white shadow-[0_3px_8px_-4px_var(--tt-hue)]",
  look: "border-transparent bg-[var(--tt-panel)] text-[var(--tt-hue)] shadow-[inset_0_0_0_1.5px_color-mix(in_oklab,var(--tt-hue)_45%,transparent)]",
  none: "border-[var(--tt-line-strong)] text-muted opacity-50",
};

/** One part of the console as a small tile: solid to change it, outlined to look, dashed when shut. */
function AreaMark({
  hue,
  icon: Icon,
  reach,
  size,
}: {
  hue: Hue;
  icon: LucideIcon;
  reach: Reach;
  size: number;
}) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-md border border-dashed transition-[background-color,color,box-shadow,opacity,border-color] duration-(--tt-dur-3) ease-(--tt-ease) ${HUE_CLASS[hue]} ${MARK[reach]}`}
      style={{ width: size, height: size }}
    >
      <Icon size={Math.round(size * 0.58)} strokeWidth={2.25} />
    </span>
  );
}

const STRIP_MARK_PX = 22;
const LEGEND_MARK_PX = 18;

type StripProps = { role: StaffRole; size?: number; className?: string };

/** A role's reach at a glance, always in the same order, so each role has its own shape. */
export function ReachStrip({ role, size = STRIP_MARK_PX, className = "" }: StripProps) {
  return (
    <ul aria-label={m.reachLabel(m.rolePlural[role])} className={`flex gap-1 ${className}`}>
      {AREAS.map(({ key, hue, icon }) => {
        const reach = ROLE_REACH[role][key];
        return (
          <li key={key} title={`${m.areas[key]}: ${m.reach[reach]}`} className="flex">
            <AreaMark hue={hue} icon={icon} reach={reach} size={size} />
            <span className="sr-only">{`${m.areas[key]}: ${m.reach[reach]}`}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** What the three looks mean, once, under the role tiles at the top of the page. */
export function ReachLegend({ className = "" }: { className?: string }) {
  return (
    <p className={`flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted ${className}`}>
      <span className="inline-flex items-center gap-1.5">
        <AreaMark hue="booking" icon={AREAS[0]!.icon} reach="change" size={LEGEND_MARK_PX} />
        {m.reach.change}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <AreaMark hue="booking" icon={AREAS[0]!.icon} reach="look" size={LEGEND_MARK_PX} />
        {m.reach.look}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <AreaMark hue="booking" icon={AREAS[0]!.icon} reach="none" size={LEGEND_MARK_PX} />
        {m.reach.none}
      </span>
    </p>
  );
}
