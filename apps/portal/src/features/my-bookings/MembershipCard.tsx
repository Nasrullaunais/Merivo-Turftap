import { Link } from "@tanstack/react-router";
import type { Membership, Venue } from "@turftap/contract/client";
import { addDays, daysFrom, onVenueClock } from "@turftap/ui";
import { ArrowRight, BadgeCheck, CalendarSync, MapPin, ScanSearch, Store } from "lucide-react";
import { useRef, useState } from "react";

import { MEMBERSHIP_ICONS, MEMBERSHIP_TONES } from "../../components/membershipLook";
import { TONE_CLASS } from "../../components/look";
import { OFFER_PHOTOS } from "../../components/photos";
import { PhotoFill } from "../../components/PhotoFill";
import { Relic } from "../../components/Relic";
import memberships from "../../i18n/en/memberships";
import m from "../../i18n/en/myBookings";
import slots from "../../i18n/en/slots";
import { CancelPanel } from "./CancelPanel";
import { PayTimer } from "./PayTimer";
import { useCancelMembership } from "./useCancelMembership";

/** MEM-06 reminds the customer this many days before the end; the bar turns amber from then on. */
const ENDING_SOON_DAYS = 3;

type Props = {
  membership: Membership;
  venue: Venue | undefined;
  /** The first day of the next membership of the same plan, once it has been renewed. */
  renewedFrom?: string;
  /** Its action (Send receipt or Renew) is the thing to do now, so it is volt. */
  focus: boolean;
  /** The first pass carries a kettlebell on its corner; more would crowd the list. */
  relic: boolean;
  now: number;
  style?: React.CSSProperties;
};

