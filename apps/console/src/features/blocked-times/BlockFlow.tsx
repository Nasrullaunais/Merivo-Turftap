import { Alert, Input, Label, TextField } from "@heroui/react";
import { localTimeAt } from "@turftap/contract";
import type { BlockedTime, Booking, Venue } from "@turftap/contract/client";
import { addDays, ApiError, daysFrom, onVenueClock } from "@turftap/ui";
import { Ban, CalendarDays, CalendarSearch, Clock, MessageSquareText } from "lucide-react";
import { useState } from "react";

import { Avatar } from "../../components/Avatar";
import { BOOKING_TONES } from "../../components/bookingLook";
import { DateStub } from "../../components/DateStub";
import { LoadingButton } from "../../components/LoadingButton";
import { sweepIndex, TONE_COLOUR } from "../../components/look";
import { NextForm } from "../../components/NextForm";
import { ChoicePills, PILL } from "../../components/Pills";
import { type FlowStep, StepFlow } from "../../components/StepFlow";
import { TimeTrack } from "../../components/TimeTrack";
import { hourMarks, trackPercent } from "../../components/trackPercent";
import dates from "../../i18n/en/dates";
import m from "../../i18n/en/blockedTimes";
import { useResourceVenue } from "../../lib/resources/useResourceVenue";
import {
  instantAt,
  MINUTES_PER_DAY,
  openSpan,
  overlapping,
  partsOn,
  type Span,
} from "./blockModel";
import { useBlockedTimes, useClosedDays, useHeldBookings } from "./useBlockedTimes";
import { useBlockTime } from "./useChangeBlockedTimes";

type Step = "day" | "time" | "reason";
type Length = "hours" | "day" | "days";

const DAYS_SHOWN = 14;
const MINUTES_PER_HOUR = 60;
const MS_PER_MINUTE = 60_000;
const FIRST_GUESS_MINUTES = 2 * MINUTES_PER_HOUR;
const NOON = 12 * MINUTES_PER_HOUR;
const EVENING = 17 * MINUTES_PER_HOUR;

type Props = {
  resourceId: number;
  /** A day pressed on the two-week view: the flow starts at the time question. */
  date?: string;
  onBlocked: () => void;
};

/** VEN-07: a Blocked Time one question at a time, with the day's bookings in view so it never clashes. */
export function BlockFlow({ resourceId, date, onBlocked }: Props) {
  const { resource, venue } = useResourceVenue(resourceId);
  const { data: blocks } = useBlockedTimes(resourceId);
  if (!resource || !venue || !blocks) return null;
  return (
    <Flow
      resourceId={resourceId}
      step={resource.startIntervalMinutes}
      venue={venue}
      blocks={blocks}
      firstDate={date}
      onBlocked={onBlocked}
    />
  );
}

type FlowProps = {
  resourceId: number;
  step: number;
  venue: Venue;
  blocks: BlockedTime[];
  firstDate?: string;
  onBlocked: () => void;
};

