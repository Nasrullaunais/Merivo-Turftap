import { Alert, Button, Form, Input, Label, TextField } from "@heroui/react";
import { phoneShown } from "@turftap/contract";
import { addDays, onVenueClock, weekdayOf } from "@turftap/ui";
import { CalendarSearch } from "lucide-react";
import { type FormEvent, useState } from "react";

import { LoadingButton } from "../../components/LoadingButton";
import { sweepIndex } from "../../components/look";
import dates from "../../i18n/en/dates";
import m from "../../i18n/en/closedDates";
import { type AffectedBooking, useCloseDate } from "./useChangeClosedDates";
import {
  today,
  useClosedDates,
  useOpeningDays,
  useResourceNames,
  useVenueTimeZone,
} from "./useClosedDates";

const DAYS_SHOWN = 14;

type Props = { venueId: number; onClosed: () => void };

/** VEN-02. `onClosed` folds the form away; the date lands in the list above it. */
export function CloseDateForm({ venueId, onClosed }: Props) {
  const timeZone = useVenueTimeZone(venueId);
  return timeZone ? <CloseForm venueId={venueId} timeZone={timeZone} onClosed={onClosed} /> : null;
}

function CloseForm({ venueId, timeZone, onClosed }: Props & { timeZone: string }) {
  const closeDate = useCloseDate();
  const [date, setDate] = useState("");
  const [reason, setReason] = useState("");
  const [affected, setAffected] = useState<AffectedBooking[]>([]);

  const close = (confirmed: boolean) =>
    closeDate.mutate(
      { venueId, date, reason: reason.trim() || null, timeZone, confirmed },
      {
        onSuccess: (result) => {
          setAffected(result.affected);
          if (!result.closed) return;
          setDate("");
          setReason("");
          onClosed();
        },
      },
    );

  const [isMissing, setMissing] = useState(0);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    // No date picked yet: the day strip shakes instead of a sentence explaining it.
    if (!date) return setMissing((count) => count + 1);
    close(false);
  };

  const edit = (set: (value: string) => void) => (value: string) => {
    set(value);
    setAffected([]);
  };

  return (
    <Form className="grid gap-5" onSubmit={submit}>
      <DayPicker
        key={isMissing}
        venueId={venueId}
        timeZone={timeZone}
        picked={date}
        onPick={edit(setDate)}
        shake={isMissing > 0}
      />
      <div className="grid gap-2">
        <TextField name="reason" value={reason} onChange={edit(setReason)}>
          <Label>{m.reasonLabel}</Label>
          <Input placeholder="Vesak Poya" />
        </TextField>
        <div role="group" aria-label={m.reasonsLabel} className="flex flex-wrap gap-1.5">
          {m.reasons.map((ready) => (
            <button
              key={ready}
              type="button"
              aria-pressed={reason === ready}
              onClick={() => edit(setReason)(ready)}
              className="inline-flex h-8 cursor-pointer pointer-coarse:h-11 pointer-coarse:px-4 items-center rounded-full border border-[var(--tt-line)] bg-[var(--tt-field)] px-3 text-xs font-medium outline-none tt-t1 hover:bg-[var(--tt-hover)] focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.97] aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-soft-foreground"
            >
              {ready}
            </button>
          ))}
        </div>
      </div>
      {affected.length > 0 ? (
        <AffectedBookings
          venueId={venueId}
          date={date}
          timeZone={timeZone}
          bookings={affected}
          isClosing={closeDate.isPending}
          onConfirm={() => close(true)}
          onBack={() => setAffected([])}
        />
      ) : (
        <LoadingButton type="submit" isPending={closeDate.isPending} className="justify-self-start">
          {m.submit}
        </LoadingButton>
      )}
    </Form>
  );
}

type DayPickerProps = {
  venueId: number;
  timeZone: string;
  picked: string;
  onPick: (date: string) => void;
  shake: boolean;
};

