import { Link } from "@tanstack/react-router";
import type { Resource, Venue } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";
import { ArrowRight } from "lucide-react";

import { OfferLink } from "../../components/OfferLink";
import { OFFER_PHOTOS } from "../../components/photos";
import { Relic } from "../../components/Relic";
import m from "../../i18n/en/home";
import { useLowestPlan } from "./useLowestPlan";

type Props = { gyms: Venue[]; all: Resource[] };

/** Memberships get their own moment: a gym is bought differently from a court. */
export function GymBand({ gyms, all }: Props) {
  const price = useLowestPlan(true).data;
  const [only] = gyms;
  return (
    <section aria-labelledby="tt-gym" className="mx-auto max-w-6xl px-4 py-16 sm:py-24">
      <div className="tt-band tt-grain tt-reveal grid min-h-[26rem] content-end rounded-[2rem] p-6 sm:p-10">
        <img src={OFFER_PHOTOS.GYM[1]} alt="" loading="lazy" className="tt-band-photo" />
        <div className="tt-band-shade" />
        <Relic
          kind="kettlebell"
          className="tt-relic-float absolute top-8 right-8 w-24 drop-shadow-[0_18px_22px_rgb(3_10_40/0.5)] sm:w-32"
        />
        <div className="relative z-10 grid max-w-lg gap-4">
          <h2 id="tt-gym" className="tt-display text-5xl sm:text-7xl">
            {m.gym.title}
          </h2>
          <p className="text-lg text-white/80">{m.gym.body}</p>
          {price && (
            <p className="tt-display text-3xl text-volt">{m.gym.from(formatMoney(price))}</p>
          )}
          {gyms.length === 1 && only ? (
            <OfferLink
              venueId={only.id}
              offer="GYM"
              resourceIds={[]}
              gymOnly={all.every((one) => one.venueId !== only.id)}
              className="tt-volt-button mt-2 w-fit"
            >
              {m.gym.open}
              <ArrowRight size={20} aria-hidden />
            </OfferLink>
          ) : (
            <Link
              to="/"
              search={{ offer: "gym" }}
              hash="venues"
              resetScroll={false}
              className="tt-volt-button mt-2 w-fit"
            >
              {m.gym.open}
              <ArrowRight size={20} aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
