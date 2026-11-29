import { Link, type LinkProps } from "@tanstack/react-router";
import type { Booking, Membership, Payment, Resource } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";
import { BadgeCheck, CalendarDays, Check, type LucideIcon, ReceiptText } from "lucide-react";
import { type ReactNode, useId } from "react";

import { HUE_CLASS, type Hue, TONE_CLASS } from "../../components/look";
import { Row, ROW_LINK, Rows } from "../../components/Rows";
import { SkeletonLine, SkeletonRows } from "../../components/SkeletonRows";
import { SmoothHeight } from "../../components/SmoothHeight";
import { TopicTile } from "../../components/TopicTile";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/today";
import { useReceiptFor } from "./useToday";

/** TOD-01: at most this many of each group; the rest are on the group's own page. */
const ROWS_SHOWN = 3;

type Props = {
  now: Date;
  /** A group is `null` when the person's role can't see it, `undefined` while it loads. */
  receipts: Payment[] | null | undefined;
  balances: Booking[] | null | undefined;
  memberships: Membership[] | null | undefined;
  resources: Map<number, Resource>;
  timeZoneOf: (venueId: number) => string;
  onBalance: (booking: Booking) => void;
  onMembership: (membership: Membership) => void;
};

type GroupKey = "receipts" | "balances" | "memberships";
type Group = { key: GroupKey; count: number; rows: ReactNode };

/** TOD-01: what is waiting for someone, grouped by kind, or one green "All clear". */
export function NeedsYou(props: Props) {
  const headingId = useId();
  const { receipts, balances, memberships } = props;
  const isLoading = [receipts, balances, memberships].some((group) => group === undefined);
  const groups: Group[] = [];
  if (receipts?.length)
    groups.push({ key: "receipts", count: receipts.length, rows: <ReceiptRows {...props} /> });
  if (balances?.length)
    groups.push({ key: "balances", count: balances.length, rows: <BalanceRows {...props} /> });
  if (memberships?.length)
    groups.push({
      key: "memberships",
      count: memberships.length,
      rows: <MembershipRows {...props} />,
    });

  return (
    <section aria-labelledby={headingId} className="grid gap-3">
      <h2 id={headingId} className="text-lg font-semibold tracking-tight">
        {m.needsYou}
      </h2>
      {isLoading ? <SkeletonRows label={m.loadingNeedsYou} rows={2} /> : <Groups groups={groups} />}
    </section>
  );
}

const GROUP_LOOK: Record<
  GroupKey,
  { hue: Hue; icon: LucideIcon; title: string; more: LinkProps["to"] }
> = {
  receipts: { hue: "money", icon: ReceiptText, title: m.receiptsToCheck, more: "/receipt-checks" },
  balances: { hue: "booking", icon: CalendarDays, title: m.balancesToCollect, more: "/calendar" },
  memberships: {
    hue: "membership",
    icon: BadgeCheck,
    title: m.membershipsOwed,
    more: "/memberships",
  },
};

function Groups({ groups }: { groups: Group[] }) {
  const shown = usePresence(groups, (group) => group.key);
  return (
    <SmoothHeight>
      <div
        className="grid items-start gap-3"
        style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 20rem), 1fr))" }}
      >
        {shown.map(({ item: group, isLeaving }) => {
          const look = GROUP_LOOK[group.key];
          return (
            <section
              key={group.key}
              aria-label={look.title}
              inert={isLeaving}
              className={`overflow-hidden tt-panel ${isLeaving ? "tt-leaving" : "animate-tt-rise"}`}
            >
              <header className="flex min-h-12 items-center gap-2.5 border-b border-[var(--tt-line)] px-4 py-2">
                <TopicTile hue={look.hue} icon={look.icon} size={28} />
                <h3 className="min-w-0 flex-1 leading-snug font-semibold">{look.title}</h3>
                <span
                  key={group.count}
                  className={`grid h-6 min-w-6 animate-tt-pop place-items-center rounded-full bg-[var(--tt-hue)] px-1.5 text-xs font-semibold text-white tabular-nums ${HUE_CLASS[look.hue]}`}
                >
                  {group.count}
                </span>
              </header>
              {group.rows}
              {group.count > ROWS_SHOWN && (
                <Link
                  to={look.more}
                  className="flex min-h-11 items-center border-t border-[var(--tt-line)] px-4 text-sm font-medium text-accent outline-none tt-t1 hover:bg-[var(--tt-hover)] focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset"
                >
                  {m.more(group.count - ROWS_SHOWN)}
                </Link>
              )}
            </section>
          );
        })}
      </div>
      {groups.length === 0 && <AllClear />}
    </SmoothHeight>
  );
}

