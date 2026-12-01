import type { ResourceType } from "@turftap/contract";

import m from "../i18n/en/resources";
import { countByType, TYPE_ICONS } from "./resourceLook";

type Props = {
  resources: { type: ResourceType }[];
  /** Writes each type's name beside its count, where there is room ("2 futsal courts"). */
  named?: boolean;
};

/** What a venue holds: one icon and number per resource type. */
export function TypeCounts({ resources, named }: Props) {
  if (resources.length === 0) return null;
  const counts = countByType(resources);
  return (
    <span
      role="img"
      aria-label={counts.map(([type, count]) => m.typeCount(type, count)).join(", ")}
      className="flex flex-wrap gap-1.5"
    >
      {counts.map(([type, count]) => {
        const Icon = TYPE_ICONS[type];
        return (
          <span
            key={type}
            title={m.typeCount(type, count)}
            className="inline-flex h-7 animate-tt-pop items-center gap-1.5 rounded-lg bg-[color-mix(in_oklab,var(--tt-hue)_10%,var(--tt-panel))] px-2 text-xs font-semibold text-[color-mix(in_oklab,var(--tt-hue)_80%,black)] tabular-nums tt-hue-place"
          >
            <Icon aria-hidden size={14} />
            {named ? m.typeCount(type, count) : count}
          </span>
        );
      })}
    </span>
  );
}
