import { Alert, Button, Form } from "@heroui/react";
import type { Booking, Resource, Venue } from "@turftap/contract/client";
import { ApiError, formatMoney, LoadingButton, onVenueClock } from "@turftap/ui";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CalendarDays,
  Clock,
  Equal,
  MessageSquareOff,
} from "lucide-react";
import { useState } from "react";

import { TONE_CLASS } from "../../components/look";
import { SkeletonRows } from "../../components/SkeletonRows";
import { SlotCard } from "../../components/SlotCard";
import { type FlowStep, StepFlow } from "../../components/StepFlow";
import { DayStep, TimeStep } from "../../components/TimeSteps";
import m from "../../i18n/en/bookings";
import walkIns from "../../i18n/en/walkIns";
import type { FreeTime } from "../../lib/booking-times/freeTimes";
import { useForgetFreeTimes } from "../../lib/booking-times/useFreeTimes";
import { useNow } from "../../lib/time/useNow";
import { useMoveBooking, useMoveChoices } from "./useBooking";

type Step = "day" | "time" | "confirm";

const MS_PER_MINUTE = 60_000;

type Props = {
  booking: Booking;
  resource: Resource;
  onDone: () => void;
  onKeep: () => void;
};

/** BKG-11: a new day and free time of the same length, kind and venue, then the new price. */
export function MoveBooking({ booking, resource, onDone, onKeep }: Props) {
  const { venue, resources } = useMoveChoices(booking.venueId, resource.type);
  if (!venue || !resources) return <SkeletonRows label={m.loadingMove} rows={2} />;
  return (
    <Flow
      booking={booking}
      resource={resource}
      venue={venue}
      resources={resources}
      onDone={onDone}
      onKeep={onKeep}
    />
  );
}

type FlowProps = Props & { venue: Venue; resources: Resource[] };

function Flow({ booking, resource, venue, resources, onDone, onKeep }: FlowProps) {
  const today = onVenueClock(useNow(), venue.timeZone).date;
  const [date, setDate] = useState(() => onVenueClock(booking.startsAt, venue.timeZone).date);
  const [time, setTime] = useState<FreeTime>();
  const [step, setStep] = useState<Step>("time");
  const minutes = (Date.parse(booking.endsAt) - Date.parse(booking.startsAt)) / MS_PER_MINUTE;

  const steps: FlowStep<Step>[] = [
    {
      key: "day",
      title: m.moveSteps.day,
      answer: { id: date, icon: CalendarDays, label: walkIns.dayChoice(date, today) },
      body: () => (
        <DayStep
          today={today}
          picked={date}
          onPick={(picked) => {
            if (picked !== date) setTime(undefined);
            setDate(picked);
            setStep("time");
          }}
        />
      ),
    },
    {
      key: "time",
      title: m.moveSteps.time,
      answer: time && {
        id: `${time.slot.startsAt}-${time.resource.id}`,
        icon: Clock,
        label: (
          <>
            <span className="tabular-nums">
              {walkIns.clock(time.slot.startsAt, venue.timeZone)}
            </span>{" "}
            <span>{time.resource.name}</span>
          </>
        ),
      },
      body: () => (
        <TimeStep
          type={resource.type}
          minutes={minutes}
          lengths={[]}
          date={date}
          today={today}
          resources={resources}
          venues={[venue]}
          moving={{ id: booking.id, resourceId: booking.resourceId, startsAt: booking.startsAt }}
          around={onVenueClock(booking.startsAt, venue.timeZone).minute}
          picked={time}
          onPick={(picked) => {
            setTime(picked);
            setStep("confirm");
          }}
          onOtherDay={() => setStep("day")}
          onLength={() => {}}
        />
      ),
    },
    {
      key: "confirm",
      title: m.moveSteps.confirm,
      body: () =>
        time && (
          <Confirm
            booking={booking}
            resource={resource}
            time={time}
            onDone={onDone}
            onKeep={onKeep}
          />
        ),
    },
  ];

  return (
    <div className="pt-4">
      <StepFlow
        steps={steps}
        current={step}
        onGo={setStep}
        answersLabel={m.moveAnswers}
        changeLabel={m.change}
      />
    </div>
  );
}

type ConfirmProps = {
  booking: Booking;
  resource: Resource;
  time: FreeTime;
  onDone: () => void;
  onKeep: () => void;
};

/** The booking now and where it goes, what the price does, and that the customer isn't told. */
function Confirm({ booking, resource, time, onDone, onKeep }: ConfirmProps) {
  const move = useMoveBooking(booking.id, onDone);
  const forgetFreeTimes = useForgetFreeTimes();
  const { slot, venue } = time;
  const refused = move.error instanceof ApiError ? move.error : undefined;

  const submit = () =>
    move.mutateAsync(
      { path: { id: booking.id }, body: { resourceId: time.resource.id, startsAt: slot.startsAt } },
      { onError: () => void forgetFreeTimes() },
    );

  return (
    <Form className="grid gap-4">
      <div className="grid gap-1">
        <p className="flex flex-wrap items-center gap-x-2 px-3 text-sm text-muted">
          <span>{m.movingFrom}</span>
          <span className="font-medium text-foreground">{resource.name}</span>
          <span className="tabular-nums">
            {m.when(booking.startsAt, booking.endsAt, venue.timeZone)}
          </span>
        </p>
        <ArrowDown aria-hidden size={16} className="mx-3 text-muted" />
      </div>
      <SlotCard
        resource={time.resource}
        startsAt={slot.startsAt}
        endsAt={slot.endsAt}
        timeZone={venue.timeZone}
        price={slot.price}
      />
      <PriceChange booking={booking} newPrice={slot.price.amount} />
      <p className="flex items-center gap-2 text-sm text-muted">
        <MessageSquareOff aria-hidden size={16} />
        {m.noMessage}
      </p>
      {refused && (
        <Alert status="danger" role="alert" className="animate-tt-rise">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{refused.message}</Alert.Title>
          </Alert.Content>
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <LoadingButton type="submit" icon={ArrowRight} onPress={submit}>
          {m.moveSubmit}
        </LoadingButton>
        <Button variant="tertiary" onPress={onKeep}>
          {m.keep}
        </Button>
      </div>
    </Form>
  );
}

/** Up joins the Balance (amber); down is good news, and may leave something to refund. */
function PriceChange({ booking, newPrice }: { booking: Booking; newPrice: number }) {
  const money = (amount: number) => formatMoney({ amount, currency: booking.price.currency });
  const difference = newPrice - booking.price.amount;
  const overpaid = booking.paid.amount - newPrice;
  const look =
    difference > 0
      ? { icon: ArrowUp, tone: TONE_CLASS.watch, text: m.priceUp(money(difference)) }
      : difference < 0
        ? { icon: ArrowDown, tone: TONE_CLASS.good, text: m.priceDown(money(-difference)) }
        : { icon: Equal, tone: "", text: m.priceSame };
  const Icon = look.icon;
  return (
    <div key={newPrice} className="grid animate-tt-rise gap-1">
      <p
        className={`flex items-center gap-2 font-medium ${look.tone} ${look.tone && "tt-tone-text"}`}
      >
        <Icon aria-hidden size={16} />
        {look.text}
      </p>
      {difference < 0 && overpaid > 0 && (
        <p className="text-sm text-muted">{m.willBeOverpaid(money(overpaid))}</p>
      )}
    </div>
  );
}