function Flow({ resourceId, step: interval, venue, blocks, firstDate, onBlocked }: FlowProps) {
  const timeZone = venue.timeZone;
  const [now] = useState(() => new Date());
  const today = onVenueClock(now, timeZone);
  const blockTime = useBlockTime();
  const refused = blockTime.error instanceof ApiError ? blockTime.error : undefined;

  /** A first guess at the hours: two hours from opening, or from the next start today. */
  const guess = (day: string): Span => {
    const open = openSpan(venue.openingHours, day) ?? { from: 0, to: MINUTES_PER_DAY };
    const soonest = day === today.date ? Math.ceil(today.minute / interval) * interval : open.from;
    const from = Math.min(Math.max(open.from, soonest), open.to - interval);
    return { from, to: Math.min(from + FIRST_GUESS_MINUTES, open.to) };
  };

  const [step, setStep] = useState<Step>(firstDate ? "time" : "day");
  const [date, setDate] = useState(firstDate ?? "");
  const [length, setLength] = useState<Length>("hours");
  const [hours, setHours] = useState<Span>(() =>
    firstDate ? guess(firstDate) : { from: 0, to: 0 },
  );
  const [lastDate, setLastDate] = useState(firstDate ? addDays(firstDate, 1) : "");
  const [reason, setReason] = useState("");
  const [isOtherReason, setOtherReason] = useState(false);
  const [done, setDone] = useState<Set<Step>>(new Set(firstDate ? ["day"] : []));

  const open = (date && openSpan(venue.openingHours, date)) || { from: 0, to: MINUTES_PER_DAY };
  const lastOpen = (lastDate && openSpan(venue.openingHours, lastDate)) || {
    from: 0,
    to: MINUTES_PER_DAY,
  };
  const chosen = !date
    ? { from: now, to: now }
    : length === "hours"
      ? { from: instantAt(date, hours.from, timeZone), to: instantAt(date, hours.to, timeZone) }
      : length === "day"
        ? { from: instantAt(date, open.from, timeZone), to: instantAt(date, open.to, timeZone) }
        : {
            from: instantAt(date, open.from, timeZone),
            to: instantAt(lastDate, lastOpen.to, timeZone),
          };
  const lookedAt = date
    ? {
        from: instantAt(date, 0, timeZone),
        to: instantAt(length === "days" ? lastDate : date, MINUTES_PER_DAY, timeZone),
      }
    : undefined;
  const { data: bookings } = useHeldBookings(resourceId, lookedAt);
  const clashes = date ? overlapping(bookings ?? [], chosen.from, chosen.to) : [];
  const blockClashes = date ? overlapping(blocks, chosen.from, chosen.to) : [];
  const isPast = chosen.to.getTime() <= now.getTime();
  const isFree = clashes.length === 0 && blockClashes.length === 0 && !isPast;

  const pickDay = (day: string) => {
    setDate(day);
    setHours(guess(day));
    if (!lastDate || lastDate <= day) setLastDate(addDays(day, 1));
    setDone((steps) => new Set(steps).add("day"));
    setStep("time");
  };
  const submit = () =>
    blockTime.mutate(
      {
        body: {
          resourceId,
          startsAt: chosen.from.toISOString(),
          endsAt: chosen.to.toISOString(),
          reason: reason.trim() || null,
        },
      },
      { onSuccess: onBlocked },
    );

  const timeLabel = !date
    ? ""
    : length === "days"
      ? m.flow.dayRange(date, lastDate)
      : m.hours(chosen.from.toISOString(), chosen.to.toISOString(), timeZone);
  const steps: FlowStep<Step>[] = [
    {
      key: "day",
      title: m.flow.steps.day,
      answer:
        done.has("day") && date
          ? { id: date, icon: CalendarDays, label: m.shortDate(date) }
          : undefined,
      body: () => (
        <DayPicker
          venue={venue}
          today={today.date}
          blocks={blocks}
          picked={date}
          onPick={pickDay}
        />
      ),
    },
    {
      key: "time",
      title: m.flow.steps.time,
      answer: done.has("time") ? { id: timeLabel, icon: Clock, label: timeLabel } : undefined,
      body: () => (
        <NextForm
          isValid={isFree}
          onTried={() => undefined}
          onNext={() => {
            setDone((steps) => new Set(steps).add("time"));
            setStep("reason");
          }}
        >
          <ChoicePills
            name="length"
            label={m.flow.howLong}
            hideLabel
            value={length}
            onChange={setLength}
            choices={(["hours", "day", "days"] as const).map((value) => ({
              value,
              label: m.flow.lengths[value],
            }))}
          />
          <div key={length} className="grid animate-tt-rise gap-4">
            {length === "days" && (
              <LastDayPicker venue={venue} first={date} picked={lastDate} onPick={setLastDate} />
            )}
            <Readout
              main={timeLabel}
              extra={
                length === "days"
                  ? m.days(daysFrom(date, lastDate) + 1)
                  : m.length((chosen.to.getTime() - chosen.from.getTime()) / MS_PER_MINUTE)
              }
            />
            {length !== "days" && (
              <DayTrack
                open={open}
                step={interval}
                value={length === "hours" ? hours : open}
                isFixed={length === "day"}
                onChange={setHours}
                bookings={partsOn(bookings ?? [], date, timeZone)}
                blocks={partsOn(blocks, date, timeZone)}
                hasClash={!isFree}
              />
            )}
            <Problems
              bookings={clashes}
              blocks={blockClashes}
              isPast={isPast}
              timeZone={timeZone}
            />
          </div>
        </NextForm>
      ),
    },
    {
      key: "reason",
      title: m.flow.steps.reason,
      body: () => (
        <div className="grid gap-5">
          <div className="flex items-center gap-3 rounded-2xl border border-[var(--tt-line)] bg-[color-mix(in_oklab,var(--tt-hue-plain)_6%,var(--tt-panel))] p-3 tt-striped tt-tone-off">
            <DateStub
              date={date}
              label={m.window(chosen.from.toISOString(), chosen.to.toISOString(), timeZone)}
            />
            <span aria-hidden className="grid">
              <span className="text-lg font-semibold text-foreground tabular-nums">
                {timeLabel}
              </span>
              {reason.trim() && <span className="text-sm text-muted">{reason.trim()}</span>}
            </span>
          </div>
          <div className="grid gap-2">
            <div role="group" aria-label={m.flow.reasonsLabel} className="flex flex-wrap gap-1.5">
              {m.flow.reasons.map((ready) => (
                <button
                  key={ready}
                  type="button"
                  aria-pressed={!isOtherReason && reason === ready}
                  onClick={() => {
                    setOtherReason(false);
                    setReason(reason === ready ? "" : ready);
                  }}
                  className={`${PILL} pointer-coarse:h-11 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-soft-foreground active:scale-[0.97]`}
                >
                  {ready}
                </button>
              ))}
              <button
                type="button"
                aria-pressed={isOtherReason}
                onClick={() => {
                  setOtherReason(true);
                  setReason("");
                }}
                className={`${PILL} border-dashed pointer-coarse:h-11 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-soft-foreground active:scale-[0.97]`}
              >
                {m.flow.otherReason}
              </button>
            </div>
            {isOtherReason && (
              <TextField
                name="reason"
                autoFocus
                value={reason}
                onChange={setReason}
                className="animate-tt-rise sm:max-w-80"
              >
                <Label className="inline-flex items-center gap-1.5">
                  <MessageSquareText aria-hidden size={14} className="text-muted" />
                  {m.flow.reasonLabel}
                </Label>
                <Input />
              </TextField>
            )}
          </div>
          {refused && (
            <Alert status="danger" role="alert" className="animate-tt-rise">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>{refused.message}</Alert.Title>
                {refused.fieldErrors.map(({ field, message }) => (
                  <Alert.Description key={field}>{message}</Alert.Description>
                ))}
              </Alert.Content>
            </Alert>
          )}
          <LoadingButton
            icon={Ban}
            isPending={blockTime.isPending}
            onPress={submit}
            className="justify-self-start"
          >
            {m.flow.submit}
          </LoadingButton>
        </div>
      ),
    },
  ];

  return (
    <StepFlow
      steps={steps}
      current={step}
      onGo={setStep}
      answersLabel={m.flow.answers}
      changeLabel={m.flow.change}
    />
  );
}

