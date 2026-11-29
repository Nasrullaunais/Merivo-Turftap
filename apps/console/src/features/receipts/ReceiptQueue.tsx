import { Alert, Skeleton } from "@heroui/react";
import type { MyTenant, PaymentStatus } from "@turftap/contract";
import type { Payment, ReceiptReading } from "@turftap/contract/client";
import { ApiError, formatMoney, onVenueClock } from "@turftap/ui";
import { BadgeCheck, ChevronRight, CircleCheck, CircleX, History, ReceiptText } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { EmptyState } from "../../components/EmptyState";
import { TONE_CLASS, type Tone } from "../../components/look";
import { TYPE_ICONS } from "../../components/resourceLook";
import { Row, ROW_LINK, Rows } from "../../components/Rows";
import { Section } from "../../components/Section";
import { SkeletonRows } from "../../components/SkeletonRows";
import { StateDot, StatePill } from "../../components/StatePill";
import { TopicTile } from "../../components/TopicTile";
import { usePresence } from "../../components/usePresence";
import bookings from "../../i18n/en/bookings";
import m from "../../i18n/en/receipts";
import { can } from "../../lib/tenant/activeTenant";
import { ReceiptCheck } from "./ReceiptCheck";
import {
  useCheckReceipt,
  usePaidMembership,
  useReceiptBooking,
  useVenueTimeZones,
  useWaitingReceipts,
} from "./useReceiptChecks";

type Decision = "ACCEPTED" | "REJECTED";

type Props = {
  tenant: MyTenant | undefined;
  /** The receipt named in the address; without one a wide screen opens the oldest. */
  openId: number | undefined;
  /** Wide screens show the list beside the open receipt; narrow ones show one at a time. */
  sideBySide: boolean;
  onOpen: (id: number) => void;
  onClose: () => void;
  onOpenBooking?: (bookingId: number) => void;
};

/**
 * PAY-07: the receipts waiting for a check, oldest first, split into earlier days and today.
 * After a decision the next one slides in; on a phone the list comes back instead.
 */
export function ReceiptQueue({
  tenant,
  openId,
  sideBySide,
  onOpen,
  onClose,
  onOpenBooking,
}: Props) {
  const { data, isPending } = useWaitingReceipts();
  const [decided, setDecided] = useState<ReadonlySet<number>>(new Set());
  const [lastDecision, setLastDecision] = useState<{ payment: Payment; status: Decision }>();
  const [hasOpened, setHasOpened] = useState(false);
  const waiting = (data ?? []).filter((payment) => !decided.has(payment.id));
  const opened = waiting.find((payment) => payment.id === openId);
  const current = opened ?? (sideBySide ? waiting[0] : undefined);
  const showingOne = !sideBySide && current !== undefined;
  const { rootRef, rememberListScroll } = useListScroll(showingOne);

  const check = useCheckReceipt();
  const decide = (payment: Payment, status: Decision, rejectReason?: string) =>
    check.mutate(
      { path: { id: payment.id }, body: { status, rejectReason } },
      {
        onSuccess: () => {
          setDecided((ids) => new Set(ids).add(payment.id));
          setLastDecision({ payment, status });
        },
      },
    );
  const pick = (id: number) => {
    check.reset();
    rememberListScroll();
    setHasOpened(true);
    onOpen(id);
  };

  // A receipt decided here or by someone else, or one that never waited, leaves the address too.
  const closedFor = useRef<number>(undefined);
  useEffect(() => {
    if (!data || openId === undefined || opened || closedFor.current === openId) return;
    closedFor.current = openId;
    onClose();
  });

  if (isPending) return <QueueSkeleton />;

  const alert = check.error instanceof ApiError && (
    <Alert status="danger" role="alert" className="animate-tt-rise lg:col-span-2">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{check.error.message}</Alert.Title>
      </Alert.Content>
    </Alert>
  );
  const note = lastDecision && <DecidedNote key={lastDecision.payment.id} {...lastDecision} />;

  if (waiting.length === 0)
    return (
      <div className="grid gap-4">
        {alert}
        {note}
        <EmptyState hue="money" icon={ReceiptText}>
          {m.empty}
        </EmptyState>
      </div>
    );

  return (
    <div
      ref={rootRef}
      className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[360px_minmax(0,1fr)]"
    >
      {(alert || note) && (
        <div className="grid gap-3 lg:col-span-2">
          {alert}
          {note}
        </div>
      )}
      <div
        hidden={showingOne}
        className={`min-w-0 ${hasOpened && !sideBySide ? "animate-tt-from-previous" : ""}`}
      >
        <Section hue="money" icon={ReceiptText} title={m.waiting} count={waiting.length}>
          <WaitingGroups
            waiting={waiting}
            currentId={sideBySide ? current?.id : undefined}
            showChevron={!sideBySide}
            onPick={pick}
          />
        </Section>
      </div>
      {current && (
        <div className="min-w-0">
          <ReceiptCheck
            key={current.id}
            payment={current}
            onOpenBooking={onOpenBooking}
            deciding={check.isPending ? decidingOf(check.variables.body.status) : undefined}
            onDecide={
              can(tenant, "payments:update")
                ? (status, rejectReason) => decide(current, status, rejectReason)
                : undefined
            }
          />
        </div>
      )}
    </div>
  );
}

