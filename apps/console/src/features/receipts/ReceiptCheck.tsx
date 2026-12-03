import {
  Button,
  FieldError,
  Form,
  Kbd,
  Label,
  Skeleton,
  TextArea,
  TextField,
  Tooltip,
} from "@heroui/react";
import { MAX_REJECT_REASON_LENGTH, phoneShown } from "@turftap/contract";
import type { Money, Payment, ReceiptReading } from "@turftap/contract/client";
import { formatMoney, LoadingButton, lkr } from "@turftap/ui";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleX,
  Equal,
  EqualNot,
  ExternalLink,
  FileText,
  ImageOff,
  type LucideIcon,
  MessageCircle,
  Phone,
  ReceiptText,
  Scale,
  Sparkles,
  TriangleAlert,
  ZoomIn,
} from "lucide-react";
import { type PointerEvent, type ReactNode, useEffect, useState } from "react";

import { Avatar } from "../../components/Avatar";
import { BOOKING_ICONS, BOOKING_TONES } from "../../components/bookingLook";
import { Collapse } from "../../components/Collapse";
import { IconAction } from "../../components/IconAction";
import { HUE_CLASS, type Hue, TONE_CLASS, type Tone } from "../../components/look";
import { MEMBERSHIP_ICONS, MEMBERSHIP_TONES } from "../../components/membershipLook";
import { ChoicePills } from "../../components/Pills";
import { PresetPills } from "../../components/PresetPills";
import { RecordHistory } from "../../components/RecordHistory";
import { TYPE_ICONS } from "../../components/resourceLook";
import { SmoothHeight } from "../../components/SmoothHeight";
import { StatePill } from "../../components/StatePill";
import bookings from "../../i18n/en/bookings";
import memberships from "../../i18n/en/memberships";
import prices from "../../i18n/en/prices";
import m from "../../i18n/en/receipts";
import {
  differenceOf,
  type RejectReason,
  SUGGESTED_REASON,
  type Verdict,
  VERDICT_LOOK,
  verdictOf,
} from "./receiptVerdict";
import {
  usePaidMembership,
  useReceipt,
  useReceiptBooking,
  useVenueTimeZones,
} from "./useReceiptChecks";
import { useReceiptKeys } from "./useReceiptKeys";

type Decision = "ACCEPTED" | "REJECTED";
/** A rejection's reason, or the money that really arrived when accepting (D-98). */
export type DecisionDetails = { rejectReason?: string; amount?: Money };

/** Where the open receipt sits in the queue, with steps to its neighbours. */
export type Place = {
  place: number;
  total: number;
  onPrevious: (() => void) | undefined;
  onNext: (() => void) | undefined;
};

type Props = {
  payment: Payment;
  /** Missing for staff who may only look. */
  onDecide?: (decision: Decision, details?: DecisionDetails) => Promise<unknown>;
  deciding?: Decision;
  onOpenBooking?: (bookingId: number) => void;
  /** In the queue: steps through it, and the keys work. */
  place?: Place;
  /** Came in right after a decision, so its buttons wait before they work (D-97). */
  pauseFirst?: boolean;
  /** Someone else decided it while it was open: Next receipt replaces the decision (D-96). */
  decidedElsewhere?: { onNext: () => void };
};

