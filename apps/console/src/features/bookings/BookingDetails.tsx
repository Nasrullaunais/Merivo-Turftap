import { Alert, Button, FieldError, Form, Input, Label, TextArea, TextField } from "@heroui/react";
import {
  HOLDING_STATUSES,
  MAX_CANCEL_REASON_LENGTH,
  type MyTenant,
  phoneShown,
  REFUND_ROLES,
} from "@turftap/contract";
import type { Booking, Payment, Resource } from "@turftap/contract/client";
import { ApiError, formatMoney, LoadingButton, lkr, rupeesOf } from "@turftap/ui";
import {
  Banknote,
  CalendarClock,
  CalendarX,
  ChevronRight,
  CircleCheck,
  CircleX,
  Lock,
  Phone,
  ReceiptText,
  Repeat,
  Undo2,
  type LucideIcon,
  ScanSearch,
} from "lucide-react";
import { type ReactNode, useRef, useState } from "react";

import { BOOKING_ICONS, BOOKING_TONES } from "../../components/bookingLook";
import { ChannelLabel } from "../../components/ChannelLabel";
import { Collapse } from "../../components/Collapse";
import { TONE_CLASS, type Tone } from "../../components/look";
import { MoneyLine } from "../../components/MoneyLine";
import { PriceField } from "../../components/PriceField";
import { RecordHistory } from "../../components/RecordHistory";
import { Row, ROW_LINK, Rows } from "../../components/Rows";
import { EmptyLine } from "../../components/Section";
import { SkeletonRows } from "../../components/SkeletonRows";
import { StateDot, StatePill } from "../../components/StatePill";
import { TYPE_ICONS } from "../../components/resourceLook";
import { TopicTile } from "../../components/TopicTile";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/bookings";
import { can } from "../../lib/tenant/activeTenant";
import { useNow } from "../../lib/time/useNow";
import { MoveBooking } from "./MoveBooking";
import {
  useBooking,
  useCancelBooking,
  useCancelSeries,
  usePayments,
  useRecordPayment,
  useSeries,
} from "./useBooking";

const KIND_ICONS: Record<Payment["kind"], LucideIcon> = {
  TRANSFER: ReceiptText,
  CASH: Banknote,
  REFUND: Undo2,
};
const PAYMENT_LOOK: Record<Payment["status"], { tone: Tone; icon: LucideIcon }> = {
  PENDING_CHECK: { tone: "busy", icon: ScanSearch },
  ACCEPTED: { tone: "good", icon: CircleCheck },
  REJECTED: { tone: "bad", icon: CircleX },
};

type Action = "move" | "cash" | "refund" | "cancel" | "series";

const MOVABLE: readonly Booking["status"][] = ["AWAITING_PAYMENT", "CONFIRMED"];

type Props = {
  booking: Booking;
  resource: Resource;
  timeZone: string;
  tenant: MyTenant | undefined;
  /** Opens a bank transfer's receipt; without it the transfers can't be opened. */
  onOpenReceipt?: (paymentId: number) => void;
  /** An action already unfolded when the window opens, such as Record cash from Today. */
  ready?: "cash";
};

