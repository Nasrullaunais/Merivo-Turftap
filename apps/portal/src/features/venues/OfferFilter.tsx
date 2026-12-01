import { Link } from "@tanstack/react-router";
import { LayoutGrid } from "lucide-react";

import { OFFER_HUES, OFFER_ICONS, offerSlug, type Offer } from "../../components/sportLook";
import sports from "../../i18n/en/sports";

const CHIP =
  "group inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-[var(--tt-panel)] pr-4.5 pl-1.5 text-sm font-semibold shadow-[var(--tt-shadow-card)] ring-1 ring-[var(--tt-line)] outline-none transition-[background-color,color,box-shadow,scale] duration-200 hover:ring-[var(--tt-line-strong)] hover:shadow-[var(--tt-shadow-raised)] focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.97] aria-[current=true]:bg-cobalt aria-[current=true]:text-white aria-[current=true]:ring-cobalt";
const TILE =
  "tt-tile size-9 rounded-full transition-[scale,rotate,background-color,color] duration-300 ease-[var(--tt-ease-pop)] group-hover:scale-110 group-hover:-rotate-8 group-aria-[current=true]:bg-volt group-aria-[current=true]:text-cobalt";

/** Narrows the venues to one sport or the gym. The choice is in the address, so Back keeps it. */
export function OfferFilter({ offers, chosen }: { offers: Offer[]; chosen?: Offer }) {
  return (
    <nav
      aria-label={sports.filterLabel}
      className="-mx-4 flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none]"
    >
      <Link
        to="/"
        search={{}}
        hash="venues"
        replace
        resetScroll={false}
        aria-current={chosen === undefined}
        className={CHIP}
      >
        <span className={`${TILE} tt-hue-plain`}>
          <LayoutGrid size={16} aria-hidden />
        </span>
        {sports.everything}
      </Link>
      {offers.map((offer) => {
        const Icon = OFFER_ICONS[offer];
        return (
          <Link
            key={offer}
            to="/"
            search={{ offer: offerSlug(offer) }}
            hash="venues"
            replace
            resetScroll={false}
            aria-current={offer === chosen}
            className={CHIP}
          >
            <span className={`${TILE} ${OFFER_HUES[offer]}`}>
              <Icon size={16} aria-hidden />
            </span>
            {sports.names[offer]}
          </Link>
        );
      })}
    </nav>
  );
}