function AllClear() {
  return (
    <p
      className={`flex animate-tt-rise items-center gap-3 tt-panel px-4 py-3 font-medium ${TONE_CLASS.good}`}
    >
      <span className="grid size-7 animate-tt-pop place-items-center rounded-full bg-[var(--tt-tone)] text-white">
        <Check aria-hidden size={16} strokeWidth={3} />
      </span>
      <span className="tt-tone-text">{m.allClear}</span>
    </p>
  );
}

const ROW_BUTTON = `${ROW_LINK} block w-full cursor-pointer truncate text-start`;
const owed = (amount: Booking["balance"]) => (
  <span className={`font-semibold tabular-nums tt-tone-text ${TONE_CLASS.watch}`}>
    {formatMoney(amount)}
  </span>
);

function ReceiptRows({ receipts, ...props }: Props) {
  const shown = usePresence((receipts ?? []).slice(0, ROWS_SHOWN), (payment) => payment.id);
  return (
    <Rows label={m.receiptsToCheck}>
      {shown.map(({ item: payment, isNew, isLeaving }, index) => (
        <ReceiptRow
          key={payment.id}
          payment={payment}
          index={index}
          landed={isNew}
          leaving={isLeaving}
          {...props}
        />
      ))}
    </Rows>
  );
}

type ReceiptRowProps = Omit<Props, "receipts"> & {
  payment: Payment;
  index: number;
  landed: boolean;
  leaving: boolean;
};

function ReceiptRow({
  payment,
  index,
  landed,
  leaving,
  now,
  resources,
  timeZoneOf,
}: ReceiptRowProps) {
  const { booking, membership } = useReceiptFor(payment);
  const customer = booking?.customerName ?? membership?.customerName;
  const resource = booking && resources.get(booking.resourceId);
  return (
    <Row
      index={index}
      landed={landed}
      leaving={leaving}
      title={
        <Link
          to="/receipt-checks"
          search={{ receipt: payment.id }}
          data-row-link
          className={`${ROW_LINK} block truncate`}
        >
          {customer ?? <SkeletonLine label={m.loadingNeedsYou} className="h-3.5 w-32" />}
        </Link>
      }
      detail={
        <>
          {resource && booking && (
            <span className="tabular-nums">
              {resource.name} · {m.clock(booking.startsAt, timeZoneOf(booking.venueId))}
            </span>
          )}
          {membership && <span>{membership.planName}</span>}
          <span>{m.waited(payment.createdAt, now)}</span>
        </>
      }
      end={<span className="font-semibold tabular-nums">{formatMoney(payment.amount)}</span>}
    />
  );
}

function BalanceRows({ balances, resources, timeZoneOf, onBalance }: Props) {
  const shown = usePresence((balances ?? []).slice(0, ROWS_SHOWN), (booking) => booking.id);
  return (
    <Rows label={m.balancesToCollect}>
      {shown.map(({ item: booking, isNew, isLeaving }, index) => {
        const timeZone = timeZoneOf(booking.venueId);
        return (
          <Row
            key={booking.id}
            index={index}
            landed={isNew}
            leaving={isLeaving}
            title={
              <button
                type="button"
                data-row-link
                className={ROW_BUTTON}
                onClick={() => onBalance(booking)}
              >
                {booking.customerName}
              </button>
            }
            detail={
              <span className="tabular-nums">
                {resources.get(booking.resourceId)?.name} · {m.clock(booking.startsAt, timeZone)}–
                {m.clock(booking.endsAt, timeZone)}
              </span>
            }
            end={owed(booking.balance)}
          />
        );
      })}
    </Rows>
  );
}

function MembershipRows({ memberships, onMembership }: Props) {
  const shown = usePresence((memberships ?? []).slice(0, ROWS_SHOWN), (one) => one.id);
  return (
    <Rows label={m.membershipsOwed}>
      {shown.map(({ item: membership, isNew, isLeaving }, index) => (
        <Row
          key={membership.id}
          index={index}
          landed={isNew}
          leaving={isLeaving}
          title={
            <button
              type="button"
              data-row-link
              className={ROW_BUTTON}
              onClick={() => onMembership(membership)}
            >
              {membership.customerName}
            </button>
          }
          detail={<span>{membership.planName}</span>}
          end={owed(membership.balance)}
        />
      ))}
    </Rows>
  );
}
