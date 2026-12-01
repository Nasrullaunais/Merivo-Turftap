import type { Venue } from "@turftap/contract/client";
import { Layers, MapPin } from "lucide-react";

import { HUE_CLASS, sweepIndex } from "../../components/look";
import m from "../../i18n/en/staff";
import type { VenueAccess } from "./venueAccess";

const CHIP =
  "inline-flex h-7 max-w-full animate-tt-pop items-center gap-1.5 rounded-lg px-2 text-xs font-semibold";

/** Where someone works, as place chips: one "All venues", or a chip per venue. */
export function VenueChips({
  access,
  venues,
}: {
  access: VenueAccess;
  venues: Venue[] | undefined;
}) {
  if (access.allVenues)
    return (
      <span
        className={`${CHIP} ${HUE_CLASS.place} bg-[color-mix(in_oklab,var(--tt-hue)_12%,var(--tt-panel))] text-[color-mix(in_oklab,var(--tt-hue)_75%,black)]`}
      >
        <Layers aria-hidden size={14} />
        {m.allVenues}
      </span>
    );
  const names = new Map(venues?.map((venue) => [venue.id, venue.name]));
  return (
    <ul aria-label={m.venuesLabel} className="flex min-w-0 flex-wrap gap-1.5">
      {access.venueIds.map((id, index) => (
        <li
          key={id}
          style={sweepIndex(index)}
          className={`${CHIP} ${HUE_CLASS.place} bg-[var(--tt-panel)] text-foreground shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--tt-hue)_30%,transparent)] [animation-delay:calc(var(--i)*40ms)]`}
        >
          <MapPin aria-hidden size={13} className="shrink-0 text-[var(--tt-hue)]" />
          <span className="truncate">{names.get(id) ?? m.unknownVenue(id)}</span>
        </li>
      ))}
    </ul>
  );
}
