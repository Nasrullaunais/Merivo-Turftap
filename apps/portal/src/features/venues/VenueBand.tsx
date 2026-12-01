import type { Venue } from "@turftap/contract/client";
import { MapPin, Phone } from "lucide-react";

import { BackLink } from "../../components/BackLink";
import { OpenPill } from "../../components/OpenPill";
import { PageBand } from "../../components/PageBand";
import type { Offer } from "../../components/sportLook";
import m from "../../i18n/en/venues";

/** The top of a venue's page: its own photo when it has one, name, address, open status and Call. */
export function VenueBand({ venue, offers }: { venue: Venue; offers: Offer[] }) {
  return (
    <PageBand
      photoOf={{ venueId: venue.id }}
      offers={offers}
      alternate
      alt={m.coverAlt(venue.name)}
      top={<BackLink to="/" label={m.allVenues} onBand />}
      title={<span className="uppercase">{venue.name}</span>}
    >
      <p className="flex w-full items-start gap-1.5">
        <MapPin size={17} aria-hidden className="mt-0.5 shrink-0 text-volt" />
        {venue.address}
      </p>
      {venue.description && (
        <p className="w-full max-w-prose text-pretty text-white/70">{venue.description}</p>
      )}
      <div className="mt-2 flex w-full flex-wrap items-center gap-3">
        <OpenPill venue={venue} />
        <a href={`tel:${venue.phone}`} className="tt-ghost-button min-h-11 px-4.5 text-sm">
          <Phone size={16} aria-hidden />
          {m.call}
        </a>
      </div>
    </PageBand>
  );
}