/** BKG-07, PAY-08, BKG-08, BKG-09: one booking's state and money, and what staff can do with it. */
export function BookingDetails({
  booking: pressed,
  resource,
  timeZone,
  tenant,
  onOpenReceipt,
  ready,
}: Props) {
  const { data: booking = pressed } = useBooking(pressed);
  const { data: series } = useSeries(booking.repeatSeriesId);
  const { data: payments } = usePayments(booking.id);
  const waitingReceipt = onOpenReceipt && payments?.find((p) => p.status === "PENDING_CHECK");
  const [action, setAction] = useState<Action | undefined>(ready);
  const holds = (HOLDING_STATUSES as readonly string[]).includes(booking.status);
  const now = useNow().getTime();
  const hasEnded = Date.parse(booking.endsAt) <= now;
  const overpaid = holds && booking.balance.amount < 0;
  const mayRefund = tenant !== undefined && REFUND_ROLES.includes(tenant.role);
  const mayCancel = can(tenant, "bookings:update") && holds;
  const actions: Record<Action, boolean> = {
    move:
      can(tenant, "bookings:update") &&
      MOVABLE.includes(booking.status) &&
      Date.parse(booking.startsAt) > now,
    cash:
      can(tenant, "payments:create") &&
      booking.status === "CONFIRMED" &&
      booking.balance.amount > 0,
    refund: mayRefund && ((booking.status === "CANCELLED" && booking.paid.amount > 0) || overpaid),
    cancel: mayCancel && (!hasEnded || tenant?.role === "OWNER"),
    series: can(tenant, "repeat-series:update") && series?.status === "ACTIVE",
  };
  const shownAction = action && actions[action] ? action : undefined;
  const toggle = (pressedAction: Action) =>
    setAction((open) => (open === pressedAction ? undefined : pressedAction));
  const root = useRef<HTMLDivElement>(null);
  // The folded form held the focus; keep it in the window so Escape still closes it.
  const done = () => {
    setAction(undefined);
    root.current?.focus();
  };

  return (
    <div ref={root} tabIndex={-1} className="grid gap-5 outline-none">
      <div className="grid gap-3 rounded-2xl border border-[var(--tt-line)] p-3">
        <div className="flex items-center gap-3">
          <TopicTile
            hue="place"
            icon={TYPE_ICONS[resource.type]}
            size={40}
            className="rounded-xl"
          />
          <div className="grid min-w-0 flex-1">
            <span className="truncate font-semibold">{resource.name}</span>
            <span className="text-sm text-muted tabular-nums">
              {m.when(booking.startsAt, booking.endsAt, timeZone)}
            </span>
          </div>
          <StatePill
            key={booking.status}
            className="animate-tt-pop"
            tone={BOOKING_TONES[booking.status]}
            icon={BOOKING_ICONS[booking.status]}
            label={m.states[booking.status]}
          />
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Phone aria-hidden size={14} />
            {phoneShown(booking.customerPhone)}
          </span>
          <ChannelLabel channel={booking.channel} />
          {booking.repeatSeriesId !== null && (
            <span className="inline-flex items-center gap-1.5 tabular-nums">
              <Repeat aria-hidden size={14} />
              {series ? m.seriesLine(series.weeks, series.firstDate) : m.weekly}
            </span>
          )}
          {series?.status === "CANCELLED" && (
            <span className="animate-tt-pop">
              <StateDot tone="off" label={m.seriesCancelled} />
            </span>
          )}
        </div>
        <MoneyLine {...booking} labels={m} />
      </div>
      {overpaid && (
        <OverpaidOffer
          amount={formatMoney({ ...booking.balance, amount: -booking.balance.amount })}
          mayRefund={mayRefund}
          isOpen={shownAction === "refund"}
          onRefund={() => setAction("refund")}
        />
      )}
      {booking.cancelReason && (
        <p className="grid gap-0.5 animate-tt-rise text-sm">
          <span className="text-xs text-muted">{m.cancelReason}</span>
          {booking.cancelReason}
        </p>
      )}
      <section aria-label={m.payments} className="grid gap-2">
        <h3 className="text-sm font-semibold">{m.payments}</h3>
        <div className="overflow-hidden rounded-xl border border-[var(--tt-line)]">
          <PaymentRows bookingId={booking.id} timeZone={timeZone} onOpenReceipt={onOpenReceipt} />
        </div>
      </section>
      {(waitingReceipt || mayCancel || Object.values(actions).some(Boolean)) && (
        <div className="grid">
          <div role="group" aria-label={m.actions} className="flex flex-wrap gap-2">
            {actions.move && (
              <ActionButton action="move" open={shownAction} onPress={toggle} icon={CalendarClock}>
                {m.move}
              </ActionButton>
            )}
            {waitingReceipt && (
              <Button variant="primary" onPress={() => onOpenReceipt?.(waitingReceipt.id)}>
                <ScanSearch aria-hidden size={16} />
                {m.checkReceipt}
              </Button>
            )}
            {actions.cash && (
              <ActionButton action="cash" open={shownAction} onPress={toggle} icon={Banknote}>
                {m.recordCash}
              </ActionButton>
            )}
            {actions.refund && (
              <ActionButton action="refund" open={shownAction} onPress={toggle} icon={Undo2}>
                {m.recordRefund}
              </ActionButton>
            )}
            {actions.cancel && (
              <ActionButton action="cancel" open={shownAction} onPress={toggle} icon={CircleX}>
                {m.cancel}
              </ActionButton>
            )}
            {actions.series && (
              <ActionButton action="series" open={shownAction} onPress={toggle} icon={CalendarX}>
                {m.cancelSeries}
              </ActionButton>
            )}
          </div>
          {mayCancel && !actions.cancel && (
            <p className="mt-3 flex animate-tt-rise items-center gap-2 text-sm text-muted">
              <Lock aria-hidden size={14} />
              {m.endedOwnerOnly}
            </p>
          )}
          <div>
            <Collapse isOpen={shownAction === "move"}>
              {shownAction === "move" && (
                <MoveBooking booking={booking} resource={resource} onDone={done} onKeep={done} />
              )}
            </Collapse>
            <Collapse isOpen={shownAction === "cash"}>
              <CashForm key={booking.balance.amount} booking={booking} onDone={done} />
            </Collapse>
            <Collapse isOpen={shownAction === "refund"}>
              <RefundForm
                key={`${booking.paid.amount}-${booking.balance.amount}`}
                booking={booking}
                onDone={done}
              />
            </Collapse>
            <Collapse isOpen={shownAction === "cancel"}>
              <CancelForm booking={booking} onDone={done} />
            </Collapse>
            {booking.repeatSeriesId !== null && (
              <Collapse isOpen={shownAction === "series"}>
                <CancelSeriesForm
                  seriesId={booking.repeatSeriesId}
                  booking={booking}
                  onDone={done}
                />
              </Collapse>
            )}
          </div>
        </div>
      )}
      <RecordHistory record={{ type: "booking", id: booking.id }} timeZone={timeZone} />
    </div>
  );
}

