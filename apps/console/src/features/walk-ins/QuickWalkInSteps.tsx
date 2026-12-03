import { Alert, Button, Form } from "@heroui/react";
import type { ResourceType, WalkInPayment } from "@turftap/contract";
import type { Booking } from "@turftap/contract/client";
import { ApiError, LoadingButton } from "@turftap/ui";
import { ArrowRight, CalendarCheck } from "lucide-react";
import type { FormEvent } from "react";

import { CHOICE_PILL, CHOICE_TILE, sweepIndex } from "../../components/look";
import { TYPE_ICONS } from "../../components/resourceLook";
import { TopicTile } from "../../components/TopicTile";
import resourceText from "../../i18n/en/resources";
import m from "../../i18n/en/walkIns";
import { CustomerPicker } from "../../components/CustomerPicker";
import { useCustomerPick, type Who } from "../../lib/customers/useCustomerPick";
import type { FreeTime } from "../../lib/booking-times/freeTimes";
import { useForgetFreeTimes } from "../../lib/booking-times/useFreeTimes";
import { PaymentChoice } from "./PaymentChoice";
import { SlotCard } from "../../components/SlotCard";
import { useBookWalkIn } from "./useWalkIn";

type Choosing<T> = { picked: T | undefined; onPick: (value: T) => void };

export function TypeStep({
  types,
  picked,
  onPick,
}: Choosing<ResourceType> & { types: ResourceType[] }) {
  return (
    <div className="grid gap-2 tt-sweep sm:grid-cols-3">
      {types.map((type, index) => (
        <button
          key={type}
          type="button"
          style={sweepIndex(index)}
          aria-pressed={type === picked}
          onClick={() => onPick(type)}
          className={`${CHOICE_TILE} group flex items-center gap-3 p-3 text-start font-medium text-foreground sm:flex-col sm:items-start`}
        >
          <TopicTile
            hue="place"
            icon={TYPE_ICONS[type]}
            size={36}
            className="rounded-xl transition-transform duration-(--tt-dur-2) group-hover:scale-110"
          />
          {resourceText.types[type]}
        </button>
      ))}
    </div>
  );
}

export function LengthStep({ lengths, picked, onPick }: Choosing<number> & { lengths: number[] }) {
  return (
    <div className="flex flex-wrap gap-2 tt-sweep">
      {lengths.map((minutes, index) => (
        <button
          key={minutes}
          type="button"
          style={sweepIndex(index)}
          aria-pressed={minutes === picked}
          onClick={() => onPick(minutes)}
          className={`${CHOICE_PILL} text-foreground`}
        >
          {m.length(minutes)}
        </button>
      ))}
    </div>
  );
}

export function WhoStep({ onAnswer }: { onAnswer: (customer: Who) => void }) {
  const pick = useCustomerPick();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pick.who) onAnswer(pick.who);
  };
  return (
    <Form className="grid gap-5" onSubmit={submit}>
      <CustomerPicker pick={pick} onChoose={onAnswer} />
      <Button type="submit" isDisabled={!pick.who} className="justify-self-start">
        {m.next}
        <ArrowRight aria-hidden size={16} />
      </Button>
    </Form>
  );
}

type PayProps = {
  time: FreeTime;
  minutes: number;
  date: string;
  customer: { phone: string; name: string };
  payment: WalkInPayment;
  onPaymentChange: (payment: WalkInPayment) => void;
  onBooked: (booking: Booking) => void;
};

export function PayStep({ time, minutes, date, customer, payment, ...on }: PayProps) {
  const { slot, resource, venue } = time;
  const book = useBookWalkIn(resource.id, date, on.onBooked);
  const forgetFreeTimes = useForgetFreeTimes();
  const refused = book.error instanceof ApiError ? book.error : undefined;

  const submit = () =>
    book.mutateAsync(
      {
        body: {
          resourceId: resource.id,
          startsAt: slot.startsAt,
          slots: minutes / resource.slotMinutes,
          walkIn: { customerName: customer.name, customerPhone: customer.phone, payment },
        },
      },
      { onError: () => void forgetFreeTimes() },
    );

  return (
    <Form className="grid gap-5">
      <SlotCard
        resource={resource}
        startsAt={slot.startsAt}
        endsAt={slot.endsAt}
        timeZone={venue.timeZone}
        price={slot.price}
      />
      <PaymentChoice payment={payment} onChange={on.onPaymentChange} price={slot.price} hideLabel />
      {refused && (
        <Alert status="danger" role="alert" className="animate-tt-rise">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{refused.message}</Alert.Title>
          </Alert.Content>
        </Alert>
      )}
      <LoadingButton
        type="submit"
        icon={CalendarCheck}
        onPress={submit}
        className="justify-self-start"
      >
        {m.submit}
      </LoadingButton>
    </Form>
  );
}