/** PAY-03 to PAY-06: one receipt, what the AI made of it in one line, and the decision. */
export function ReceiptCheck({
  payment,
  onDecide,
  deciding,
  onOpenBooking,
  place,
  pauseFirst = false,
  decidedElsewhere,
}: Props) {
  const reading = payment.receiptReading;
  const verdict = verdictOf(reading);
  const timeZone = useVenueTimeZones([payment.venueId]).get(payment.venueId);
  const paidFor = usePaidFor(payment);
  // D-99: asked only when the AI's amount isn't exactly the amount due, or it hasn't one.
  const received = paidFor &&
    reading?.amountMatches !== true && {
      due: payment.amount,
      read: reading?.amount ?? null,
      most: { ...paidFor.price, amount: paidFor.price.amount - paidFor.paid.amount },
    };
  useReceiptKeys({ ArrowLeft: place?.onPrevious, ArrowRight: place?.onNext }, place !== undefined);
  return (
    <div className="@container">
      <article aria-label={m.receipt} className="grid animate-tt-from-next gap-4">
        {payment.membershipId === null ? (
          <BookingSummary bookingId={payment.bookingId} place={place} />
        ) : (
          <MembershipSummary membershipId={payment.membershipId} place={place} />
        )}
        <VerdictBanner payment={payment} verdict={verdict} onOpenBooking={onOpenBooking} />
        {/* When narrow, both columns melt into one: the amounts first, the decision pinned low. */}
        <div className="grid gap-4 @max-2xl:contents @2xl:grid-cols-[minmax(0,1fr)_minmax(0,23rem)]">
          <ReceiptFile url={payment.receiptUrl} />
          <div className="grid content-start gap-4 @max-2xl:contents">
            <Amounts payment={payment} reading={reading} />
            <Reading reading={reading} />
            {(onDecide || decidedElsewhere) && (
              <div className="tt-surface p-4 @max-2xl:sticky @max-2xl:bottom-3 @max-2xl:z-10 @max-2xl:order-2 @max-2xl:shadow-[var(--tt-shadow-raised)]">
                <SmoothHeight>
                  {decidedElsewhere ? (
                    <DecidedElsewhere paymentId={payment.id} onNext={decidedElsewhere.onNext} />
                  ) : (
                    onDecide && (
                      <Decide
                        onDecide={onDecide}
                        deciding={deciding}
                        verdict={verdict}
                        customerName={paidFor?.customerName}
                        received={received || undefined}
                        withKeys={place !== undefined}
                        pauseFirst={pauseFirst}
                      />
                    )
                  )}
                </SmoothHeight>
              </div>
            )}
          </div>
        </div>
        {timeZone && (
          <div className="min-w-0 @max-2xl:order-3">
            <RecordHistory record={{ type: "payment", id: payment.id }} timeZone={timeZone} />
          </div>
        )}
      </article>
    </div>
  );
}

/** The booking or membership the receipt pays for. */
function usePaidFor(payment: Payment) {
  const { booking } = useReceiptBooking(payment.bookingId);
  const { data: membership } = usePaidMembership(payment.membershipId);
  return booking ?? membership;
}

const SummarySkeleton = () => (
  <div role="status" aria-label={m.loading} className="flex items-center gap-4 tt-surface p-4">
    <Skeleton className="size-14 rounded-full" />
    <div className="grid flex-1 gap-2">
      <Skeleton className="h-7 w-48 rounded-lg" />
      <Skeleton className="h-4 w-72 max-w-full rounded-lg" />
    </div>
  </div>
);

type SummaryProps = {
  hue: Hue;
  name: string;
  phone: string;
  icon: LucideIcon;
  what: ReactNode;
  when: ReactNode;
  pill: ReactNode;
  place: Place | undefined;
};

/** Who paid and for what. Its state shows only when it isn't the usual "waiting for a check". */
function Summary({ hue, name, phone, icon: Icon, what, when, pill, place }: SummaryProps) {
  return (
    <div
      className={`relative isolate flex flex-wrap items-center gap-x-5 gap-y-4 overflow-hidden tt-surface tt-glow p-4 sm:p-5 ${HUE_CLASS[hue]}`}
    >
      <div className="flex min-w-52 flex-1 items-center gap-3.5">
        <Avatar name={name} size={56} className="animate-tt-pop" />
        <div className="grid min-w-0 gap-1">
          <h2 className="truncate text-2xl leading-tight font-semibold tracking-tight">{name}</h2>
          <span className="inline-flex items-center gap-1.5 text-sm text-muted tabular-nums">
            <Phone aria-hidden size={14} />
            {phoneShown(phone)}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <span aria-hidden className="tt-tile-solid size-11">
          <Icon size={20} />
        </span>
        <div className="grid gap-0.5">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-medium">
            {what}
            {pill}
          </span>
          <span className="text-sm text-muted tabular-nums">{when}</span>
        </div>
      </div>
      {place && <Stepper {...place} />}
    </div>
  );
}