type PaymentRowsProps = {
  bookingId: number;
  timeZone: string;
  onOpenReceipt: Props["onOpenReceipt"];
};

function PaymentRows({ bookingId, timeZone, onOpenReceipt }: PaymentRowsProps) {
  const { data: payments, isPending } = usePayments(bookingId);
  const shown = usePresence(payments ?? [], (payment) => payment.id);

  if (isPending)
    return (
      <div className="p-2">
        <SkeletonRows label={m.loadingPayments} rows={1} />
      </div>
    );
  if (!payments?.length) return <EmptyLine>{m.noPayments}</EmptyLine>;
  return (
    <Rows label={m.payments}>
      {shown.map(({ item: payment, isNew, isLeaving }, index) => (
        <Row
          key={payment.id}
          index={index}
          landed={isNew}
          leaving={isLeaving}
          lead={<TopicTile hue="money" icon={KIND_ICONS[payment.kind]} />}
          title={
            onOpenReceipt && payment.kind === "TRANSFER" ? (
              <button
                type="button"
                data-row-link
                className={`${ROW_LINK} inline-flex cursor-pointer items-center gap-1`}
                onClick={() => onOpenReceipt(payment.id)}
              >
                {m.kinds[payment.kind]}
                <ChevronRight aria-hidden size={16} className="text-muted" />
              </button>
            ) : (
              m.kinds[payment.kind]
            )
          }
          detail={
            <>
              <span className="tabular-nums">{m.at(payment.createdAt, timeZone)}</span>
              {payment.note && <span>{payment.note}</span>}
            </>
          }
          end={
            <span className="grid justify-items-end gap-0.5">
              <span className="font-semibold tabular-nums">{formatMoney(payment.amount)}</span>
              <StateDot
                tone={PAYMENT_LOOK[payment.status].tone}
                label={m.paymentStates[payment.status]}
              />
            </span>
          }
        />
      ))}
    </Rows>
  );
}

type OverpaidProps = {
  amount: string;
  mayRefund: boolean;
  isOpen: boolean;
  onRefund: () => void;
};

/** BKG-11: after a move to a cheaper time, the money to give back is offered, not hidden. */
function OverpaidOffer({ amount, mayRefund, isOpen, onRefund }: OverpaidProps) {
  return (
    <div
      className={`flex animate-tt-rise flex-wrap items-center gap-3 rounded-xl px-3 py-2 text-sm ${TONE_CLASS.watch}`}
    >
      <Undo2 aria-hidden size={16} />
      <span className="flex-1 font-medium">
        {mayRefund ? m.refundOffer(amount) : m.refundByManager(amount)}
      </span>
      {mayRefund && !isOpen && (
        <Button size="sm" variant="secondary" onPress={onRefund}>
          {m.recordRefund}
        </Button>
      )}
    </div>
  );
}

type ActionButtonProps = {
  action: Action;
  open: Action | undefined;
  onPress: (action: Action) => void;
  icon: LucideIcon;
  children: ReactNode;
};

function ActionButton({ action, open, onPress, icon: Icon, children }: ActionButtonProps) {
  const isOpen = open === action;
  const isDanger = action === "cancel" || action === "series";
  const variant = isDanger ? "danger-soft" : isOpen ? "primary" : "secondary";
  return (
    <Button variant={variant} aria-expanded={isOpen} onPress={() => onPress(action)}>
      <Icon aria-hidden size={16} />
      {children}
    </Button>
  );
}

type FormProps = { booking: Booking; onDone: () => void };