/** POR-04, MEM-02, MEM-04: a membership as a pass: its days, its state and what to do now. */
export function MembershipCard(props: Props) {
  const { membership, venue, renewedFrom, focus, relic, now, style } = props;
  const [confirming, setConfirming] = useState(false);
  const cancel = useCancelMembership(membership.id);
  const cancelButton = useRef<HTMLButtonElement>(null);
  const Stamp = MEMBERSHIP_ICONS[membership.status];
  const today = onVenueClock(new Date(now), venue?.timeZone ?? "UTC").date;
  const finished = MEMBERSHIP_TONES[membership.status] === "off";
  const canCancel = membership.status === "AWAITING_PAYMENT";
  const canRenew = membership.status === "ACTIVE" && !renewedFrom && venue?.payAtVenue === false;
  const hasFooter = !finished;
  const volt =
    "tt-volt-button tt-volt-arrive tt-mine-volt-lands min-h-11 px-5 text-[0.9375rem] max-sm:flex-1";

  const close = () => {
    setConfirming(false);
    cancelButton.current?.focus();
  };

  return (
    <article
      style={{ viewTransitionName: `tt-membership-${membership.id}`, ...style }}
      aria-label={membership.planName}
      data-finished={finished}
      className={`${finished ? "tt-mine-ticket" : "tt-mine-cobalt group"} animate-tt-card-in`}
    >
      {!finished && (
        <>
          <div className="tt-mine-photo">
            <PhotoFill stock={OFFER_PHOTOS.GYM[0]} alt="" />
          </div>
          {relic && (
            <Relic kind="kettlebell" className="tt-mine-relic -top-8 right-5 w-16 sm:w-20" />
          )}
        </>
      )}
      <Link
        to="/memberships/$membershipId"
        params={{ membershipId: membership.id }}
        className={`tt-mine-face grid gap-4 rounded-[inherit] p-5 outline-none focus-visible:ring-3 focus-visible:ring-inset sm:p-6 ${finished ? "focus-visible:ring-accent" : "focus-visible:ring-volt"}`}
      >
        <div className="flex items-start gap-3.5 pr-16 sm:pr-20">
          <span
            className={`grid size-12 shrink-0 place-items-center rounded-2xl ${finished ? "bg-[color-mix(in_oklab,var(--tt-cobalt)_7%,white)] text-cobalt" : "bg-white/12 text-volt ring-1 ring-white/20"}`}
          >
            <BadgeCheck size={24} aria-hidden />
          </span>
          <div className="grid min-w-0 gap-1">
            <h3
              className={`tt-display truncate ${finished ? "text-[1.75rem] text-cobalt" : "text-[2.1rem]"}`}
            >
              {membership.planName}
            </h3>
            {venue && (
              <p
                className={`flex items-center gap-1.5 truncate text-sm ${finished ? "text-muted" : "text-white/75"}`}
              >
                <MapPin size={14} aria-hidden className="shrink-0" />
                {venue.name}
              </p>
            )}
          </div>
        </div>
        {membership.status === "ACTIVE" && <DaysBar membership={membership} today={today} />}
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              key={membership.status}
              className={`${TONE_CLASS[MEMBERSHIP_TONES[membership.status]]} ${finished ? "tt-pill" : "tt-mine-pill"} animate-tt-pop`}
            >
              <Stamp size={13} aria-hidden />
              {memberships.status[membership.status]}
            </span>
            <span className={`text-sm font-semibold ${finished ? "text-muted" : "text-white/90"}`}>
              {m.membership.dates(
                slots.shortDate(membership.startsOn),
                slots.shortDate(membership.endsOn),
              )}
            </span>
          </div>
          <span className="tt-mine-go" data-on={finished ? undefined : "cobalt"}>
            <ArrowRight size={19} aria-hidden />
          </span>
        </div>
      </Link>

      {hasFooter && <div aria-hidden className="tt-mine-tear [--tt-tear:rgb(255_255_255/0.28)]" />}
      {hasFooter && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 sm:px-6">
          <div className="grid min-w-0 flex-1 basis-52 gap-1">
            {canCancel && membership.expiresAt && (
              <PayTimer expiresAt={membership.expiresAt} onCobalt />
            )}
            {membership.status === "AWAITING_CHECK" && (
              <span className="tt-tone-busy tt-mine-tone-on flex items-center gap-2 text-sm font-semibold">
                <ScanSearch size={16} aria-hidden className="shrink-0" />
                {m.checking}
              </span>
            )}
            {membership.status === "ACTIVE" && (
              <RenewLine
                renewedFrom={renewedFrom}
                nextStart={addDays(membership.endsOn, 1)}
                atDesk={venue?.payAtVenue === true}
              />
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2 max-sm:w-full max-sm:justify-end">
            {canCancel && (
              <button
                ref={cancelButton}
                type="button"
                aria-expanded={confirming}
                onClick={() => setConfirming(true)}
                className="tt-mine-glass"
              >
                {m.cancel}
              </button>
            )}
            {canCancel && (
              <Link
                to="/memberships/$membershipId"
                params={{ membershipId: membership.id }}
                className={focus ? volt : "tt-mine-glass"}
              >
                {m.sendReceipt}
                <ArrowRight size={17} aria-hidden />
              </Link>
            )}
            {canRenew && (
              <Link
                to="/plans/$planId"
                params={{ planId: membership.planId }}
                className={focus ? volt : "tt-mine-glass"}
              >
                <CalendarSync size={17} aria-hidden />
                {m.membership.renew}
              </Link>
            )}
          </div>
        </div>
      )}
      {canCancel && (
        <CancelPanel
          title={m.membership.confirmCancel.title}
          body={m.membership.confirmCancel.body}
          paid={membership.paid}
          open={confirming}
          cancelling={cancel.isPending}
          onKeep={close}
          onCancel={() => cancel.mutateAsync()}
        />
      )}
    </article>
  );
}

/** MEM-04: when a renewal would start, that it already has been renewed, or where to renew it. */
function RenewLine({
  renewedFrom,
  nextStart,
  atDesk,
}: {
  renewedFrom?: string;
  nextStart: string;
  atDesk: boolean;
}) {
  if (renewedFrom) {
    return (
      <span className="tt-tone-good tt-mine-tone-on flex items-center gap-2 text-sm font-semibold">
        <CalendarSync size={16} aria-hidden className="shrink-0" />
        {m.membership.renewed(slots.shortDate(renewedFrom))}
      </span>
    );
  }
  if (atDesk) {
    return (
      <span className="flex items-center gap-2 text-sm text-white/75">
        <Store size={16} aria-hidden className="shrink-0" />
        {m.membership.renewAtDesk}
      </span>
    );
  }
  return (
    <span className="text-sm text-pretty text-white/80">
      {m.membership.renewFrom(slots.shortDate(nextStart))}
    </span>
  );
}

/** The days used so far as a volt bar, with how many are left in scoreboard numerals. */
function DaysBar({ membership, today }: { membership: Membership; today: string }) {
  const { startsOn, endsOn } = membership;
  if (today < startsOn) {
    return (
      <p className="tt-display text-3xl text-volt">
        {m.membership.startsIn(daysFrom(today, startsOn))}
      </p>
    );
  }
  const total = daysFrom(startsOn, endsOn) + 1;
  const left = daysFrom(today, endsOn);
  const used = total - left;
  const endingSoon = left <= ENDING_SOON_DAYS;
  return (
    <div
      className="grid flex-1 gap-2.5"
      style={
        endingSoon ? ({ "--tt-meter": "var(--tt-tone-watch)" } as React.CSSProperties) : undefined
      }
    >
      <span
        className={`tt-display text-[2.6rem] ${endingSoon ? "text-[var(--tt-tone-watch)]" : ""}`}
      >
        {left === 0 ? m.membership.lastDay : m.membership.daysLeft(left)}
      </span>
      <span
        role="meter"
        aria-label={m.membership.used}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={used}
        className="tt-mine-meter"
      >
        <span style={{ width: `${(used / total) * 100}%` }} />
      </span>
    </div>
  );
}
