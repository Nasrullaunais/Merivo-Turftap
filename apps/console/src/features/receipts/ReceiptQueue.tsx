import { Alert, Button, Skeleton } from "@heroui/react";
import type { MyTenant, PaymentStatus } from "@turftap/contract";
import type { Payment } from "@turftap/contract/client";
import { ApiError, formatMoney, LoadingButton, onVenueClock } from "@turftap/ui";
import {
  ArrowRight,
  BadgeCheck,
  ChevronRight,
  CircleCheck,
  CircleX,
  History,
  RotateCw,
  WifiOff,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { Avatar } from "../../components/Avatar";
import { HUE_CLASS, TONE_CLASS, type Tone } from "../../components/look";
import { ProblemCard } from "../../components/ProblemCard";
import { TYPE_ICONS } from "../../components/resourceLook";
import { Row, ROW_LINK, Rows } from "../../components/Rows";
import { SkeletonRows } from "../../components/SkeletonRows";
import { SmoothHeight } from "../../components/SmoothHeight";
import { StateDot, StatePill } from "../../components/StatePill";
import { usePresence } from "../../components/usePresence";
import bookings from "../../i18n/en/bookings";
import problems from "../../i18n/en/problems";
import m from "../../i18n/en/receipts";
import { can } from "../../lib/tenant/activeTenant";
import { QueueHeader } from "./QueueHeader";
import { type DecisionDetails, type Place, ReceiptCheck } from "./ReceiptCheck";
import { type Lane, laneOf, VERDICT_LOOK, verdictOf } from "./receiptVerdict";
import {
  useCheckReceipt,
  usePaidMembership,
  useReceiptBooking,
  useVenueTimeZones,
  useWaitingReceipts,
} from "./useReceiptChecks";

type Decision = "ACCEPTED" | "REJECTED";
type Decided = { payment: Payment; status: Decision };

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
  const { data, isPending, isError, refetch } = useWaitingReceipts();
  const now = useNow();
  const [decisions, setDecisions] = useState<Decided[]>([]);
  const [lane, setLane] = useState<Lane>();
  const [hasOpened, setHasOpened] = useState(false);
  const [onScreen, setOnScreen] = useState<Payment>();
  const [pausedId, setPausedId] = useState<number>();
  // Opening another receipt, or going back to the list, lets go of the one on screen.
  const [openIdBefore, setOpenIdBefore] = useState(openId);
  if (openId !== openIdBefore) {
    setOpenIdBefore(openId);
    setOnScreen(undefined);
  }
  const decidedIds = new Set(decisions.map(({ payment }) => payment.id));
  const waiting = (data ?? []).filter((payment) => !decidedIds.has(payment.id));
  const shown = lane ? waiting.filter((payment) => laneOfPayment(payment) === lane) : waiting;
  const opened = waiting.find((payment) => payment.id === openId);
  // D-96: the open receipt left the list without a decision here, so someone else made one.
  const decidedElsewhere =
    onScreen && data && !data.some(({ id }) => id === onScreen.id) && !decidedIds.has(onScreen.id)
      ? onScreen
      : undefined;
  const current = decidedElsewhere ?? opened ?? (sideBySide ? shown[0] : undefined);
  if (!decidedElsewhere && current !== onScreen) setOnScreen(current);
  const showingOne = !sideBySide && current !== undefined;
  const { rootRef, rememberListScroll } = useListScroll(showingOne);
  const isEarlier = useIsEarlier(waiting, now);

  const check = useCheckReceipt();
  const closedFor = useRef<number>(undefined);
  const pick = (id: number) => {
    check.reset();
    rememberListScroll();
    setHasOpened(true);
    setPausedId(undefined);
    onOpen(id);
  };
  const decide = (payment: Payment, status: Decision, details?: DecisionDetails) => {
    // Carry on down the list from here, rather than jumping back to the oldest.
    const at = shown.indexOf(payment);
    const next = shown[at + 1] ?? shown[at - 1];
    return check.mutateAsync(
      { path: { id: payment.id }, body: { status, ...details } },
      {
        onSuccess: () => {
          setDecisions((done) => [...done, { payment, status }]);
          if (!sideBySide || !next || at === -1) return;
          closedFor.current = payment.id;
          setPausedId(next.id);
          onOpen(next.id);
        },
      },
    );
  };
  /** Leaves a receipt someone else decided for the one after it, or the end of the queue. */
  const moveOn = (gone: Payment) => {
    const next = shown.find(({ createdAt }) => createdAt >= gone.createdAt) ?? shown.at(-1);
    check.reset();
    closedFor.current = gone.id;
    setOnScreen(undefined);
    setPausedId(undefined);
    if (next) onOpen(next.id);
    else onClose();
  };
  const changeLane = (next: Lane | undefined) => {
    setLane(next);
    const first = next ? waiting.find((payment) => laneOfPayment(payment) === next) : waiting[0];
    if (sideBySide && first) onOpen(first.id);
  };

  // A receipt decided here or by someone else, or one that never waited, leaves the address too.
  useEffect(() => {
    if (!data || openId === undefined || opened || decidedElsewhere) return;
    if (closedFor.current === openId) return;
    closedFor.current = openId;
    onClose();
  });

  if (isPending) return <QueueSkeleton />;
  // M17: never "All caught up" when the list itself didn't load.
  if (isError && !data)
    return (
      <ProblemCard
        tone="bad"
        icon={WifiOff}
        title={problems.partFailed(m.theReceipts)}
        body={problems.partFailedBody}
        action={
          <LoadingButton icon={RotateCw} onPress={() => refetch()}>
            {problems.tryAgain}
          </LoadingButton>
        }
      />
    );

  // Refused because someone else decided it first: the receipt itself now says so.
  const alert = !decidedElsewhere && check.error instanceof ApiError && (
    <Alert status="danger" role="alert" className="animate-tt-rise lg:col-span-2">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{check.error.message}</Alert.Title>
      </Alert.Content>
    </Alert>
  );
  const last = decisions.at(-1);
  const note = last && (
    <DecidedNote
      key={last.payment.id}
      {...last}
      onNext={!sideBySide && shown[0] ? () => pick(shown[0]!.id) : undefined}
    />
  );

  if (waiting.length === 0 && !decidedElsewhere)
    return (
      <div className="grid gap-4">
        {alert}
        <AllChecked decisions={decisions} />
      </div>
    );

  const at = current ? shown.indexOf(current) : -1;
  const place: Place | undefined =
    at === -1
      ? undefined
      : {
          place: at + 1,
          total: shown.length,
          onPrevious: at > 0 ? () => pick(shown[at - 1]!.id) : undefined,
          onNext: at < shown.length - 1 ? () => pick(shown[at + 1]!.id) : undefined,
        };
  const oldest = waiting[0];

  return (
    <div
      ref={rootRef}
      className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[360px_minmax(0,1fr)]"
    >
      {!showingOne && (
        <QueueHeader
          waiting={waiting.length}
          oldest={oldest && { since: oldest.createdAt, isEarlier: isEarlier(oldest) }}
          now={now}
          accepted={decisions.filter(({ status }) => status === "ACCEPTED").length}
          rejected={decisions.filter(({ status }) => status === "REJECTED").length}
          counts={{
            checksPass: waiting.filter((payment) => laneOfPayment(payment) === "checksPass").length,
            needsALook: waiting.filter((payment) => laneOfPayment(payment) === "needsALook").length,
          }}
          lane={lane}
          onLane={changeLane}
        />
      )}
      {(alert || note) && (
        <div className="grid gap-3 lg:col-span-2">
          {alert}
          {note}
        </div>
      )}
      <section
        aria-label={m.waiting}
        hidden={showingOne}
        className={`min-w-0 overflow-hidden tt-surface lg:sticky lg:top-4 ${hasOpened && !sideBySide ? "animate-tt-from-previous" : ""}`}
      >
        <SmoothHeight>
          {shown.length === 0 ? (
            lane ? (
              <NoneInLane onShowAll={() => changeLane(undefined)} />
            ) : (
              <p className="animate-tt-rise px-4 py-5 text-muted">{m.empty}</p>
            )
          ) : (
            <WaitingGroups
              waiting={shown}
              now={now}
              isEarlier={isEarlier}
              currentId={sideBySide ? current?.id : undefined}
              showChevron={!sideBySide}
              onPick={pick}
            />
          )}
        </SmoothHeight>
      </section>
      {current && (
        <div className="min-w-0">
          <ReceiptCheck
            key={current.id}
            payment={current}
            onOpenBooking={onOpenBooking}
            place={place}
            deciding={check.isPending ? decidingOf(check.variables.body.status) : undefined}
            onDecide={
              can(tenant, "payments:update")
                ? (status, details) => decide(current, status, details)
                : undefined
            }
            pauseFirst={current.id === pausedId}
            decidedElsewhere={decidedElsewhere && { onNext: () => moveOn(decidedElsewhere) }}
          />
        </div>
      )}
    </div>
  );
}

