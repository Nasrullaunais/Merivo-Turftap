import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { Membership, Venue } from "@turftap/contract/client";
import { getMembershipQueryKey } from "@turftap/contract/client/react-query";
import { ArrowRight } from "lucide-react";
import { useEffect } from "react";

import { GlassPill } from "../../components/GlassPill";
import { Journey } from "../../components/Journey";
import { MEMBERSHIP_ICONS, MEMBERSHIP_TONES } from "../../components/membershipLook";
import { MembershipTicket } from "../../components/MembershipTicket";
import type { Offer } from "../../components/sportLook";
import m from "../../i18n/en/memberships";
import slots from "../../i18n/en/slots";
import { useNow } from "../../lib/time/useNow";
import { Outcome } from "./Outcome";
import { WaitingForPayment } from "./WaitingForPayment";

const TICK_MS = 1000;
const OFFERS: Offer[] = ["GYM"];

type Props = { membership: Membership; venue: Venue };

/** MEM-02, PAY-01, PAY-02: how to pay for a membership, or where it stands. */
export function MembershipView({ membership, venue }: Props) {
  const now = useNow(TICK_MS);
  const queryClient = useQueryClient();
  const leftMs = membership.expiresAt ? Date.parse(membership.expiresAt) - now : Infinity;
  const timedOut = membership.status === "AWAITING_PAYMENT" && leftMs <= 0;
  const view = timedOut ? "EXPIRED" : membership.status;

  useEffect(() => {
    if (timedOut)
      void queryClient.invalidateQueries({
        queryKey: getMembershipQueryKey({ path: { id: membership.id } }),
      });
  }, [timedOut, membership.id, queryClient]);

  const ticket = (
    <MembershipTicket
      planName={membership.planName}
      venueName={venue.name}
      startsOn={membership.startsOn}
      endsOn={membership.endsOn}
      holder={membership.customerName}
      stamp={
        <GlassPill key={view} tone={MEMBERSHIP_TONES[view]} live={view === "AWAITING_PAYMENT"}>
          {m.status[view]}
        </GlassPill>
      }
    />
  );

  if (view === "AWAITING_PAYMENT") {
    return (
      <WaitingForPayment
        key={view}
        offers={OFFERS}
        payable={membership}
        paysFor={{ membershipId: membership.id }}
        leftMs={leftMs}
        venue={venue}
        ticket={ticket}
      />
    );
  }

  const again = (
    <Link
      to="/plans/$planId"
      params={{ planId: membership.planId }}
      className="tt-volt-button tt-volt-arrive text-lg"
      style={{ "--tt-arrive-delay": "520ms" } as React.CSSProperties}
    >
      {m.done.again}
      <ArrowRight size={20} aria-hidden />
    </Link>
  );
  const outcome = {
    AWAITING_CHECK: { ...m.done.checking },
    ACTIVE: {
      title: m.done.active.title,
      body: m.done.active.body(
        slots.shortDate(membership.startsOn),
        slots.shortDate(membership.endsOn),
      ),
    },
    EXPIRED: { ...m.done.expired, action: again },
    CANCELLED: {
      title: m.done.cancelled.title,
      body: membership.cancelReason ? m.done.cancelled.reason(membership.cancelReason) : undefined,
    },
    ENDED: {
      title: m.done.ended.title,
      body: m.done.ended.body(slots.shortDate(membership.endsOn)),
      action: again,
    },
  }[view];

  // A membership sold at the desk never went through the online steps.
  const online = membership.amountDue.amount > 0;
  const journeyAt = !online
    ? undefined
    : view === "AWAITING_CHECK"
      ? 3
      : view === "ACTIVE"
        ? 4
        : undefined;
  return (
    <Outcome
      key={view}
      offers={OFFERS}
      tone={MEMBERSHIP_TONES[view]}
      icon={MEMBERSHIP_ICONS[view]}
      {...outcome}
      journey={
        journeyAt !== undefined && (
          <Journey online at={journeyAt} checking={view === "AWAITING_CHECK"} what="membership" />
        )
      }
      ticket={ticket}
    />
  );
}
