import { Skeleton } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import { phoneShown } from "@turftap/contract";
import type { Membership, Venue } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";
import { Banknote, CalendarRange, MapPin, RefreshCw, ScanSearch, SearchX } from "lucide-react";
import type { ReactNode } from "react";

import { Avatar } from "../../components/Avatar";
import { CARD_LINK, CardCell, CardGrid } from "../../components/CardGrid";
import { useGlide } from "../../components/useGlide";
import { DaysRing } from "../../components/DaysRing";
import { EmptyState } from "../../components/EmptyState";
import { sweepIndex } from "../../components/look";
import { MEMBERSHIP_ICONS, MEMBERSHIP_TONES } from "../../components/membershipLook";
import { StateDot, StatePill } from "../../components/StatePill";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/memberships";

export const CARD_MIN = "20rem";
const SKELETON_CARDS = 6;

/** Cards still loading, shaped like a membership card: face, ring, plan and footer. */
export function MembershipCardsSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label}>
      <CardGrid min={CARD_MIN}>
        {Array.from({ length: SKELETON_CARDS }, (_, index) => (
          <li key={index} style={sweepIndex(index)} className="flex animate-tt-rise">
            <div className="grid w-full gap-4 tt-card p-4">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-full" />
                <div className="grid flex-1 gap-2">
                  <Skeleton className="h-3.5 w-2/5 rounded" />
                  <Skeleton className="h-3 w-1/4 rounded" />
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Skeleton className="size-16 rounded-full" />
                <div className="grid flex-1 gap-2">
                  <Skeleton className="h-3.5 w-1/3 rounded" />
                  <Skeleton className="h-3 w-1/2 rounded" />
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-[var(--tt-line)] pt-3">
                <Skeleton className="h-3.5 w-20 rounded" />
                <Skeleton className="h-9 w-24 rounded-full" />
              </div>
            </div>
          </li>
        ))}
      </CardGrid>
    </div>
  );
}

type Props = {
  memberships: Membership[];
  /** Every membership on show before the filters, so one a filter brings back doesn't land. */
  everything: Membership[];
  venues: Map<number, Pick<Venue, "name" | "timeZone">>;
  todayAt: (venueId: number) => string | undefined;
  isFiltered: boolean;
  empty?: ReactNode;
  onOpen: (membership: Membership) => void;
  /** Renew shows on the ones ending soon or ended, when the person can sell. */
  onRenew?: (membership: Membership) => void;
  canRenew: (membership: Membership) => boolean;
  /** Take cash shows on active ones with a Balance, when the person can take payments. */
  onTakeCash?: (membership: Membership) => void;
  canCheckReceipts: boolean;
};

/** MEM-02 to MEM-04: each membership as a card with its days left as a ring and its next step. */
export function MembershipCards({
  memberships,
  everything,
  venues,
  todayAt,
  isFiltered,
  empty,
  ...on
}: Props) {
  const shown = usePresence(memberships, (membership) => membership.id, everything);
  const glide = useGlide<HTMLDivElement>();
  if (shown.length === 0)
    return isFiltered ? (
      <EmptyState hue="membership" icon={SearchX}>
        {m.noMatches}
      </EmptyState>
    ) : (
      empty
    );
  const showVenue = venues.size > 1;
  return (
    <div ref={glide}>
      <CardGrid label={m.title} min={CARD_MIN}>
        {shown.map((present, index) => (
          <CardCell key={present.key} glide={present.key} present={present} index={index}>
            <MembershipCard
              membership={present.item}
              today={todayAt(present.item.venueId)}
              venueName={showVenue ? venues.get(present.item.venueId)?.name : undefined}
              index={index}
              {...on}
            />
          </CardCell>
        ))}
      </CardGrid>
    </div>
  );
}

type CardProps = Omit<
  Props,
  "memberships" | "everything" | "venues" | "todayAt" | "isFiltered" | "empty"
> & {
  membership: Membership;
  today: string | undefined;
  venueName: string | undefined;
  index: number;
};

const ACTION =
  "relative z-[2] inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-sm font-semibold outline-none select-none tt-t1 focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.96]";
