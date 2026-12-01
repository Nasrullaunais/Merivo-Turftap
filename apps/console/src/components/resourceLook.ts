import type { ResourceType } from "@turftap/contract";
import { CircleDot, Goal, type LucideIcon, Table2 } from "lucide-react";

/** Each resource type's icon, on the place hue (console-design.md §3.2). */
export const TYPE_ICONS: Record<ResourceType, LucideIcon> = {
  FUTSAL_COURT: Goal,
  TABLE_TENNIS_TABLE: Table2,
  POOL_TABLE: CircleDot,
};

/** Each type, most first, with how many of it. */
export const countByType = (resources: { type: ResourceType }[]) => {
  const counts = new Map<ResourceType, number>();
  for (const { type } of resources) counts.set(type, (counts.get(type) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]);
};
