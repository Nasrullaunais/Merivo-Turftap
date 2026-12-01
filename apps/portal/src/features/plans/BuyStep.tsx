import { Skeleton, Spinner } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import { membershipLastDay } from "@turftap/contract";
import type { Membership, MembershipPlan, Venue } from "@turftap/contract/client";
import { addDays, formatMoney, onVenueClock } from "@turftap/ui";
import { ArrowRight, CalendarSync, Hourglass, Landmark, ScanSearch, Store } from "lucide-react";
import type { ReactNode } from "react";

import { DateStrip } from "../../components/DateStrip";
import { Journey } from "../../components/Journey";
import { MembershipTicket } from "../../components/MembershipTicket";
import { PageBand } from "../../components/PageBand";
import common from "../../i18n/en/common";
import m from "../../i18n/en/memberships";
import slots from "../../i18n/en/slots";
import { useNow } from "../../lib/time/useNow";
import { useBuyMembership } from "./useBuyMembership";
import { useMyMembershipsOf } from "./usePlans";

/** How far ahead a new membership can start: the same 30 days a booking can be made. */
const START_WITHIN_DAYS = 30;
/** Today moves on at midnight while the page stays open. */
const CLOCK_TICK_MS = 60_000;
const BUTTON_ARRIVES_MS = 700;

type Props = {
  plan: MembershipPlan;
  venue: Venue;
  customerName?: string;
  /** The day picked, from the address; today when missing or out of range. */
  asked?: string;
  /** The way back, above the title. */
  back: ReactNode;
  onPickDay: (date: string) => void;
  onBought: (membershipId: number) => void;
};

type Waiting = Membership & { status: "AWAITING_PAYMENT" | "AWAITING_CHECK" };

const isWaiting = (membership: Membership): membership is Waiting =>
  membership.status === "AWAITING_PAYMENT" || membership.status === "AWAITING_CHECK";