/** The next two weeks as day tiles, one press each; any later day comes from the date field. */
function DayPicker({ venueId, timeZone, picked, onPick, shake }: DayPickerProps) {
  const [now] = useState(() => new Date());
  const first = onVenueClock(now, timeZone).date;
  const openDays = useOpeningDays(venueId);
  const { data: closed } = useClosedDates(venueId);
  const days = Array.from({ length: DAYS_SHOWN }, (_, index) => addDays(first, index));
  const isLater = !!picked && !days.includes(picked);
  return (
    <fieldset className={`grid gap-2 ${shake ? "animate-tt-nudge" : ""}`}>
      <legend className="mb-2 text-sm font-medium">{m.dateLabel}</legend>
      <ul
        aria-label={m.soonLabel}
        className="-mx-1 flex snap-x gap-1.5 overflow-x-auto px-1 pt-0.5 pb-2 tt-sweep [scrollbar-width:thin]"
      >
        {days.map((date, index) => {
          const isClosed = closed?.some((day) => day.date === date) ?? false;
          const isShut = openDays ? !openDays.has(weekdayOf(date)) : false;
          return (
            <li key={date} style={sweepIndex(index)} className="snap-start">
              <button
                type="button"
                aria-pressed={date === picked}
                aria-label={`${m.day(date)}${isClosed ? `, ${m.alreadyClosed}` : isShut ? `, ${m.notOpen}` : ""}`}
                disabled={isClosed}
                onClick={() => onPick(date)}
                className={`grid h-[4.25rem] w-14 cursor-pointer place-content-center justify-items-center gap-0.5 rounded-xl border text-center outline-none tt-t1 focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-foreground aria-pressed:shadow-[0_6px_14px_-6px_var(--accent)] ${isShut || isClosed ? "tt-striped tt-tone-off border-[var(--tt-line)] bg-[var(--tt-field)]" : "border-[var(--tt-line)] bg-[var(--tt-panel)] hover:border-accent hover:bg-accent-soft"}`}
              >
                <span aria-hidden className="text-[0.7rem] leading-none font-medium opacity-75">
                  {index === 0 ? m.today : dates.weekday(date)}
                </span>
                <span aria-hidden className="text-xl leading-tight font-semibold tabular-nums">
                  {dates.day(date)}
                </span>
                <span aria-hidden className="text-[0.65rem] leading-none opacity-70">
                  {isClosed ? m.alreadyClosed : dates.month(date)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <TextField
        name="date"
        type="date"
        value={isLater ? picked : ""}
        onChange={onPick}
        className="sm:max-w-56"
      >
        <Label className="inline-flex items-center gap-1.5">
          <CalendarSearch aria-hidden size={14} className="text-muted" />
          {m.anotherDate}
        </Label>
        <Input min={today()} className={isLater ? "border-accent bg-accent-soft" : ""} />
      </TextField>
    </fieldset>
  );
}

type AffectedBookingsProps = {
  venueId: number;
  date: string;
  timeZone: string;
  bookings: AffectedBooking[];
  isClosing: boolean;
  onConfirm: () => void;
  onBack: () => void;
};

function AffectedBookings(props: AffectedBookingsProps) {
  const resourceNames = useResourceNames(props.venueId);
  return (
    <Alert status="warning">
      <Alert.Indicator />
      <Alert.Content className="grid gap-3">
        <Alert.Title>{m.affectedTitle(props.bookings.length, m.day(props.date))}</Alert.Title>
        <Alert.Description>{m.affectedHint}</Alert.Description>
        <ul className="grid divide-y divide-separator" aria-label={m.affectedListLabel}>
          {props.bookings.map((booking) => (
            <li key={booking.id} className="flex flex-wrap gap-x-3 py-2">
              <span className="font-medium">
                {m.bookingTime(booking.startsAt, booking.endsAt, props.timeZone)}
              </span>
              <span>{resourceNames?.get(booking.resourceId)}</span>
              <span>{booking.customerName}</span>
              <a className="underline" href={`tel:${booking.customerPhone}`}>
                {phoneShown(booking.customerPhone)}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <LoadingButton variant="danger" isPending={props.isClosing} onPress={props.onConfirm}>
            {m.closeAnyway}
          </LoadingButton>
          <Button variant="secondary" onPress={props.onBack}>
            {m.goBack}
          </Button>
        </div>
      </Alert.Content>
    </Alert>
  );
}