const decidingOf = (status: PaymentStatus) => (status === "PENDING_CHECK" ? undefined : status);

/**
 * On a phone the list and a receipt take turns in one scrolling page: a receipt opens at its top,
 * and going back returns to where the list was.
 */
function useListScroll(showingOne: boolean) {
  const rootRef = useRef<HTMLDivElement>(null);
  const listTop = useRef(0);
  const wasShowingOne = useRef(showingOne);
  useLayoutEffect(() => {
    if (wasShowingOne.current === showingOne) return;
    wasShowingOne.current = showingOne;
    const scroller = scrollerOf(rootRef.current);
    if (scroller) scroller.scrollTop = showingOne ? 0 : listTop.current;
  }, [showingOne]);
  const rememberListScroll = () => {
    listTop.current = scrollerOf(rootRef.current)?.scrollTop ?? 0;
  };
  return { rootRef, rememberListScroll };
}

function scrollerOf(element: HTMLElement | null): HTMLElement | null {
  for (let parent = element?.parentElement; parent; parent = parent.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) return parent;
  }
  return null;
}

/** What was just decided, so a phone that went back to the list still sees it happen. */
function DecidedNote({ payment, status }: { payment: Payment; status: Decision }) {
  return (
    <p className="flex animate-tt-rise items-center gap-2 text-sm">
      <StatePill
        className="animate-tt-pop"
        tone={status === "ACCEPTED" ? "good" : "bad"}
        icon={status === "ACCEPTED" ? CircleCheck : CircleX}
        label={m.decided[status]}
      />{" "}
      <span className="min-w-0 truncate font-medium">
        <CustomerName payment={payment} />
      </span>
    </p>
  );
}

type GroupsProps = {
  waiting: Payment[];
  currentId: number | undefined;
  showChevron: boolean;
  onPick: (id: number) => void;
};

/** Earlier days first: those have waited longest. Then today's, so new ones are easy to spot. */
function WaitingGroups({ waiting, ...rows }: GroupsProps) {
  const now = useNow();
  const timeZones = useVenueTimeZones(waiting.map((payment) => payment.venueId));
  const isToday = (payment: Payment) => {
    const timeZone = timeZones.get(payment.venueId) ?? DEVICE_TIME_ZONE;
    return onVenueClock(payment.createdAt, timeZone).date === onVenueClock(now, timeZone).date;
  };
  const today = waiting.filter(isToday);
  const earlier = waiting.filter((payment) => !isToday(payment));
  return (
    <>
      <Group tone="watch" icon={History} title={m.earlier} payments={earlier} now={now} {...rows} />
      <Group tone="off" title={m.today} payments={today} now={now} {...rows} />
    </>
  );
}

// Venues' time zones arrive a moment after the receipts; until then the device's clock decides.
const DEVICE_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

type GroupProps = Omit<GroupsProps, "waiting"> & {
  tone: Tone;
  icon?: typeof History;
  title: string;
  payments: Payment[];
  now: Date;
};