const decidingOf = (status: PaymentStatus) => (status === "PENDING_CHECK" ? undefined : status);
const laneOfPayment = (payment: Payment) => laneOf(verdictOf(payment.receiptReading));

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

type DecidedNoteProps = Decided & { onNext: (() => void) | undefined };

/** What was just decided, so a phone that went back to the list still sees it happen. */
function DecidedNote({ payment, status, onNext }: DecidedNoteProps) {
  const accepted = status === "ACCEPTED";
  return (
    <div className="flex animate-tt-rise flex-wrap items-center gap-x-3 gap-y-2 text-sm">
      <StatePill
        className="animate-tt-pop"
        tone={accepted ? "good" : "bad"}
        icon={accepted ? CircleCheck : CircleX}
        label={m.decided[status]}
      />{" "}
      <span className="min-w-0 truncate font-medium">
        <CustomerName payment={payment} />
      </span>{" "}
      <span className="text-muted tabular-nums">{formatMoney(payment.amount)}</span>
      {onNext && (
        <Button size="sm" className="ms-auto rounded-full" onPress={onNext}>
          {m.checkNext}
          <ArrowRight aria-hidden size={16} />
        </Button>
      )}
    </div>
  );
}

/** The queue is empty: a tick draws itself, with what this visit got through. */
function AllChecked({ decisions }: { decisions: Decided[] }) {
  const accepted = decisions.filter(({ status }) => status === "ACCEPTED").length;
  const rejected = decisions.length - accepted;
  return (
    <section
      aria-label={m.allDone}
      className={`relative isolate grid animate-tt-rise justify-items-center gap-4 overflow-hidden tt-surface tt-glow px-6 py-12 text-center [--tt-hue:var(--tt-tone)] ${TONE_CLASS.good}`}
    >
      <DrawnTick />
      <div className="grid gap-1">
        <h2 className="text-2xl font-semibold tracking-tight">{m.allDone}</h2>
        <p className="text-muted">{m.empty}</p>
      </div>
      {decisions.length > 0 && (
        <div className="grid animate-tt-rise justify-items-center gap-2 [animation-delay:400ms]">
          <p className="text-sm font-medium">{m.checkedThisVisit(decisions.length)}</p>
          <div className="flex gap-2">
            {accepted > 0 && (
              <StatePill tone="good" icon={CircleCheck} label={m.accepted(accepted)} />
            )}
            {rejected > 0 && <StatePill tone="bad" icon={CircleX} label={m.rejected(rejected)} />}
          </div>
        </div>
      )}
    </section>
  );
}