/** "2 of 5" with a step either way, so the queue can be walked without the list. */
function Stepper({ place, total, onPrevious, onNext }: Place) {
  return (
    <div className="ms-auto flex items-center gap-1 rounded-full border border-[var(--tt-line)] bg-[var(--tt-panel)]/80 p-0.5 backdrop-blur-sm">
      <StepButton
        icon={ChevronLeft}
        label={m.previous}
        shortcut={m.keys.previous}
        onPress={onPrevious}
      />
      <span
        key={place}
        className="min-w-12 animate-tt-pop text-center text-sm font-medium tabular-nums"
      >
        {m.position(place, total)}
      </span>
      <StepButton icon={ChevronRight} label={m.next} shortcut={m.keys.next} onPress={onNext} />
    </div>
  );
}

type StepButtonProps = {
  icon: LucideIcon;
  label: string;
  shortcut: string;
  onPress: (() => void) | undefined;
};

function StepButton({ icon: Icon, label, shortcut, onPress }: StepButtonProps) {
  return (
    <Tooltip delay={300}>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={label}
        isDisabled={!onPress}
        onPress={onPress}
        className="rounded-full"
      >
        <Icon aria-hidden size={17} />
      </Button>
      <Tooltip.Content placement="bottom" className="flex items-center gap-2">
        {label}
        <Kbd>{shortcut}</Kbd>
      </Tooltip.Content>
    </Tooltip>
  );
}

/** PAY-04 for memberships: the plan and its dates take the resource's place. */
function MembershipSummary({ membershipId, place }: { membershipId: number; place?: Place }) {
  const { data: membership } = usePaidMembership(membershipId);
  if (!membership) return <SummarySkeleton />;
  return (
    <Summary
      hue="membership"
      name={membership.customerName}
      phone={membership.customerPhone}
      icon={BadgeCheck}
      what={membership.planName}
      when={memberships.range(membership.startsOn, membership.endsOn)}
      place={place}
      pill={
        membership.status !== "AWAITING_CHECK" && (
          <StatePill
            key={membership.status}
            className="animate-tt-pop"
            tone={MEMBERSHIP_TONES[membership.status]}
            icon={MEMBERSHIP_ICONS[membership.status]}
            label={memberships.states[membership.status]}
          />
        )
      }
    />
  );
}

function BookingSummary({ bookingId, place }: { bookingId: number | null; place?: Place }) {
  const { booking, resource, venue } = useReceiptBooking(bookingId);
  if (!booking) return <SummarySkeleton />;
  return (
    <Summary
      hue="place"
      name={booking.customerName}
      phone={booking.customerPhone}
      icon={resource ? TYPE_ICONS[resource.type] : ReceiptText}
      what={resource?.name ?? <Skeleton className="h-4 w-24 rounded" />}
      when={
        venue ? (
          bookings.when(booking.startsAt, booking.endsAt, venue.timeZone)
        ) : (
          <Skeleton className="mt-1 h-3 w-32 rounded" />
        )
      }
      place={place}
      pill={
        booking.status !== "AWAITING_CHECK" && (
          <StatePill
            key={booking.status}
            className="animate-tt-pop"
            tone={BOOKING_TONES[booking.status]}
            icon={BOOKING_ICONS[booking.status]}
            label={bookings.states[booking.status]}
          />
        )
      }
    />
  );
}

type VerdictProps = {
  payment: Payment;
  verdict: Verdict;
  onOpenBooking: ((bookingId: number) => void) | undefined;
};

/** PAY-03, PAY-06: the one thing to know before deciding, in its tone, worst first. */
function VerdictBanner({ payment, verdict, onOpenBooking }: VerdictProps) {
  const { tone, icon: Icon } = VERDICT_LOOK[verdict];
  const reading = payment.receiptReading;
  const difference = differenceOf(payment.amount, reading?.amount ?? null);
  const earlierBookingId = reading?.duplicateOf?.bookingId ?? null;
  return (
    <div
      key={verdict}
      role={verdict === "reading" ? "status" : undefined}
      className={`flex animate-tt-rise flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl px-4 py-3.5 tt-verdict ${TONE_CLASS[tone]}`}
    >
      <span className="relative grid size-10 shrink-0 place-items-center">
        {(verdict === "checksPass" || verdict === "reading") && (
          <span
            aria-hidden
            className={`absolute inset-0 rounded-full bg-[var(--tt-tone)] ${verdict === "reading" ? "animate-tt-breathe" : "tt-ripple"}`}
          />
        )}
        <span className="relative grid size-10 animate-tt-pop place-items-center rounded-full bg-[var(--tt-tone)] text-white shadow-[0_6px_14px_-6px_var(--tt-tone)]">
          <Icon aria-hidden size={20} strokeWidth={2.25} />
        </span>
      </span>
      <div className="grid min-w-0 flex-[1_1_13rem] gap-0.5">
        <p className="text-base font-semibold tt-tone-text">{m.verdicts[verdict]}</p>
        {verdict === "amountDiffers" && difference && (
          <p className="text-sm tabular-nums">
            {difference.amount < 0
              ? m.short(formatMoney({ ...difference, amount: -difference.amount }))
              : m.over(formatMoney(difference))}
          </p>
        )}
      </div>
      {earlierBookingId !== null && onOpenBooking && (
        <Button size="sm" variant="danger-soft" onPress={() => onOpenBooking(earlierBookingId)}>
          <ReceiptText aria-hidden size={16} />
          {m.openEarlier}
        </Button>
      )}
    </div>
  );
}

