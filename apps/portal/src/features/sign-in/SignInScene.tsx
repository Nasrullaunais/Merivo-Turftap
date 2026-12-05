import type { ReactNode } from "react";

import { OFFER_PHOTOS, PHOTOS } from "../../components/photos";
import type { RelicSlot } from "../../components/relicLook";
import { RelicField } from "../../components/RelicField";
import type { Offer } from "../../components/sportLook";

/** Things float on both sides of the card on wide screens, and peek out around it on phones. */
const SLOTS: RelicSlot[] = [
  { x: 14, y: 34, size: 4.6, depth: 1, tilt: -12 },
  { x: 86, y: 24, size: 3.2, depth: 0.6, tilt: 18 },
  { x: 84, y: 74, size: 4.4, depth: 0.9, tilt: -6 },
  { x: 20, y: 82, size: 2.4, depth: 0.4, tilt: 30 },
  { x: 60, y: 8, size: 1.8, depth: 0.25, tilt: 12 },
];

type Props = {
  /** What the customer is signing in to book, so the photo and things match; unknown while loading. */
  offers?: readonly Offer[];
  children: ReactNode;
};

/** The whole screen is the band; the question sits on a frosted card in the middle of it. */
export function SignInScene({ offers, children }: Props) {
  const photo = offers?.[0] ? OFFER_PHOTOS[offers[0]][1] : PHOTOS.floodlights;
  return (
    <section className="tt-band tt-grain grid min-h-[100svh] pt-16">
      {offers && <img src={photo} alt="" className="tt-band-photo tt-photo-settle" />}
      <div className="tt-band-shade" />
      {offers && <RelicField offers={offers} slots={SLOTS} className="inset-0" />}
      <div className="relative z-10 mx-auto w-full max-w-md px-4 pt-4 pb-28 sm:pt-12 sm:pb-24">
        <div className="tt-glass-card tt-arrive grid min-h-[27rem] content-start p-6 sm:p-8">
          {children}
        </div>
      </div>
    </section>
  );
}