/** MEM-02, MEM-04: the start day, the end it gives, the price, then one press to buy. */
export function BuyStep({ plan, venue, customerName, asked, back, onPickDay, onBought }: Props) {
  const mine = useMyMembershipsOf(plan.id);
  const buy = useBuyMembership();
  const today = onVenueClock(new Date(useNow(CLOCK_TICK_MS)), venue.timeZone).date;
  const days = Array.from({ length: START_WITHIN_DAYS + 1 }, (_, index) => addDays(today, index));

  const waiting = mine.data?.find(isWaiting);
  // MEM-04: with an active one of this plan, the new one starts the day after the last one ends.
  const lastActiveDay = mine.data
    ?.filter((membership) => membership.status === "ACTIVE" && membership.endsOn >= today)
    .map((membership) => membership.endsOn)
    .sort()
    .at(-1);
  const renewing = lastActiveDay !== undefined;
  const startsOn = lastActiveDay
    ? addDays(lastActiveDay, 1)
    : asked && days.includes(asked)
      ? asked
      : today;
  const endsOn = membershipLastDay(startsOn, plan.lengthCount, plan.lengthUnit);
  const limit = common.lengthOf(venue.paymentTimeLimitMinutes);

  const submit = () =>
    buy.mutate(
      { body: { planId: plan.id, startsOn } },
      { onSuccess: (reply) => onBought(reply.data.id) },
    );

  return (
    <>
      {mine.data ? (
        <PageBand
          offers={["GYM"]}
          alternate
          top={back}
          title={renewing ? m.buy.renewTitle : m.buy.title}
        />
      ) : (
        <div aria-hidden className="tt-band tt-grain h-64 sm:h-80" />
      )}
      <div className="tt-sheet">
        <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pt-8 pb-24 sm:pt-10 lg:grid-cols-[minmax(0,1fr)_400px] lg:items-start lg:gap-10">
          <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-7">
            {!mine.data ? (
              <Skeleton className="h-32 rounded-[2rem]" />
            ) : renewing ? (
              <section className="flex animate-tt-rise items-center gap-4 rounded-[2rem] bg-[var(--tt-panel)] p-5 shadow-[var(--tt-shadow-card)] ring-1 ring-[var(--tt-line)] [animation-delay:100ms]">
                <span className="grid size-14 shrink-0 -rotate-6 animate-tt-pop place-items-center rounded-2xl bg-cobalt text-volt">
                  <CalendarSync size={26} aria-hidden />
                </span>
                <div className="grid gap-1">
                  <h2 className="tt-display text-3xl text-cobalt">
                    {m.buy.renewStarts(slots.shortDate(startsOn))}
                  </h2>
                  <p className="text-sm text-pretty text-muted">{m.buy.renewWhy}</p>
                </div>
              </section>
            ) : (
              <section
                aria-labelledby="start-title"
                className="grid min-w-0 animate-tt-rise grid-cols-[minmax(0,1fr)] gap-4 [animation-delay:100ms]"
              >
                <h2 id="start-title" className="tt-display text-[2.1rem] text-cobalt sm:text-4xl">
                  {m.buy.when}
                </h2>
                <DateStrip dates={days} value={startsOn} onChange={onPickDay} />
              </section>
            )}

            <div className="animate-tt-card-in [animation-delay:180ms]">
              <MembershipTicket
                planName={plan.name}
                venueName={venue.name}
                startsOn={startsOn}
                endsOn={endsOn}
                holder={customerName}
              />
            </div>
          </div>

          <section className="tt-action-card tt-grain grid animate-tt-card-in gap-7 p-6 [animation-delay:260ms] sm:p-7 lg:sticky lg:top-24">
            <div className="grid gap-1.5">
              <span className="text-[11px] font-bold tracking-[0.14em] text-white/70 uppercase">
                {m.buy.price}
              </span>
              <span className="tt-display text-5xl sm:text-6xl">{formatMoney(plan.price)}</span>
              <span className="mt-1 flex items-center gap-2 text-sm font-medium text-white/80">
                <Landmark size={16} aria-hidden className="text-volt" />
                {m.buy.paidHow}
              </span>
            </div>

            {!venue.payAtVenue && (
              <div className="border-t border-white/15 pt-6">
                <Journey online at={0} timeLimit={limit} what="membership" onBand />
                <p className="sr-only">{m.buy.timeLimit(limit)}</p>
              </div>
            )}

            {venue.payAtVenue ? (
              <Notice
                tone="tt-tone-off"
                icon={<Store size={22} aria-hidden />}
                title={m.buy.atDesk.title}
                body={m.buy.atDesk.body(venue.name)}
              />
            ) : waiting ? (
              <Notice
                tone={waiting.status === "AWAITING_CHECK" ? "tt-tone-busy" : "tt-tone-watch"}
                icon={
                  waiting.status === "AWAITING_CHECK" ? (
                    <ScanSearch size={22} aria-hidden />
                  ) : (
                    <Hourglass size={22} aria-hidden />
                  )
                }
                {...m.buy.waiting[waiting.status]}
              >
                <Link
                  to="/memberships/$membershipId"
                  params={{ membershipId: waiting.id }}
                  className="tt-volt-button tt-volt-arrive w-full"
                >
                  {m.buy.waiting.open}
                  <ArrowRight size={18} aria-hidden />
                </Link>
              </Notice>
            ) : (
              <button
                type="button"
                onClick={() => !buy.isPending && submit()}
                disabled={!mine.data}
                aria-busy={buy.isPending}
                className="tt-volt-button tt-volt-arrive w-full text-lg"
                style={{ "--tt-arrive-delay": `${BUTTON_ARRIVES_MS}ms` } as React.CSSProperties}
              >
                {renewing ? m.buy.renewSubmit : m.buy.submit}
                {buy.isPending ? (
                  <Spinner color="current" size="sm" />
                ) : (
                  <ArrowRight size={20} aria-hidden />
                )}
              </button>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

type NoticeProps = {
  tone: string;
  icon: ReactNode;
  title: string;
  body: string;
  children?: ReactNode;
};

/** Why Buy isn't offered, and the way forward when there is one. */
function Notice({ tone, icon, title, body, children }: NoticeProps) {
  return (
    <div
      role="status"
      className={`${tone} grid animate-tt-rise justify-items-start gap-4 rounded-2xl bg-white/8 p-5 ring-1 ring-white/15`}
    >
      <span className="grid size-12 -rotate-6 place-items-center rounded-2xl bg-[var(--tt-tone)] text-white">
        {icon}
      </span>
      <div className="grid gap-1">
        <h2 className="tt-display text-3xl">{title}</h2>
        <p className="text-sm text-pretty text-white/80">{body}</p>
      </div>
      {children}
    </div>
  );
}