const isPdf = (url: string) => new URL(url).pathname.toLowerCase().endsWith(".pdf");
const ZOOM = 2.2;
const PERCENT = 100;

/** The receipt, large; a press zooms in where it was pressed, and moving pans around. */
function ReceiptFile({ url }: { url: string | null }) {
  const [zoomed, setZoomed] = useState(false);
  const [origin, setOrigin] = useState("50% 50%");
  const [shown, setShown] = useState<"loading" | "shown" | "failed">("loading");
  if (!url)
    return (
      <div className="grid min-h-80 place-items-center tt-surface p-6 text-muted @max-2xl:order-1">
        {m.noReceipt}
      </div>
    );
  const open = () => window.open(url, "_blank", "noreferrer");
  // Phones can't show a PDF inside the page, so they get a button to the phone's own viewer.
  if (isPdf(url) && navigator.pdfViewerEnabled === false)
    return <FileCard icon={FileText} title={m.pdfReceipt} onOpen={open} />;
  if (shown === "failed")
    return <FileCard icon={ImageOff} title={m.receiptNotLoaded} onOpen={open} />;
  const aim = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * PERCENT;
    const y = ((event.clientY - box.top) / box.height) * PERCENT;
    setOrigin(`${x}% ${y}%`);
  };
  return (
    <figure className="group/file relative grid min-h-80 self-start overflow-hidden tt-surface bg-[var(--tt-field)] @max-2xl:order-1">
      {isPdf(url) ? (
        <object
          data={url}
          type="application/pdf"
          aria-label={m.receipt}
          className="h-[36rem] w-full"
        >
          <a href={url} target="_blank" rel="noreferrer" className="text-accent underline">
            {m.openReceipt}
          </a>
        </object>
      ) : (
        <button
          type="button"
          aria-label={zoomed ? m.zoomOut : m.zoomIn}
          aria-pressed={zoomed}
          onPointerDown={aim}
          onPointerMove={(event) => zoomed && aim(event)}
          onClick={() => setZoomed((on) => !on)}
          className={`grid min-h-80 place-items-center overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset ${zoomed ? "cursor-zoom-out touch-none" : "cursor-zoom-in"}`}
        >
          {shown === "loading" && (
            <Skeleton aria-hidden className="absolute inset-0 rounded-none" />
          )}
          <img
            src={url}
            alt={m.receipt}
            draggable={false}
            onLoad={() => setShown("shown")}
            onError={() => setShown("failed")}
            style={{ transformOrigin: origin, scale: zoomed ? ZOOM : 1 }}
            className={`max-h-[36rem] w-full object-contain transition-[scale,opacity] duration-(--tt-dur-3) ease-(--tt-ease) select-none ${shown === "shown" ? "opacity-100" : "opacity-0"}`}
          />
        </button>
      )}
      <div className="pointer-events-none absolute end-3 top-3 flex items-center gap-1.5">
        {!isPdf(url) && !zoomed && (
          <span
            aria-hidden
            className="grid size-9 place-items-center rounded-full bg-[var(--tt-panel)]/90 text-muted opacity-0 shadow-[var(--tt-shadow-card)] backdrop-blur-sm tt-t1 group-hover/file:opacity-100"
          >
            <ZoomIn size={17} />
          </span>
        )}
        <IconAction
          icon={ExternalLink}
          label={m.openReceipt}
          hint={m.openReceipt}
          onPress={open}
          className="pointer-events-auto size-9 rounded-full bg-[var(--tt-panel)]/90 shadow-[var(--tt-shadow-card)] backdrop-blur-sm hover:bg-[var(--tt-panel)]"
        />
      </div>
    </figure>
  );
}

