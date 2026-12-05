import { useState } from "react";

import { useCoverPhoto } from "../lib/photos/useCoverPhoto";
import { OFFER_PHOTOS, PHOTOS } from "./photos";
import { BAND_SLOTS, PHONE_BAND_SLOTS } from "./relicLook";
import { RelicField } from "./RelicField";
import type { Offer } from "./sportLook";

type Props = {
  /** Whose own photo to show; without one, a stock photo of the first offer is toned in. */
  photoOf?: { venueId: number } | { resourceId: number };
  offers: readonly Offer[];
  /** Pick the second stock photo, so a page under another band doesn't repeat it. */
  alternate?: boolean;
  alt?: string;
  /** Above the title: the way back. */
  top?: React.ReactNode;
  title: React.ReactNode;
  /** Under the title: one line, pills or the page's actions. */
  children?: React.ReactNode;
};

/**
 * The cobalt top of every page: a photo toned in, sports things floating on the right, the title
 * in scoreboard letters. The page's sheet (`tt-sheet`) rises over its bottom edge.
 */
export function PageBand({ photoOf, offers, alternate, alt = "", top, title, children }: Props) {
  const own = useCoverPhoto(photoOf ?? { venueId: 0 }, photoOf !== undefined);
  const [loaded, setLoaded] = useState(false);
  const stock = offers[0] ? OFFER_PHOTOS[offers[0]][alternate ? 1 : 0] : PHOTOS.stadiumNight;
  const waitingForOwn = photoOf !== undefined && own.isPending;
  return (
    <header className="tt-band tt-grain pt-16">
      {!waitingForOwn &&
        (own.data ? (
          <img
            src={own.data.url}
            alt={alt}
            onLoad={() => setLoaded(true)}
            data-loaded={loaded}
            className="tt-band-photo-true tt-cover-img"
          />
        ) : (
          <img src={stock} alt="" className="tt-band-photo tt-photo-settle" />
        ))}
      <div className="tt-band-shade" />
      <RelicField
        offers={offers}
        slots={BAND_SLOTS}
        className="top-16 right-0 bottom-0 left-1/3 hidden sm:block"
      />
      <RelicField
        offers={offers}
        slots={PHONE_BAND_SLOTS}
        className="top-16 right-0 h-24 w-36 sm:hidden"
      />
      <div className="relative z-10 mx-auto grid max-w-5xl gap-4 px-4 pt-6 pb-14 sm:pt-10 sm:pb-20">
        {top && <div className="tt-arrive">{top}</div>}
        <h1 className="tt-display max-w-[14ch] text-[2.75rem] text-balance sm:text-6xl lg:text-7xl">
          <span className="tt-line">
            <span style={{ "--tt-line-delay": "80ms" } as React.CSSProperties}>{title}</span>
          </span>
        </h1>
        {children && (
          <div
            className="tt-arrive flex flex-wrap items-center gap-2 text-white/85"
            style={{ "--tt-arrive-delay": "220ms" } as React.CSSProperties}
          >
            {children}
          </div>
        )}
      </div>
    </header>
  );
}
