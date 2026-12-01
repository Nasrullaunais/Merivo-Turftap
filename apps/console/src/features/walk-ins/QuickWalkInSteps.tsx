import { Alert, Button, Form, Skeleton } from "@heroui/react";
import { Link } from "@tanstack/react-router";
import type { ResourceType, WalkInPayment } from "@turftap/contract";
import type { Booking, Resource, Venue } from "@turftap/contract/client";
import { ApiError } from "@turftap/ui";
import { ArrowRight, CalendarCheck, CalendarDays, CalendarX2, ChevronDown } from "lucide-react";
import { type FormEvent, useState } from "react";

import { Collapse } from "../../components/Collapse";
import { LoadingButton } from "../../components/LoadingButton";
import { sweepIndex } from "../../components/look";
import { TYPE_ICONS } from "../../components/resourceLook";
import { TopicTile } from "../../components/TopicTile";
import resourceText from "../../i18n/en/resources";
import m from "../../i18n/en/walkIns";
import { useCustomerByPhone } from "../../lib/customers/useCustomerByPhone";
import { CustomerFields } from "./CustomerFields";
import { PaymentChoice } from "./PaymentChoice";
import { SlotCard } from "./SlotCard";
import { useBookWalkIn, useForgetFreeTimes, useFreeTimes } from "./useWalkIn";
import type { FreeTime } from "./walkInChoices";

/** How many of the soonest free times show before "Later times". */
const SOONEST_SHOWN = 9;

const PRESS =
  "cursor-pointer outline-none select-none tt-t1 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-1 active:scale-[0.98]";
const TILE = `${PRESS} rounded-xl border border-[var(--tt-line)] bg-[var(--tt-panel)] hover:border-accent hover:bg-accent-soft aria-pressed:border-accent aria-pressed:bg-accent-soft`;
const PILL = `${PRESS} inline-flex h-10 items-center rounded-full border border-[var(--tt-line)] bg-[var(--tt-field)] px-4 text-sm font-medium hover:bg-[var(--tt-hover)] aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-soft-foreground`;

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
          className={`${TILE} group flex items-center gap-3 p-3 text-start font-medium text-foreground sm:flex-col sm:items-start`}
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
          className={`${PILL} text-foreground`}
        >
          {m.length(minutes)}
        </button>
      ))}
    </div>
  );
}

type TimeProps = Choosing<FreeTime> & {
  type: ResourceType;
  minutes: number;
  lengths: number[];
  today: string;
  resources: Resource[];
  venues: Venue[];
  onLength: (minutes: number) => void;
};

export function TimeStep(props: TimeProps) {
  const { type, minutes, lengths, today, resources, venues, picked, onPick, onLength } = props;
  const times = useFreeTimes({ type, minutes, date: today, resources, venues });
  const [isLaterOpen, setLaterOpen] = useState(false);

  if (!times)
    return (
      <div role="status" aria-label={m.loadingTimes} className="grid grid-cols-3 gap-2">
        {Array.from({ length: SOONEST_SHOWN }, (_, index) => (
          <Skeleton key={index} className="h-16 rounded-xl" />
        ))}
      </div>
    );
  if (times.length === 0)
    return (
      <NothingFree
        minutes={minutes}
        shorter={lengths.filter((length) => length < minutes)}
        venueId={venues.length === 1 ? venues[0]!.id : undefined}
        onLength={onLength}
      />
    );

  const atManyVenues = new Set(resources.map((resource) => resource.venueId)).size > 1;
  const grid = (shown: FreeTime[]) => (
    <ul className="grid grid-cols-3 gap-2 tt-sweep">
      {shown.map((time, index) => (
        <li key={`${time.slot.startsAt}-${time.resource.id}`} style={sweepIndex(index)}>
          <TimeChoice
            time={time}
            withVenue={atManyVenues}
            isPicked={
              picked?.slot.startsAt === time.slot.startsAt &&
              picked.resource.id === time.resource.id
            }
            onPick={() => onPick(time)}
          />
        </li>
      ))}
    </ul>
  );
  const later = times.slice(SOONEST_SHOWN);
  return (
    <div className="grid">
      {grid(times.slice(0, SOONEST_SHOWN))}
      {later.length > 0 && (
        <>
          <button
            type="button"
            aria-expanded={isLaterOpen}
            onClick={() => setLaterOpen(!isLaterOpen)}
            className={`${PRESS} group mt-2 inline-flex h-10 items-center gap-1.5 justify-self-start rounded-lg px-2 text-sm font-medium text-accent hover:bg-accent-soft hover:text-accent-soft-foreground`}
          >
            {m.laterTimes}
            <ChevronDown
              aria-hidden
              size={16}
              className="transition-transform duration-(--tt-dur-3) group-aria-expanded:rotate-180"
            />
          </button>
          <Collapse isOpen={isLaterOpen}>
            <div className="p-1 pt-2">{grid(later)}</div>
          </Collapse>
        </>
      )}
    </div>
  );
}