/** The receipt as a file to open, when the page can't show it itself. */
function FileCard({
  icon: Icon,
  title,
  onOpen,
}: {
  icon: LucideIcon;
  title: string;
  onOpen: () => void;
}) {
  return (
    <div
      className={`grid min-h-56 animate-tt-rise place-items-center content-center gap-3 tt-surface p-6 text-center @max-2xl:order-1 ${HUE_CLASS.money}`}
    >
      <span aria-hidden className="tt-tile-solid size-14 animate-tt-pop">
        <Icon size={26} />
      </span>
      <p className="font-semibold">{title}</p>
      <Button variant="secondary" onPress={onOpen}>
        <ExternalLink aria-hidden size={16} />
        {m.openReceipt}
      </Button>
    </div>
  );
}

/** Due against read, with = or ≠ between them, so a mismatch shows before any number is read. */
function Amounts({ payment, reading }: { payment: Payment; reading: ReceiptReading | null }) {
  const read = reading?.amount ?? null;
  const tone: Tone = !read ? "off" : reading?.amountMatches ? "good" : "watch";
  const Sign = tone === "watch" ? EqualNot : Equal;
  return (
    <dl
      className={`grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 tt-surface p-4 ${TONE_CLASS[tone]}`}
    >
      <div className="grid gap-0.5">
        <dt className="text-xs text-muted">
          {payment.status === "ACCEPTED" ? m.amountAccepted : m.amountDue}
        </dt>
        <dd className="text-xl font-semibold tabular-nums">{formatMoney(payment.amount)}</dd>
      </div>
      <span
        aria-hidden
        className={`grid size-9 animate-tt-pop place-items-center rounded-full ${tone === "off" ? "bg-[var(--tt-field)] text-muted" : "bg-[color-mix(in_oklab,var(--tt-tone)_16%,var(--tt-panel))] tt-tone-text"}`}
      >
        <Sign size={18} strokeWidth={2.5} />
      </span>
      <div className="grid gap-0.5 text-end">
        <dt className="text-xs text-muted">{m.amountRead}</dt>
        <dd
          className={`text-xl font-semibold tabular-nums ${tone === "watch" ? "tt-tone-text" : ""}`}
        >
          {read ? formatMoney(read) : m.notRead}
        </dd>
      </div>
    </dl>
  );
}

const FLAG_TONE_WHEN_NO: Record<keyof typeof m.flags, Tone> = {
  amountMatches: "watch",
  dateRecent: "watch",
  referenceNew: "bad",
};

