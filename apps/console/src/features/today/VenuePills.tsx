import type { Venue } from "@turftap/contract/client";
import { Layers, MapPin } from "lucide-react";

import { TrackPills } from "../../components/Pills";
import m from "../../i18n/en/today";

const ALL = "all";

type Props = {
  venues: Venue[];
  picked: Venue | undefined;
  onPick: (venueId: number | undefined) => void;
};

/** Narrows Today to one venue; only for people who work at more than one. */
export function VenuePills({ venues, picked, onPick }: Props) {
  if (venues.length < 2) return null;
  return (
    <TrackPills
      name="todayVenue"
      label={m.venueLabel}
      value={picked ? String(picked.id) : ALL}
      onChange={(value) => onPick(value === ALL ? undefined : Number(value))}
      choices={[
        { value: ALL, label: m.allVenues, icon: Layers },
        ...venues.map((venue) => ({ value: String(venue.id), label: venue.name, icon: MapPin })),
      ]}
    />
  );
}