type TimeChoiceProps = {
  time: FreeTime;
  withVenue: boolean;
  isPicked: boolean;
  onPick: () => void;
};

function TimeChoice({ time, withVenue, isPicked, onPick }: TimeChoiceProps) {
  return (
    <button
      type="button"
      aria-pressed={isPicked}
      onClick={onPick}
      className={`${TILE} grid h-full w-full content-start gap-0.5 px-3 py-2.5 text-start`}
    >
      <span className="text-lg font-semibold text-foreground tabular-nums">
        {m.clock(time.slot.startsAt, time.venue.timeZone)}
      </span>{" "}
      <span className="line-clamp-2 text-xs text-muted">{time.resource.name}</span>
      {withVenue && (
        <>
          {" "}
          <span className="line-clamp-2 text-xs text-muted">{time.venue.name}</span>
        </>
      )}
    </button>
  );
}

type NothingFreeProps = {
  minutes: number;
  shorter: number[];
  venueId: number | undefined;
  onLength: (minutes: number) => void;
};

/** TOD-02: nothing free today for that length, so a shorter one is offered. */
function NothingFree({ minutes, shorter, venueId, onLength }: NothingFreeProps) {
  return (
    <div className="grid animate-tt-rise justify-items-start gap-3 rounded-2xl border border-[var(--tt-line)] p-4">
      <p className="flex items-center gap-3 font-medium">
        <TopicTile hue="plain" icon={CalendarX2} size={32} />
        {m.nothingFree(minutes)}
      </p>
      {shorter.length > 0 ? (
        <div role="group" aria-label={m.shorter} className="flex flex-wrap gap-2">
          {shorter.map((length) => (
            <button key={length} type="button" onClick={() => onLength(length)} className={PILL}>
              {m.length(length)}
            </button>
          ))}
        </div>
      ) : (
        <Link
          to="/calendar"
          search={venueId === undefined ? {} : { venue: venueId }}
          className={`${PILL} gap-2`}
        >
          <CalendarDays aria-hidden size={16} />
          {m.openCalendar}
        </Link>
      )}
    </div>
  );
}

type WhoProps = {
  phone: string;
  onPhoneChange: (phone: string) => void;
  typedName: string;
  onTypedNameChange: (name: string) => void;
  onAnswer: (customer: { phone: string; name: string }) => void;
};

export function WhoStep({ onAnswer, ...fields }: WhoProps) {
  const { data: customer } = useCustomerByPhone(fields.phone);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onAnswer({ phone: fields.phone, name: customer?.name ?? fields.typedName.trim() });
  };
  return (
    <Form className="grid gap-5" onSubmit={submit}>
      <CustomerFields {...fields} customer={customer} />
      <Button type="submit" className="justify-self-start">
        {m.next}
        <ArrowRight aria-hidden size={16} />
      </Button>
    </Form>
  );
}

type PayProps = {
  time: FreeTime;
  minutes: number;
  today: string;
  customer: { phone: string; name: string };
  payment: WalkInPayment;
  onPaymentChange: (payment: WalkInPayment) => void;
  onBooked: (booking: Booking) => void;
};

export function PayStep({ time, minutes, today, customer, payment, ...on }: PayProps) {
  const { slot, resource, venue } = time;
  const book = useBookWalkIn(resource.id, today, on.onBooked);
  const forgetFreeTimes = useForgetFreeTimes();
  const refused = book.error instanceof ApiError ? book.error : undefined;

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    book.mutate(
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
  };

  return (
    <Form className="grid gap-5" onSubmit={submit}>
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
        isPending={book.isPending}
        className="justify-self-start"
      >
        {m.submit}
      </LoadingButton>
    </Form>
  );
}