const DRAW_DELAY_MS = 350;

function DrawnTick() {
  return (
    <span className="relative grid size-20 place-items-center">
      <span aria-hidden className="absolute inset-0 rounded-full bg-[var(--tt-tone)] tt-ripple" />
      <svg
        aria-hidden
        viewBox="0 0 80 80"
        className="relative size-20 text-[var(--tt-tone)]"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle
          cx="40"
          cy="40"
          r="36"
          strokeWidth="4"
          pathLength={1}
          strokeDasharray={1}
          className="animate-tt-draw"
        />
        <path
          d="M25 41 l10 10 l20 -22"
          strokeWidth="6"
          pathLength={1}
          strokeDasharray={1}
          className="animate-tt-draw"
          style={{ animationDelay: `${DRAW_DELAY_MS}ms` }}
        />
      </svg>
    </span>
  );
}

function NoneInLane({ onShowAll }: { onShowAll: () => void }) {
  return (
    <div className="grid animate-tt-rise justify-items-start gap-3 px-4 py-5">
      <p className="text-muted">{m.noneInLane}</p>
      <Button size="sm" variant="secondary" className="rounded-full" onPress={onShowAll}>
        {m.showAll}
      </Button>
    </div>
  );
}

type GroupsProps = {
  waiting: Payment[];
  now: Date;
  isEarlier: (payment: Payment) => boolean;
  currentId: number | undefined;
  showChevron: boolean;
  onPick: (id: number) => void;
};

