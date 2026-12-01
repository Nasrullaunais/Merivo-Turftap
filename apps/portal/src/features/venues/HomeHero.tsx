import { ArrowDown } from "lucide-react";

import { PHOTOS } from "../../components/photos";
import { HERO_SLOTS } from "../../components/relicLook";
import { RelicField } from "../../components/RelicField";
import type { Offer } from "../../components/sportLook";
import m from "../../i18n/en/home";
import sports from "../../i18n/en/sports";
import { FreeBoard } from "./FreeBoard";
import type { useBrowse } from "./useBrowse";

const LINE_START_MS = 120;
const LINE_STEP_MS = 110;
const delay = (ms: number) => ({ "--tt-arrive-delay": `${ms}ms` }) as React.CSSProperties;

type Props = { tenant: string; browse: ReturnType<typeof useBrowse> };

/** The front page's first screen: the business, what it offers, one volt button, and what's free now. */
export function HomeHero({ tenant, browse }: Props) {
  const offers: Offer[] = browse?.offers.map((one) => one.offer) ?? [];
  const names = offers.map((offer, index) =>
    index === 0 ? sports.names[offer] : sports.names[offer].toLowerCase(),
  );
  return (
    <section className="tt-band tt-grain flex min-h-[min(100svh,58rem)] flex-col pt-16">
      <img src={PHOTOS.stadiumNight} alt="" className="tt-band-photo tt-photo-settle" />
      <div className="tt-band-shade" />
      {browse && (
        <RelicField
          offers={offers}
          slots={HERO_SLOTS}
          className="inset-x-6 top-20 h-[24%] sm:h-[32%] lg:top-24 lg:right-8 lg:bottom-56 lg:left-[60%] lg:h-auto"
        />
      )}
      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-end gap-6 px-4 pt-[30svh] pb-10 lg:pt-24">
        <h1 className="tt-display text-[4.6rem] uppercase sm:text-8xl lg:text-[9rem]">
          {m.headline.map((line, index) => (
            <span key={line} className="tt-line">
              <span
                style={
                  {
                    "--tt-line-delay": `${LINE_START_MS + index * LINE_STEP_MS}ms`,
                  } as React.CSSProperties
                }
              >
                {line}
                {index < m.headline.length - 1 && " "}
              </span>
            </span>
          ))}
        </h1>
        <p
          className="tt-arrive max-w-md text-lg text-pretty text-white/80 sm:text-xl"
          style={delay(380)}
        >
          {browse ? m.intro(names, tenant, browse.towns) : " "}
        </p>
        <a
          href="#sports"
          className="tt-volt-button tt-volt-arrive w-fit text-lg"
          style={delay(560)}
        >
          {m.findTime}
          <ArrowDown size={20} aria-hidden />
        </a>
        <FreeBoard browse={browse} />
      </div>
    </section>
  );
}