function Group({
  tone,
  icon: Icon,
  title,
  payments,
  now,
  currentId,
  showChevron,
  onPick,
}: GroupProps) {
  const shown = usePresence(payments, (payment) => payment.id);
  if (shown.length === 0) return null;
  return (
    <div className="border-b border-[var(--tt-line)] last:border-b-0">
      <h3
        className={`flex items-center gap-1.5 px-4 pt-3 pb-1 text-sm font-medium ${TONE_CLASS[tone]} ${tone === "off" ? "text-muted" : "tt-tone-text"}`}
      >
        {Icon && <Icon aria-hidden size={14} />}
        {title}
        <span className="tabular-nums opacity-70">{payments.length}</span>
      </h3>
      <Rows label={title}>
        {shown.map(({ item: payment, isNew, isLeaving }, index) => (
          <Row
            key={payment.id}
            index={index}
            landed={isNew}
            leaving={isLeaving}
            current={payment.id === currentId}
            lead={<PaidForTile payment={payment} />}
            title={
              <span className="flex items-baseline gap-3">
                <button
                  type="button"
                  data-row-link
                  aria-current={payment.id === currentId || undefined}
                  className={`${ROW_LINK} min-w-0 flex-1 cursor-pointer truncate text-start`}
                  onClick={() => onPick(payment.id)}
                >
                  <CustomerName payment={payment} />
                </button>
                <span className="shrink-0 tabular-nums">{formatMoney(payment.amount)}</span>
                {showChevron && (
                  <ChevronRight aria-hidden size={16} className="shrink-0 self-center text-muted" />
                )}
              </span>
            }
            detail={
              <>
                <span className="min-w-0 basis-full truncate">
                  <PaidForLine payment={payment} />
                </span>
                <span>{m.waited(payment.createdAt, now)}</span>
                <ReadingHint reading={payment.receiptReading} />
              </>
            }
          />
        ))}
      </Rows>
    </div>
  );
}

const NOW_REFRESH_MS = 60_000;

/** Keeps "Waiting 4 min" and the Today group true while the page stays open. */
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), NOW_REFRESH_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}

function CustomerName({ payment }: { payment: Payment }) {
  const { booking } = useReceiptBooking(payment.bookingId);
  const { data: membership } = usePaidMembership(payment.membershipId);
  const name = (booking ?? membership)?.customerName;
  if (!name) return <Skeleton className="inline-block h-4 w-32 rounded-md align-middle" />;
  return <>{name}</>;
}

/** The resource's type for a booking, the membership tile for a plan. */
function PaidForTile({ payment }: { payment: Payment }) {
  const { resource } = useReceiptBooking(payment.bookingId);
  if (payment.membershipId !== null) return <TopicTile hue="membership" icon={BadgeCheck} />;
  if (!resource) return <Skeleton className="size-8 shrink-0 rounded-lg" />;
  return <TopicTile hue="place" icon={TYPE_ICONS[resource.type]} />;
}

/** "Court 2 · Fri 25 Dec, 19:00–20:00", or a membership's plan in its hue. */
function PaidForLine({ payment }: { payment: Payment }) {
  const { booking, resource, venue } = useReceiptBooking(payment.bookingId);
  const { data: membership } = usePaidMembership(payment.membershipId);
  if (payment.membershipId !== null)
    return membership ? (
      <span className="tt-hue-membership">
        <BadgeCheck
          aria-hidden
          size={13}
          className="me-1 inline align-[-2px] text-[var(--tt-hue)]"
        />
        {membership.planName}
      </span>
    ) : (
      <Skeleton className="inline-block h-3 w-24 rounded" />
    );
  if (!booking || !resource || !venue)
    return <Skeleton className="inline-block h-3 w-40 rounded" />;
  return (
    <>{`${resource.name} · ${bookings.when(booking.startsAt, booking.endsAt, venue.timeZone)}`}</>
  );
}

/** The worst thing the AI found, so staff can see which receipts need a closer look. */
function ReadingHint({ reading }: { reading: ReceiptReading | null }) {
  const [tone, label] = hintOf(reading);
  return <StateDot tone={tone} label={label} />;
}

function hintOf(reading: ReceiptReading | null): [Tone, string] {
  if (!reading) return ["off", m.hints.reading];
  if (reading.unreadable) return ["watch", m.hints.unreadable];
  if (reading.duplicateOf || reading.referenceNew === false) return ["bad", m.hints.usedBefore];
  if (reading.amountMatches === false) return ["watch", m.hints.amountDiffers];
  if (reading.dateRecent === false) return ["watch", m.hints.oldDate];
  if (reading.amountMatches && reading.dateRecent && reading.referenceNew)
    return ["good", m.hints.checksPass];
  return ["watch", m.hints.partlyRead];
}

function QueueSkeleton() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[360px_minmax(0,1fr)]">
      <div className="tt-panel p-2">
        <SkeletonRows label={m.loading} rows={3} />
      </div>
      <Skeleton className="h-96 rounded-xl max-lg:hidden" />
    </div>
  );
}
