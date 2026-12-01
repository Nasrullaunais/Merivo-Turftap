import { Alert, Button, Form, Skeleton } from "@heroui/react";
import type { ResourceType, WalkInPayment } from "@turftap/contract";
import type { Booking, Resource, Venue } from "@turftap/contract/client";
import { addDays, ApiError } from "@turftap/ui";
import { ArrowRight, CalendarCheck, CalendarDays, CalendarX2, ChevronDown } from "lucide-react";
import { type FormEvent, useState } from "react";

import { Collapse } from "../../components/Collapse";
import { LoadingButton } from "../../components/LoadingButton";
import { sweepIndex } from "../../components/look";
import { TYPE_ICONS } from "../../components/resourceLook";
import { TopicTile } from "../../components/TopicTile";
import resourceText from "../../i18n/en/resources";
import m from "../../i18n/en/walkIns";
import { CustomerPicker } from "../../components/CustomerPicker";
import { useCustomerPick, type Who } from "../../lib/customers/useCustomerPick";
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
  date: string;
  today: string;
  onOtherDay: () => void;
  resources: Resource[];
  venues: Venue[];
  onLength: (minutes: number) => void;
};

export function TimeStep(props: TimeProps) {
  const { type, minutes, lengths, date, resources, venues, picked, onPick, onLength } = props;
  const times = useFreeTimes({ type, minutes, date, resources, venues });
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
        when={date === props.today ? undefined : date}
        shorter={lengths.filter((length) => length < minutes)}
        onLength={onLength}
        onOtherDay={props.onOtherDay}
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
      <button
        type="button"
        onClick={props.onOtherDay}
        className={`${PRESS} mt-1 inline-flex h-10 items-center gap-1.5 justify-self-start rounded-lg px-2 text-sm font-medium text-accent hover:bg-accent-soft hover:text-accent-soft-foreground`}
      >
        <CalendarDays aria-hidden size={16} />
        {m.otherDay}
      </button>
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
  /** The day asked about, when it isn't today. */
  when: string | undefined;
  shorter: number[];
  onLength: (minutes: number) => void;
  onOtherDay: () => void;
};

/** TOD-02: nothing free that day for that length, so a shorter one or another day is offered. */
function NothingFree({ minutes, when, shorter, onLength, onOtherDay }: NothingFreeProps) {
  return (
    <div className="grid animate-tt-rise justify-items-start gap-3 rounded-2xl border border-[var(--tt-line)] p-4">
      <p className="flex items-center gap-3 font-medium">
        <TopicTile hue="plain" icon={CalendarX2} size={32} />
        {m.nothingFree(minutes, when)}
      </p>
      <div className="flex flex-wrap gap-2">
        {shorter.length > 0 && (
          <div role="group" aria-label={m.shorter} className="flex flex-wrap gap-2">
            {shorter.map((length) => (
              <button key={length} type="button" onClick={() => onLength(length)} className={PILL}>
                {m.length(length)}
              </button>
            ))}
          </div>
        )}
        <button type="button" onClick={onOtherDay} className={`${PILL} gap-2`}>
          <CalendarDays aria-hidden size={16} />
          {m.otherDay}
        </button>
      </div>
    </div>
  );
}

/** How many days ahead a booking can be picked for, today included. */
const DAYS_OFFERED = 14;

export function DayStep({ today, picked, onPick }: Choosing<string> & { today: string }) {
  return (
    <ul className="grid grid-cols-4 gap-2 tt-sweep sm:grid-cols-7">
      {Array.from({ length: DAYS_OFFERED }, (_, index) => {
        const day = addDays(today, index);
        return (
          <li key={day} style={sweepIndex(index)}>
            <button
              type="button"
              aria-pressed={day === picked}
              aria-label={m.dayChoice(day, today)}
              onClick={() => onPick(day)}
              className={`${TILE} grid w-full justify-items-center gap-0.5 px-1 py-2`}
            >
              <span aria-hidden className="text-xs text-muted">
                {m.dayWord(day, today)}
              </span>
              <span aria-hidden className="text-lg font-semibold text-foreground tabular-nums">
                {m.dayNumber(day)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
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