/** Earlier days first: those have waited longest. Then today's, so new ones are easy to spot. */
function WaitingGroups({ waiting, isEarlier, ...rows }: GroupsProps) {
  const earlier = waiting.filter(isEarlier);
  const today = waiting.filter((payment) => !isEarlier(payment));
  return (
    <>
      <Group tone="watch" icon={History} title={m.earlier} payments={earlier} {...rows} />
      <Group tone="off" title={m.today} payments={today} {...rows} />
    </>
  );
}

/** Whether a receipt came in before today, on its venue's clock. */
function useIsEarlier(waiting: Payment[], now: Date) {
  const timeZones = useVenueTimeZones(waiting.map((payment) => payment.venueId));
  return (payment: Payment) => {
    const timeZone = timeZones.get(payment.venueId) ?? DEVICE_TIME_ZONE;
    return onVenueClock(payment.createdAt, timeZone).date !== onVenueClock(now, timeZone).date;
  };
}

// Venues' time zones arrive a moment after the receipts; until then the device's clock decides.
const DEVICE_TIME_ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;

type GroupProps = Omit<GroupsProps, "waiting" | "isEarlier"> & {
  tone: Tone;
  icon?: typeof History;
  title: string;
  payments: Payment[];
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
        <span key={payments.length} className="animate-tt-pop tabular-nums opacity-70">
          {payments.length}
        </span>
      </h3>
      <Rows label={title}>
        {shown.map(({ item: payment, isNew, isLeaving }, index) => (
          <Row
            key={payment.id}
            index={index}
            landed={isNew}
            leaving={isLeaving}
            current={payment.id === currentId}
            lead={<Face payment={payment} />}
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
                <span className="shrink-0 font-semibold tabular-nums">
                  {formatMoney(payment.amount)}
                </span>
                {showChevron && (
                  <ChevronRight
                    aria-hidden
                    size={16}
                    className="shrink-0 self-center text-muted transition-transform duration-(--tt-dur-2) in-[li:has([data-row-link]:hover)]:translate-x-0.5"
                  />
                )}
              </span>
            }
            detail={
              <>
                <span className="min-w-0 basis-full truncate">
                  <PaidForLine payment={payment} />
                </span>
                <span>{m.waited(payment.createdAt, now)}</span>
                <ReadingHint payment={payment} />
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
  const name = useCustomerName(payment);
  if (!name) return <Skeleton className="inline-block h-4 w-32 rounded-md align-middle" />;
  return <>{name}</>;
}

function useCustomerName(payment: Payment) {
  const { booking } = useReceiptBooking(payment.bookingId);
  const { data: membership } = usePaidMembership(payment.membershipId);
  return (booking ?? membership)?.customerName;
}

/** The customer's face, with what the receipt pays for as a small badge on its corner. */
function Face({ payment }: { payment: Payment }) {
  const name = useCustomerName(payment);
  const { resource } = useReceiptBooking(payment.bookingId);
  const isMembership = payment.membershipId !== null;
  const Icon = isMembership ? BadgeCheck : resource && TYPE_ICONS[resource.type];
  if (!name) return <Skeleton className="size-10 shrink-0 rounded-full" />;
  return (
    <span className="relative shrink-0">
      <Avatar name={name} size={40} />
      {Icon && (
        <span
          aria-hidden
          className={`absolute -end-1.5 -bottom-1.5 tt-tile-solid size-[18px] rounded-[6px] ring-2 ring-[var(--tt-panel)] ${HUE_CLASS[isMembership ? "membership" : "place"]}`}
        >
          <Icon size={10} strokeWidth={2.75} />
        </span>
      )}
    </span>
  );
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
function ReadingHint({ payment }: { payment: Payment }) {
  const verdict = verdictOf(payment.receiptReading);
  return <StateDot tone={VERDICT_LOOK[verdict].tone} label={m.hints[verdict]} />;
}

function QueueSkeleton() {
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
      <Skeleton className="h-40 rounded-[20px] lg:col-span-2" />
      <div className="tt-surface p-2">
        <SkeletonRows label={m.loading} rows={3} />
      </div>
      <Skeleton className="h-96 rounded-[20px] max-lg:hidden" />
    </div>
  );
}
