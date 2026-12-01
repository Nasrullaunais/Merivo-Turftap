import { useState } from "react";

import { useCoverPhoto } from "../lib/photos/useCoverPhoto";

type Props = {
  /** Whose own photo to show; it keeps its true colours and wins over the stock one. */
  photoOf?: { venueId: number } | { resourceId: number };
  /** A stock photo from `photos.ts`, toned into cobalt until the card's `group` is hovered. */
  stock: string;
  alt: string;
};

/** Fills its positioned parent from behind with a photo, darkened at the bottom so white words read. */
export function PhotoFill({ photoOf, stock, alt }: Props) {
  const own = useCoverPhoto(photoOf ?? { venueId: 0 }, photoOf !== undefined);
  const [loaded, setLoaded] = useState(false);
  const useStock = photoOf === undefined || (!own.isPending && !own.data);
  return (
    <div className="absolute inset-0 -z-10 overflow-hidden bg-cobalt">
      <div className="absolute inset-0 transition-transform duration-700 ease-[var(--tt-ease)] group-hover:scale-[1.05]">
        {useStock && (
          <img
            src={stock}
            alt=""
            loading="lazy"
            className="size-full object-cover opacity-80 mix-blend-luminosity grayscale transition-[filter,opacity,mix-blend-mode] duration-500 ease-[var(--tt-ease)] group-hover:opacity-100 group-hover:mix-blend-normal group-hover:grayscale-0"
          />
        )}
        {own.data && (
          <img
            src={own.data.url}
            alt={alt}
            loading="lazy"
            onLoad={() => setLoaded(true)}
            data-loaded={loaded}
            className="tt-cover-img absolute inset-0 size-full object-cover"
          />
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-cobalt-deep via-cobalt-deep/30 via-40% to-transparent" />
    </div>
  );
}