function Reading({ reading }: { reading: ReceiptReading | null }) {
  if (reading?.unreadable) return null;
  if (!reading)
    return (
      <div className="grid gap-3 tt-surface p-4">
        <Skeleton className="h-4 w-2/3 rounded-lg" />
        <Skeleton className="h-4 w-1/2 rounded-lg" />
        <Skeleton className="h-4 w-3/5 rounded-lg" />
      </div>
    );

  const details = [
    [m.paidOn, reading.paidOn && m.date(reading.paidOn)],
    [m.bank, reading.bank],
    [m.reference, reading.reference],
  ] as const;
  const flags = (Object.keys(m.flags) as (keyof typeof m.flags)[]).filter(
    (flag) => reading[flag] !== null,
  );
  return (
    <section aria-label={m.reading} className="grid gap-3 tt-surface p-4">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold tt-hue-money">
        <Sparkles aria-hidden size={15} className="text-[var(--tt-hue)]" />
        {m.reading}
      </h3>
      <dl className="grid gap-2 text-sm">
        {details.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-3">
            <dt className="text-muted">{label}</dt>
            <dd className="text-end font-medium tabular-nums">{value ?? m.notRead}</dd>
          </div>
        ))}
      </dl>
      {flags.length > 0 && (
        <ul className="flex flex-wrap gap-2 border-t border-[var(--tt-line)] pt-3 tt-sweep">
          {flags.map((flag, index) => {
            const yes = reading[flag] === true;
            const look: [Tone, LucideIcon] = yes
              ? ["good", CircleCheck]
              : [FLAG_TONE_WHEN_NO[flag], TriangleAlert];
            return (
              <li key={flag} style={{ "--i": index } as React.CSSProperties}>
                <StatePill
                  tone={look[0]}
                  icon={look[1]}
                  label={m.flags[flag][yes ? "yes" : "no"]}
                />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** What staff may accept: the amount due, what the AI read, and at most what's left of the price. */
type Received = { due: Money; read: Money | null; most: Money };

const WHOLE_RUPEES = /^[1-9]\d*$/;
const wholeRupees = (money: Money) => Math.floor(money.amount / lkr(1).amount);

/** What the AI read, or the amount due when it read nothing, never above what may be accepted. */
function startingRupees({ due, read, most }: Received) {
  const readRupees = read && read.currency === due.currency ? wholeRupees(read) : 0;
  return String(Math.min(readRupees > 0 ? readRupees : wholeRupees(due), wholeRupees(most)));
}

type DecideProps = Required<Pick<Props, "onDecide">> &
  Pick<Props, "deciding"> & {
    verdict: Verdict;
    customerName: string | undefined;
    /** Set when staff are asked how much was received. */
    received: Received | undefined;
    withKeys: boolean;
    pauseFirst: boolean;
  };

/** PAY-04, PAY-05: Accept at once; Reject swaps in the reason, as the customer is sent it. */
function Decide({
  onDecide,
  deciding,
  verdict,
  customerName,
  received,
  withKeys,
  pauseFirst,
}: DecideProps) {
  const [rejecting, setRejecting] = useState(false);
  const [typedRupees, setRupees] = useState<string>();
  const paused = usePause(pauseFirst);
  const busy = deciding !== undefined;
  const rupees = typedRupees ?? (received ? startingRupees(received) : "");
  const amount = received && { ...lkr(Number(rupees)), currency: received.most.currency };
  const amountProblem = received && amountProblemOf(rupees, received.most);
  const idle = !busy && !paused;
  const canAccept = idle && !amountProblem;
  const accept = () => onDecide("ACCEPTED", amount ? { amount } : undefined);
  useReceiptKeys(
    rejecting
      ? { Escape: busy ? undefined : () => setRejecting(false) }
      : {
          // A refusal shows on the page, so the key needs nothing from the reply.
          a: canAccept ? () => void accept().catch(() => undefined) : undefined,
          r: idle ? () => setRejecting(true) : undefined,
        },
    withKeys,
  );
  // When every check passes, Accept is the likely press, so it takes the room.
  const leaning = verdict === "checksPass";

  if (rejecting)
    return (
      <RejectStep
        suggested={SUGGESTED_REASON[verdict]}
        customerName={customerName}
        onReject={(rejectReason) => onDecide("REJECTED", { rejectReason })}
        onBack={() => setRejecting(false)}
        isPending={deciding === "REJECTED"}
      />
    );
  return (
    <div className="grid gap-4">
      {received && amount && (
        <AmountReceived
          received={received}
          rupees={rupees}
          onChange={setRupees}
          amount={amount}
          problem={amountProblem}
        />
      )}
      {/* While paused the buttons stay dim instead of greyed out, so they can fade in when ready. */}
      <div
        role="group"
        aria-label={m.decisions}
        className={`flex animate-tt-rise gap-2 transition-opacity duration-(--tt-dur-3) ease-(--tt-ease) ${paused ? "opacity-40 [--disabled-opacity:1]" : ""}`}
      >
        <KeyHint shortcut={m.keys.accept} isOn={withKeys}>
          <LoadingButton
            size="lg"
            icon={CircleCheck}
            className={`tt-accept min-w-0 rounded-full shadow-[0_10px_22px_-12px_var(--tt-tone-good)] ${leaning ? "flex-[2]" : "flex-1"}`}
            isPending={deciding === "ACCEPTED"}
            isDisabled={paused || !!amountProblem || (busy && deciding !== "ACCEPTED")}
            onPress={accept}
          >
            {m.accept}
          </LoadingButton>
        </KeyHint>
        <KeyHint shortcut={m.keys.reject} isOn={withKeys}>
          <Button
            size="lg"
            variant="danger-soft"
            className="min-w-0 flex-1 rounded-full"
            isDisabled={!idle}
            onPress={() => setRejecting(true)}
          >
            <CircleX aria-hidden size={16} />
            {m.reject}
          </Button>
        </KeyHint>
      </div>
    </div>
  );
}

function amountProblemOf(rupees: string, most: Money) {
  if (!WHOLE_RUPEES.test(rupees)) return prices.priceInvalid;
  if (lkr(Number(rupees)).amount > most.amount) return m.atMost(formatMoney(most));
  return undefined;
}

type AmountReceivedProps = {
  received: Received;
  rupees: string;
  onChange: (rupees: string) => void;
  amount: Money;
  problem: string | undefined;
};

/** D-98 to D-100: the money that really arrived, one press away, and what that leaves to pay. */
function AmountReceived({ received, rupees, onChange, amount, problem }: AmountReceivedProps) {
  const { due, read, most } = received;
  const choices = [
    read && read.currency === due.currency && { money: read, label: m.asRead },
    { money: due, label: m.due },
    { money: most, label: m.fullPrice },
  ].flatMap((choice) => {
    if (!choice || wholeRupees(choice.money) < 1 || choice.money.amount > most.amount) return [];
    const value = String(wholeRupees(choice.money));
    return [{ value, label: `${formatMoney(lkr(Number(value)))} ${choice.label}` }];
  });
  const presets = choices.filter(
    (choice, index) => choices.findIndex(({ value }) => value === choice.value) === index,
  );
  const left = { ...most, amount: most.amount - amount.amount };
  const short = amount.amount < due.amount;
  return (
    <div className="grid animate-tt-rise gap-2">
      <PresetPills
        name="received"
        label={m.howMuchReceived}
        presets={presets}
        value={rupees}
        onChange={onChange}
        otherLabel={m.otherAmount}
        fieldLabel={m.amountReceived}
        validate={() => problem ?? null}
        error={problem}
      />
      {!problem && (
        <p
          key={left.amount === 0 ? "paid" : "left"}
          className={`flex animate-tt-fade items-center gap-1.5 text-sm tabular-nums ${TONE_CLASS[left.amount === 0 ? "good" : short ? "watch" : "off"]} ${left.amount === 0 || short ? "tt-tone-text" : "text-muted"}`}
        >
          {left.amount === 0 ? (
            <CircleCheck aria-hidden size={15} />
          ) : (
            <Scale aria-hidden size={15} />
          )}
          {left.amount === 0 ? m.fullyPaid : m.leftToPay(formatMoney(left))}
        </p>
      )}
    </div>
  );
}

/** D-97: long enough that a second press meant for the last receipt can't decide this one. */
const PAUSE_AFTER_DECISION_MS = 1_000;

function usePause(isOn: boolean) {
  const [paused, setPaused] = useState(isOn);
  useEffect(() => {
    if (!isOn) return;
    const timer = setTimeout(() => setPaused(false), PAUSE_AFTER_DECISION_MS);
    return () => clearTimeout(timer);
  }, [isOn]);
  return paused;
}

/** D-96: who decided it instead, and the only way on, which the person picks when ready. */
function DecidedElsewhere({ paymentId, onNext }: { paymentId: number; onNext: () => void }) {
  const { data: payment } = useReceipt(paymentId);
  useReceiptKeys({ ArrowRight: onNext });
  const status = payment?.status === "PENDING_CHECK" ? undefined : payment?.status;
  const accepted = status === "ACCEPTED";
  const Icon = accepted ? CircleCheck : CircleX;
  return (
    <div className="grid animate-tt-rise gap-4">
      <div
        role="status"
        className={`flex items-center gap-3 ${TONE_CLASS[accepted ? "good" : "bad"]}`}
      >
        {status ? (
          <>
            <span
              aria-hidden
              className="grid size-10 shrink-0 animate-tt-pop place-items-center rounded-full bg-[var(--tt-tone)] text-white shadow-[0_6px_14px_-6px_var(--tt-tone)]"
            >
              <Icon size={20} strokeWidth={2.25} />
            </span>
            <div className="grid min-w-0 gap-0.5">
              <p className="font-semibold tt-tone-text">
                {m.decidedElsewhere[status](payment?.decidedByName ?? null)}
              </p>
              {payment?.rejectReason && (
                <p className="text-sm text-muted">{payment.rejectReason}</p>
              )}
            </div>
          </>
        ) : (
          <>
            <Skeleton className="size-10 shrink-0 rounded-full" />
            <Skeleton className="h-4 w-48 rounded-lg" />
          </>
        )}
      </div>
      <KeyHint shortcut={m.keys.next} isOn>
        <Button size="lg" className="rounded-full" onPress={onNext}>
          {m.next}
          <ArrowRight aria-hidden size={16} />
        </Button>
      </KeyHint>
    </div>
  );
}

/** The button's key in a tooltip, where the keys work. */
function KeyHint({
  shortcut,
  isOn,
  children,
}: {
  shortcut: string;
  isOn: boolean;
  children: ReactNode;
}) {
  if (!isOn) return children;
  return (
    <Tooltip delay={600}>
      {children}
      <Tooltip.Content placement="bottom">
        <Kbd>{shortcut}</Kbd>
      </Tooltip.Content>
    </Tooltip>
  );
}

type RejectStepProps = {
  suggested: RejectReason | undefined;
  customerName: string | undefined;
  onReject: (reason: string) => Promise<unknown>;
  onBack: () => void;
  isPending: boolean;
};

/** The likely reason comes picked, and the customer's message shows as it will read. */
function RejectStep({ suggested, customerName, onReject, onBack, isPending }: RejectStepProps) {
  const [picked, setPicked] = useState<RejectReason | "">(suggested ?? "");
  const [ownReason, setOwnReason] = useState("");
  const reason = picked === "other" ? ownReason.trim() : picked && m.rejectReasons[picked];
  const previewing = !!reason && !!customerName;

  const reject = () => (reason ? onReject(reason) : undefined);

  return (
    <Form className="grid animate-tt-rise gap-4">
      <ChoicePills
        name="reason"
        label={m.whyReject}
        value={picked}
        onChange={setPicked}
        required={m.pickReason}
        choices={(Object.keys(m.rejectReasons) as RejectReason[]).map((value) => ({
          value,
          label: m.rejectReasons[value],
          icon: value === suggested ? Sparkles : undefined,
        }))}
      />
      <Collapse isOpen={picked === "other"}>
        <TextField
          name="ownReason"
          isRequired={picked === "other"}
          maxLength={MAX_REJECT_REASON_LENGTH}
          value={ownReason}
          onChange={setOwnReason}
        >
          <Label>{m.reasonLabel}</Label>
          <TextArea rows={2} />
          <FieldError />
        </TextField>
      </Collapse>
      <Collapse isOpen={previewing}>
        {customerName && <MessagePreview to={customerName} reason={reason || ""} />}
      </Collapse>
      <div className="flex flex-wrap items-center gap-2">
        <LoadingButton
          type="submit"
          size="lg"
          variant="danger"
          icon={CircleX}
          isPending={isPending}
          onPress={reject}
          className="rounded-full"
        >
          {m.rejectReceipt}
        </LoadingButton>
        <Button
          size="lg"
          variant="tertiary"
          className="rounded-full"
          isDisabled={isPending}
          onPress={onBack}
        >
          <ArrowLeft aria-hidden size={16} />
          {m.back}
        </Button>
        {!previewing && (
          <span className="animate-tt-fade text-sm text-muted">{m.customerTold}</span>
        )}
      </div>
    </Form>
  );
}

/** What the customer gets, as a chat bubble, so nobody has to imagine it. */
function MessagePreview({ to, reason }: { to: string; reason: string }) {
  return (
    <figure className="grid gap-1.5">
      <figcaption className="flex items-center gap-1.5 text-xs font-medium text-muted">
        <MessageCircle aria-hidden size={13} />
        {m.whatsAppTo(to)}
      </figcaption>
      <blockquote
        key={reason}
        className={`max-w-sm animate-tt-fade justify-self-start rounded-2xl rounded-tl-md px-3.5 py-2 text-sm shadow-[var(--tt-shadow-card)] tt-bubble ${TONE_CLASS.good}`}
      >
        {reason}
      </blockquote>
    </figure>
  );
}
