import { ArrowUpRight } from "lucide-react";

import { PhotoFill } from "./PhotoFill";
import { Relic } from "./Relic";
import type { RelicKind } from "./relicLook";

/** Put on the card's one link, so a tap anywhere on the card follows it. */
export const STRETCHED_LINK =
  "outline-none after:absolute after:inset-0 after:z-10 after:rounded-[1.75rem] after:content-[''] focus-visible:after:ring-4 focus-visible:after:ring-volt focus-visible:after:ring-inset";

type Props = {
  photoOf?: { venueId: number } | { resourceId: number };
  /** A stock photo from `photos.ts`, used when there is no own photo. */
  stock: string;
  alt: string;
  /** A sports thing hanging over the top right corner, spinning a little on hover. */
  relic?: RelicKind;
  /** A glass chip in the top left corner. */
  corner?: React.ReactNode;
  /** The heading, holding the card's link. */
  title: React.ReactNode;
  className?: string;
  /** What sits under the name, such as the price. */
  children?: React.ReactNode;
  /** Under that on narrow cards, beside the name on a `wide` one: what is free today. */
  aside?: React.ReactNode;
  /** The card spans the sheet alone, so the aside moves up beside the name. */
  wide?: boolean;
};

/** A tall photo card that leads on: the name in scoreboard letters over the darkened bottom. */
export function PictureCard(props: Props) {
  const {
    photoOf,
    stock,
    alt,
    relic,
    corner,
    title,
    className = "",
    children,
    aside,
    wide,
  } = props;
  return (
    <article className={`tt-picture-card group ${className}`}>
      <div className="absolute inset-0 -z-10 overflow-hidden rounded-[1.75rem]">
        <PhotoFill photoOf={photoOf} stock={stock} alt={alt} />
      </div>
      {relic && <Relic kind={relic} className="tt-card-relic" />}
      {corner && <div className="absolute top-4 left-4">{corner}</div>}
      <div
        className={`grid gap-4 p-4 sm:p-5 ${wide ? "sm:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] sm:items-end sm:gap-10 sm:p-7" : ""}`}
      >
        <div className="grid gap-3">
          <div className="flex items-end gap-3">
            <h3 className="tt-display min-w-0 flex-1 text-4xl text-balance sm:text-5xl">{title}</h3>
            <span aria-hidden className="tt-card-arrow">
              <ArrowUpRight size={22} />
            </span>
          </div>
          {children}
        </div>
        {aside}
      </div>
    </article>
  );
}
