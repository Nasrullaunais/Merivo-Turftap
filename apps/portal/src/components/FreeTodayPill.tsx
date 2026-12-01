import type { Resource, Venue } from "@turftap/contract/client";

import { GlassPill } from "./GlassPill";
import { todayLook } from "./todayLook";
import { useFreeToday } from "./useFreeToday";

/** Today at a glance, on a band: when it is free next, or how few are left. */
export function FreeTodayPill({
  resources,
  venue,
}: {
  resources: readonly Resource[];
  venue: Venue;
}) {
  const today = useFreeToday(resources, venue);
  if (!today) return null;
  const look = todayLook(today, venue.timeZone);
  return (
    <GlassPill tone={look.tone} live={look.live}>
      {look.text}
    </GlassPill>
  );
}
