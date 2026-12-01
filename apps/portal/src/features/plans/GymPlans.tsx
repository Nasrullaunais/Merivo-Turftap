import { Link } from "@tanstack/react-router";
import { membershipLastDay } from "@turftap/contract";
import type { MembershipPlan, Venue } from "@turftap/contract/client";
import { daysFrom, formatMoney, onVenueClock } from "@turftap/ui";
import { ArrowUpRight, Sparkles, Store } from "lucide-react";

import { cardArrival, gridFor, headingArrival } from "../../components/browseLook";
import { Relic } from "../../components/Relic";
import m from "../../i18n/en/memberships";
import sports from "../../i18n/en/sports";
import { useNow } from "../../lib/time/useNow";
import { usePlans } from "./usePlans";

const SKELETON_PASSES = 3;
const CENTS_PER_RUPEE = 100;
const RECHECK_MS = 60_000;

/** MEM-02: a gym's Membership Plans as passes, with price, length and cost a day. A tap buys one. */
export function GymPlans({ venue }: { venue: Venue }) {
  const plans = usePlans(venue.id, venue.hasGym);
  const now = useNow(RECHECK_MS);

  if (!venue.hasGym || plans.data?.length === 0) return null;
  const today = onVenueClock(new Date(now), venue.timeZone).date;
  const daily = (plan: MembershipPlan) =>
    plan.price.amount /
    (daysFrom(today, membershipLastDay(today, plan.lengthCount, plan.lengthUnit)) + 1);
  const cheapest =
    plans.data && plans.data.length > 1
      ? plans.data.toSorted((a, b) => daily(a) - daily(b))[0]
      : undefined;

  return (
    <section aria-labelledby="plans-title" className="grid gap-6">
      <h2 id="plans-title" className="tt-browse-heading tt-arrive" style={headingArrival()}>
        {m.plans.title}
      </h2>
      {plans.data ? (
        <ul className={gridFor(plans.data.length)}>
          {plans.data.map((plan, index) => (
            <li key={plan.id} className="tt-arrive" style={cardArrival(index)}>
              <Pass
                plan={plan}
                venue={venue}
                perDay={{
                  amount: Math.round(daily(plan) / CENTS_PER_RUPEE) * CENTS_PER_RUPEE,
                  currency: plan.price.currency,
                }}
                best={plan === cheapest}
              />
            </li>
          ))}
        </ul>
      ) : (
        <ul role="status" aria-label={m.plans.loading} className={gridFor(SKELETON_PASSES)}>
          {Array.from({ length: SKELETON_PASSES }, (_, index) => (
            <li key={index} className="animate-tt-fade">
              <div className="tt-pass tt-waiting h-[16.25rem] content-between p-5">
                <span className="h-8 w-1/2 rounded-lg bg-white/14" />
                <span className="h-9 w-2/3 rounded-lg bg-white/10" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

type PassProps = {
  plan: MembershipPlan;
  venue: Venue;
  perDay: MembershipPlan["price"];
  best: boolean;
};

/** A membership drawn as a gym pass: name and length above the tear, price below it. */
function Pass({ plan, venue, perDay, best }: PassProps) {
  const face = (
    <>
      {best && <Relic kind="kettlebell" className="tt-card-relic z-10" />}
      <div data-best={best} className="tt-pass tt-grain">
        <div className="relative z-[1] grid content-between p-5">
          <h3 className="tt-display line-clamp-2 text-3xl text-balance">{plan.name}</h3>
          <div className="flex items-end justify-between gap-3">
            <p className="flex items-baseline gap-2">
              <span className="tt-pass-length">{plan.lengthCount}</span>{" "}
              <span className="tt-display text-2xl text-white/85">
                {sports.lengthWord(plan.lengthCount, plan.lengthUnit)}
              </span>
            </p>
            {best && (
              <span className="mb-1 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full bg-volt px-2.5 text-xs font-bold text-cobalt">
                <Sparkles size={13} aria-hidden />
                {m.plans.bestValue}
              </span>
            )}
          </div>
        </div>
        <span aria-hidden className="tt-pass-tear" />
        <div className="relative z-[1] flex items-end justify-between gap-3 p-5 pt-6">
          <div className="grid gap-1.5">
            <p className="tt-display text-4xl">{formatMoney(plan.price)}</p>
            <p className="text-sm text-white/70 tabular-nums">
              {m.plans.perDay(formatMoney(perDay))}
            </p>
          </div>
          {venue.payAtVenue ? (
            <span className="tt-glass-chip">
              <Store size={14} aria-hidden />
              {m.plans.atDesk}
            </span>
          ) : (
            <span aria-hidden className="tt-card-arrow">
              <ArrowUpRight size={22} />
            </span>
          )}
        </div>
      </div>
    </>
  );
  if (venue.payAtVenue) {
    return (
      <div data-best={best} className="tt-pass-lift">
        {face}
      </div>
    );
  }
  return (
    <Link
      to="/plans/$planId"
      params={{ planId: plan.id }}
      data-best={best}
      className="tt-pass-lift group"
    >
      {face}
    </Link>
  );
}