const HUE_ACTION = `${ACTION} bg-[color-mix(in_oklab,var(--tt-hue)_12%,var(--tt-panel))] text-[color-mix(in_oklab,var(--tt-hue)_75%,black)] hover:bg-[var(--tt-hue)] hover:text-white`;

function MembershipCard({ membership, today, venueName, index, ...on }: CardProps) {
  const { status } = membership;
  const owes = status === "ACTIVE" && membership.balance.amount > 0;
  return (
    <article
      aria-label={membership.customerName}
      className="group/card relative flex w-full flex-col gap-4 tt-card p-4 active:scale-[0.985]"
    >
      <div className="flex items-center gap-3">
        <Avatar
          name={membership.customerName}
          size={40}
          className="transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover/card:scale-110"
        />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <h3 className="truncate font-semibold">
            <button
              type="button"
              onClick={() => on.onOpen(membership)}
              className={`max-w-full cursor-pointer truncate text-start ${CARD_LINK}`}
            >
              {membership.customerName}
            </button>
          </h3>
          <span className="text-sm whitespace-nowrap text-muted tabular-nums">
            {phoneShown(membership.customerPhone)}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-4">
        <DaysRing membership={membership} today={today} index={index} />
        <div className="grid min-w-0 flex-1 justify-items-start gap-1">
          <span className="max-w-full truncate font-medium">{membership.planName}</span>
          <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap text-muted tabular-nums">
            <CalendarRange aria-hidden size={14} className="shrink-0" />
            {m.range(membership.startsOn, membership.endsOn)}
          </span>
          {venueName && (
            <span className="inline-flex max-w-full min-w-0 items-center gap-1.5 text-xs text-muted">
              <MapPin aria-hidden size={12} className="shrink-0" />
              <span className="truncate">{venueName}</span>
            </span>
          )}
          {status !== "ACTIVE" && (
            <StatePill
              key={status}
              className="mt-0.5 animate-tt-pop"
              tone={MEMBERSHIP_TONES[status]}
              icon={MEMBERSHIP_ICONS[status]}
              label={m.states[status]}
            />
          )}
        </div>
      </div>
      <div className="mt-auto flex min-h-9 flex-wrap items-center justify-between gap-2 border-t border-[var(--tt-line)] pt-3 text-sm">
        <Money membership={membership} />
        {owes && on.onTakeCash ? (
          <button
            type="button"
            onClick={() => on.onTakeCash?.(membership)}
            className={`${HUE_ACTION} tt-tone-watch [--tt-hue:var(--tt-tone)]`}
          >
            <Banknote aria-hidden size={15} />
            {m.takeCash}
          </button>
        ) : on.onRenew && on.canRenew(membership) ? (
          <button
            type="button"
            onClick={() => on.onRenew?.(membership)}
            className={`${HUE_ACTION} tt-hue-membership group/renew`}
          >
            <RefreshCw
              aria-hidden
              size={15}
              className="transition-transform duration-(--tt-dur-3) group-hover/renew:rotate-180"
            />
            {m.renew}
          </button>
        ) : (
          status === "AWAITING_CHECK" &&
          on.canCheckReceipts && (
            <Link
              to="/receipt-checks"
              className={`${HUE_ACTION} tt-tone-busy [--tt-hue:var(--tt-tone)]`}
            >
              <ScanSearch aria-hidden size={15} />
              {m.checkReceipt}
            </Link>
          )
        )}
      </div>
    </article>
  );
}

/** What is owed says it all; otherwise the price, and Paid once the membership is live. */
function Money({ membership }: { membership: Membership }) {
  const isLive = membership.status === "ACTIVE" || membership.status === "ENDED";
  if (isLive && membership.balance.amount > 0)
    return <StateDot tone="watch" label={`${m.balance} ${formatMoney(membership.balance)}`} />;
  return (
    <span className="inline-flex items-center gap-x-3">
      <span className="font-semibold whitespace-nowrap tabular-nums tt-hue-money text-[color-mix(in_oklab,var(--tt-hue)_80%,black)]">
        {formatMoney(membership.price)}
      </span>
      {isLive && membership.paid.amount > 0 && <StateDot tone="good" label={m.paid} />}
    </span>
  );
}