/** PAY-08: any amount up to the Balance; it starts as the whole Balance. */
function CashForm({ booking, onDone }: FormProps) {
  const record = useRecordPayment(booking.id, onDone);
  const [rupees, setRupees] = useState(String(rupeesOf(booking.balance)));

  const submit = () => {
    const amount = { ...lkr(Number(rupees)), currency: booking.balance.currency };
    return record.mutateAsync({
      body: { bookingId: booking.id, kind: "CASH", amount, note: null },
    });
  };

  return (
    <Form className="grid gap-4 pt-4">
      <div className="w-48">
        <PriceField label={m.amountLabel} value={rupees} onChange={setRupees} />
      </div>
      <Refused error={record.error} />
      <LoadingButton type="submit" icon={Banknote} onPress={submit} className="justify-self-start">
        {m.recordCash}
      </LoadingButton>
    </Form>
  );
}

/** BKG-08: up to what was paid, or what was paid too much after a move, with a note. */
function RefundForm({ booking, onDone }: FormProps) {
  const record = useRecordPayment(booking.id, onDone);
  const refundable =
    booking.balance.amount < 0
      ? { ...booking.balance, amount: -booking.balance.amount }
      : booking.paid;
  const [rupees, setRupees] = useState(String(rupeesOf(refundable)));
  const [note, setNote] = useState("");

  const submit = () => {
    const amount = { ...lkr(Number(rupees)), currency: booking.paid.currency };
    const body = { bookingId: booking.id, kind: "REFUND" as const, amount, note: note.trim() };
    return record.mutateAsync({ body });
  };

  return (
    <Form className="grid gap-4 pt-4">
      <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
        <PriceField label={m.amountLabel} value={rupees} onChange={setRupees} />
        <TextField name="note" isRequired value={note} onChange={setNote}>
          <Label>{m.noteLabel}</Label>
          <Input />
          <FieldError />
        </TextField>
      </div>
      <Refused error={record.error} />
      <LoadingButton type="submit" icon={Undo2} onPress={submit} className="justify-self-start">
        {m.recordRefund}
      </LoadingButton>
    </Form>
  );
}

/** BKG-07: staff always give a reason, and the customer is sent it. */
function CancelForm({ booking, onDone }: FormProps) {
  const cancel = useCancelBooking(booking.id, onDone);
  return (
    <ReasonForm
      submitLabel={m.cancel}
      mutation={cancel}
      onSubmit={(cancelReason) =>
        cancel.mutateAsync({
          path: { id: booking.id },
          body: { status: "CANCELLED", cancelReason },
        })
      }
      onKeep={onDone}
    />
  );
}

/** BKG-09: the series's bookings that haven't started are cancelled; past ones stay. */
function CancelSeriesForm({ seriesId, booking, onDone }: FormProps & { seriesId: number }) {
  const cancel = useCancelSeries(seriesId, booking.id, onDone);
  return (
    <ReasonForm
      submitLabel={m.cancelSeries}
      mutation={cancel}
      onSubmit={(cancelReason) =>
        cancel.mutateAsync({ path: { id: seriesId }, body: { status: "CANCELLED", cancelReason } })
      }
      onKeep={onDone}
    />
  );
}

type ReasonFormProps = {
  submitLabel: string;
  mutation: { error: unknown };
  onSubmit: (reason: string) => Promise<unknown>;
  onKeep: () => void;
};

function ReasonForm({ submitLabel, mutation, onSubmit, onKeep }: ReasonFormProps) {
  const [reason, setReason] = useState("");

  return (
    <Form className="grid gap-4 pt-4">
      <TextField
        name="reason"
        isRequired
        maxLength={MAX_CANCEL_REASON_LENGTH}
        value={reason}
        onChange={setReason}
      >
        <Label>{m.reasonLabel}</Label>
        <TextArea rows={2} />
        <FieldError />
      </TextField>
      <Refused error={mutation.error} />
      <div className="flex flex-wrap items-center gap-3">
        <LoadingButton
          type="submit"
          variant="danger"
          icon={CircleX}
          onPress={() => onSubmit(reason.trim())}
        >
          {submitLabel}
        </LoadingButton>
        <Button variant="tertiary" onPress={onKeep}>
          {m.keep}
        </Button>
        <span className="text-sm text-muted">{m.customerTold}</span>
      </div>
    </Form>
  );
}

function Refused({ error }: { error: unknown }) {
  if (!(error instanceof ApiError)) return null;
  return (
    <Alert status="danger" role="alert" className="animate-tt-rise">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{error.message}</Alert.Title>
      </Alert.Content>
    </Alert>
  );
}