const TILE =
  "grid h-[4.25rem] w-full cursor-pointer place-content-center justify-items-center gap-0.5 rounded-xl border text-center outline-none tt-t1 focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50 aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-accent-foreground aria-pressed:shadow-[0_6px_14px_-6px_var(--accent)]";

type DayPickerProps = {
  venue: Venue;
  today: string;
  blocks: BlockedTime[];
  picked: string;
  onPick: (date: string) => void;
};

/** The next two weeks as day tiles, one press each; days the venue is shut can't be picked. */
function DayPicker({ venue, today, blocks, picked, onPick }: DayPickerProps) {
  const { data: closedDays } = useClosedDays(venue.id, today);
  const days = Array.from({ length: DAYS_SHOWN }, (_, index) => addDays(today, index));
  const isLater = !!picked && !days.includes(picked);
  return (
    <div className="grid gap-4">
      <ul aria-label={m.flow.daysLabel} className="grid grid-cols-7 gap-1.5 tt-sweep">
        {days.map((date, index) => {
          const isShut = closedDays?.has(date) || !openSpan(venue.openingHours, date);
          const hasBlock = partsOn(blocks, date, venue.timeZone).length > 0;
          return (
            <li key={date} style={sweepIndex(index)}>
              <button
                type="button"
                aria-pressed={date === picked}
                aria-label={`${m.shortDate(date)}${isShut ? `, ${m.flow.closed}` : hasBlock ? `, ${m.flow.hasBlock}` : ""}`}
                disabled={isShut}
                onClick={() => onPick(date)}
                className={`${TILE} ${isShut ? "border-[var(--tt-line)] bg-[var(--tt-field)] tt-striped tt-tone-off" : "border-[var(--tt-line)] bg-[var(--tt-panel)] hover:border-accent hover:bg-accent-soft"}`}
              >
                <span aria-hidden className="text-[0.7rem] leading-none font-medium opacity-75">
                  {index === 0 ? m.flow.today : dates.weekday(date)}
                </span>
                <span aria-hidden className="text-xl leading-tight font-semibold tabular-nums">
                  {dates.day(date)}
                </span>
                <span aria-hidden className="flex h-2 items-center">
                  {hasBlock ? (
                    <span className="size-1.5 rounded-full bg-current opacity-60" />
                  ) : (
                    <span className="text-[0.65rem] leading-none opacity-70">
                      {dates.month(date)}
                    </span>
                  )}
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
        onChange={(value) => value && onPick(value)}
        className="sm:max-w-56"
      >
        <Label className="inline-flex items-center gap-1.5">
          <CalendarSearch aria-hidden size={14} className="text-muted" />
          {m.flow.anotherDate}
        </Label>
        <Input min={today} className={isLater ? "border-accent bg-accent-soft" : ""} />
      </TextField>
    </div>
  );
}

const LAST_DAYS_SHOWN = 13;

function LastDayPicker({
  venue,
  first,
  picked,
  onPick,
}: {
  venue: Venue;
  first: string;
  picked: string;
  onPick: (date: string) => void;
}) {
  const days = Array.from({ length: LAST_DAYS_SHOWN }, (_, index) => addDays(first, index + 1));
  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-medium">{m.flow.lastDayLabel}</legend>
      <ul className="grid grid-cols-7 gap-1.5">
        {days.map((date) => {
          const isShut = !openSpan(venue.openingHours, date);
          const isInside = date < picked;
          return (
            <li key={date}>
              <button
                type="button"
                aria-pressed={date === picked}
                aria-label={m.shortDate(date)}
                onClick={() => onPick(date)}
                className={`${TILE} h-14! ${isInside ? "border-transparent bg-[color-mix(in_oklab,var(--accent)_14%,var(--tt-panel))]" : isShut ? "border-[var(--tt-line)] bg-[var(--tt-field)] tt-striped tt-tone-off" : "border-[var(--tt-line)] bg-[var(--tt-panel)] hover:border-accent hover:bg-accent-soft"}`}
              >
                <span aria-hidden className="text-[0.7rem] leading-none font-medium opacity-75">
                  {dates.weekday(date)}
                </span>
                <span aria-hidden className="text-lg leading-tight font-semibold tabular-nums">
                  {dates.day(date)}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </fieldset>
  );
}

function Readout({ main, extra }: { main: string; extra: string }) {
  return (
    <p aria-live="polite" className="flex flex-wrap items-baseline gap-x-2">
      <span className="text-2xl font-semibold tracking-tight text-foreground tabular-nums">
        {main}
      </span>
      <span className="text-sm text-muted tabular-nums">{extra}</span>
    </p>
  );
}

type Part<T> = Span & { item: T };

type TrackProps = {
  open: Span;
  step: number;
  value: Span;
  isFixed: boolean;
  onChange: (span: Span) => void;
  bookings: Part<Booking>[];
  blocks: Part<BlockedTime>[];
  hasClash: boolean;
};

/** The day from opening to closing, its bookings in their state's colour behind the picked hours. */
function DayTrack({
  open,
  step,
  value,
  isFixed,
  onChange,
  bookings,
  blocks,
  hasClash,
}: TrackProps) {
  const at = (minute: number) => trackPercent(minute, open.from, open.to);
  const presets = (
    [
      ["morning", open.from, NOON],
      ["afternoon", NOON, EVENING],
      ["evening", EVENING, open.to],
    ] as const
  )
    .map(([key, from, to]) => ({ key, from: Math.max(from, open.from), to: Math.min(to, open.to) }))
    .filter((preset) => preset.to > preset.from);
  const behind = [
    ...blocks.map((part) => (
      <span
        key={`block-${part.item.id}`}
        className="absolute inset-y-0 bg-[color-mix(in_oklab,var(--tt-hue-plain)_45%,var(--tt-panel))] tt-striped tt-tone-off"
        style={{ left: at(part.from), right: `calc(100% - ${at(part.to)})` }}
      />
    )),
    ...bookings.map((part) => (
      <span
        key={`booking-${part.item.id}`}
        className="absolute inset-y-0"
        style={{
          left: at(part.from),
          right: `calc(100% - ${at(part.to)})`,
          background: `color-mix(in oklab, ${TONE_COLOUR[BOOKING_TONES[part.item.status]]} 55%, var(--tt-panel))`,
        }}
      />
    )),
  ];
  return (
    <div className="grid gap-3">
      {!isFixed && (
        <div role="group" aria-label={m.flow.presetsLabel} className="flex flex-wrap gap-1.5">
          {presets.map((preset) => {
            const isOn = preset.from === value.from && preset.to === value.to;
            return (
              <button
                key={preset.key}
                type="button"
                aria-pressed={isOn}
                onClick={() => onChange(preset)}
                className={`${PILL} h-auto! flex-col items-start gap-0! py-1.5 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-soft-foreground active:scale-[0.97]`}
              >
                <span>{m.flow.presets[preset.key]}</span>
                <span className="text-xs font-normal tabular-nums opacity-75">
                  {localTimeAt(preset.from)}–{localTimeAt(preset.to)}
                </span>
              </button>
            );
          })}
        </div>
      )}
      <div className="rounded-2xl border border-[var(--tt-line)] bg-[var(--tt-panel)] px-3 pt-1 pb-2">
        {isFixed ? (
          <div aria-hidden className="grid gap-1 py-3">
            <span className="relative h-3 overflow-hidden rounded-full bg-[var(--tt-field)]">
              {behind}
              <span
                className={`absolute inset-0 animate-tt-reveal rounded-full opacity-80 tt-striped ${hasClash ? "bg-[var(--tt-tone-bad)] tt-tone-bad" : "bg-[var(--tt-hue-plain)] tt-tone-off"}`}
              />
            </span>
            <span className="flex justify-between text-[0.7rem] text-muted tabular-nums">
              <span>{localTimeAt(open.from)}</span>
              <span>{localTimeAt(open.to)}</span>
            </span>
          </div>
        ) : (
          <TimeTrack
            label={m.flow.hoursLabel}
            thumbs={[
              { label: m.flow.startLabel, minute: value.from },
              { label: m.flow.endLabel, minute: value.to },
            ]}
            min={open.from}
            max={open.to}
            step={step}
            large
            fillClassName={`tt-striped ${hasClash ? "bg-[var(--tt-tone-bad)] tt-tone-bad" : "bg-[var(--tt-hue-plain)] tt-tone-off"}`}
            behind={behind}
            marks={hourMarks(open)}
            onChange={([from, to]) => {
              if (from! < to!) onChange({ from: from!, to: to! });
            }}
          />
        )}
      </div>
    </div>
  );
}

function Problems({
  bookings,
  blocks,
  isPast,
  timeZone,
}: {
  bookings: Booking[];
  blocks: BlockedTime[];
  isPast: boolean;
  timeZone: string;
}) {
  if (!bookings.length && !blocks.length && !isPast) return null;
  return (
    <div role="alert" className="grid animate-tt-rise gap-2 rounded-2xl p-3 tt-verdict tt-tone-bad">
      {isPast && <p className="text-sm font-semibold tt-tone-text">{m.flow.past}</p>}
      {blocks.length > 0 && (
        <>
          <p className="text-sm font-semibold tt-tone-text">{m.flow.blockClash(blocks.length)}</p>
          <ul className="grid gap-1.5">
            {blocks.map((block) => (
              <li key={block.id} className="flex items-center gap-2 text-sm">
                <span
                  aria-hidden
                  className="grid size-[26px] shrink-0 place-items-center rounded-full bg-[var(--tt-panel)] text-muted"
                >
                  <Ban size={14} />
                </span>
                <span className="font-medium tabular-nums">
                  {m.shortDate(m.startDate(block.startsAt, timeZone))}{" "}
                  {m.hours(block.startsAt, block.endsAt, timeZone)}
                </span>
                {block.reason && <span className="truncate text-muted">{block.reason}</span>}
              </li>
            ))}
          </ul>
        </>
      )}
      {bookings.length > 0 && (
        <>
          <p className="text-sm font-semibold tt-tone-text">{m.flow.clashTitle(bookings.length)}</p>
          <ul className="grid gap-1.5">
            {bookings.map((booking) => (
              <li key={booking.id} className="flex items-center gap-2 text-sm">
                <Avatar name={booking.customerName} size={26} />
                <span className="font-medium">{booking.customerName}</span>
                <span className="text-muted tabular-nums">
                  {m.shortDate(m.startDate(booking.startsAt, timeZone))}{" "}
                  {m.hours(booking.startsAt, booking.endsAt, timeZone)}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
