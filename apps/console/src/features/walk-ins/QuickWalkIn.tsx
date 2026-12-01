import type { ResourceType, WalkInPayment } from "@turftap/contract";
import type { Booking, Resource, Venue } from "@turftap/contract/client";
import { CalendarDays, Clock, LayoutGrid, type LucideIcon, Timer, User } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";

import { Collapse } from "../../components/Collapse";
import { EmptyState } from "../../components/EmptyState";
import { TYPE_ICONS } from "../../components/resourceLook";
import { SkeletonRows } from "../../components/SkeletonRows";
import { SmoothHeight } from "../../components/SmoothHeight";
import resourceText from "../../i18n/en/resources";
import m from "../../i18n/en/walkIns";
import { DayStep, LengthStep, PayStep, TimeStep, TypeStep, WhoStep } from "./QuickWalkInSteps";
import { useBookableResources, useFirstFree } from "./useWalkIn";
import { DEFAULT_PAYMENT, type FreeTime, lengthsFor, typesOf } from "./walkInChoices";

type Step = "type" | "length" | "day" | "time" | "who" | "pay";
const STEPS: Step[] = ["type", "length", "day", "time", "who", "pay"];

type Answers = {
  type?: ResourceType;
  minutes?: number;
  date?: string;
  time?: FreeTime;
  customer?: { phone: string; name: string };
};

const firstUnanswered = (answers: Answers): Step => {
  if (!answers.type) return "type";
  if (!answers.minutes) return "length";
  if (!answers.date) return "day";
  if (!answers.time) return "time";
  if (!answers.customer) return "who";
  return "pay";
};

type Props = {
  /** The venues on show on Today. */
  venues: Venue[];
  /** Today on the venues' clock. */
  today: string;
  /** The day to book, today unless the calendar shows another; it can be changed on the way. */
  date?: string;
  /** TOD-03: a free resource pressed in Now and next; its soonest free time is picked. */
  from?: Resource;
  onBooked: (booking: Booking) => void;
};

/** TOD-02: a walk-in with nothing picked yet, asked one thing at a time. */
export function QuickWalkIn({ venues, today, date = today, from, onBooked }: Props) {
  const resources = useBookableResources(venues);
  const first = useFirstFree(from, today);
  if (!resources || (from && first.isPending))
    return <SkeletonRows label={m.loadingResources} rows={2} />;
  if (resources.length === 0)
    return (
      <EmptyState hue="place" icon={LayoutGrid}>
        {resourceText.none}
      </EmptyState>
    );

  const types = typesOf(resources);
  const start: Answers = { type: types.length === 1 ? types[0] : undefined, date };
  const venue = from && venues.find((each) => each.id === from.venueId);
  if (from && venue) {
    start.type = from.type;
    start.minutes = from.slotMinutes;
    if (first.data) start.time = { slot: first.data, resource: from, venue };
  }
  return (
    <Steps
      resources={resources}
      types={types}
      venues={venues}
      today={today}
      start={start}
      onBooked={onBooked}
    />
  );
}

type StepsProps = {
  resources: Resource[];
  types: ResourceType[];
  venues: Venue[];
  today: string;
  start: Answers;
  onBooked: (booking: Booking) => void;
};

function Steps({ resources, types, venues, today, start, onBooked }: StepsProps) {
  const [answers, setAnswers] = useState(start);
  const [step, setStep] = useState(() => firstUnanswered(start));
  const [motion, setMotion] = useState<"next" | "previous">();
  const [payment, setPayment] = useState<WalkInPayment>(DEFAULT_PAYMENT);
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const hasMoved = useRef(false);

  // Keyboard users land on the new question; the customer step focuses its phone field itself.
  useEffect(() => {
    if (hasMoved.current && step !== "who") heading.current?.focus({ preventScroll: true });
    hasMoved.current = true;
  }, [step]);

  const go = (to: Step) => {
    setMotion(STEPS.indexOf(to) >= STEPS.indexOf(step) ? "next" : "previous");
    setStep(to);
  };
  const answer = (changes: Partial<Answers>) => {
    const next = { ...answers, ...changes };
    setAnswers(next);
    go(firstUnanswered(next));
  };
  const ofType = (type: ResourceType | undefined) =>
    resources.filter((resource) => resource.type === type);

  const pickType = (type: ResourceType) => {
    if (type === answers.type) return answer({});
    const keepsLength =
      answers.minutes !== undefined && lengthsFor(ofType(type)).includes(answers.minutes);
    answer({ type, minutes: keepsLength ? answers.minutes : undefined, time: undefined });
  };
  const pickLength = (minutes: number) =>
    answer(minutes === answers.minutes ? {} : { minutes, time: undefined });

  const { type, minutes, date, time, customer } = answers;
  const bodies: Record<Step, () => ReactNode> = {
    type: () => <TypeStep types={types} picked={type} onPick={pickType} />,
    length: () => (
      <LengthStep lengths={lengthsFor(ofType(type))} picked={minutes} onPick={pickLength} />
    ),
    day: () => (
      <DayStep
        today={today}
        picked={date}
        onPick={(picked) => answer(picked === date ? {} : { date: picked, time: undefined })}
      />
    ),
    time: () => (
      <TimeStep
        type={type!}
        minutes={minutes!}
        lengths={lengthsFor(ofType(type))}
        date={date!}
        today={today}
        onOtherDay={() => go("day")}
        resources={ofType(type)}
        venues={venues}
        picked={time}
        onPick={(picked) => answer({ time: picked })}
        onLength={pickLength}
      />
    ),
    who: () => <WhoStep onAnswer={(who) => answer({ customer: who })} />,
    pay: () => (
      <PayStep
        time={time!}
        minutes={minutes!}
        date={date!}
        customer={customer!}
        payment={payment}
        onPaymentChange={setPayment}
        onBooked={onBooked}
      />
    ),
  };

  const chips: Chip[] = [];
  if (types.length > 1 && type)
    chips.push({ step: "type", id: type, icon: TYPE_ICONS[type], label: resourceText.types[type] });
  if (minutes)
    chips.push({ step: "length", id: String(minutes), icon: Timer, label: m.length(minutes) });
  if (date && date !== today)
    chips.push({ step: "day", id: date, icon: CalendarDays, label: m.dayLabel(date) });
  if (time)
    chips.push({
      step: "time",
      id: `${time.slot.startsAt}-${time.resource.id}`,
      icon: Clock,
      label: (
        <>
          <span className="tabular-nums">{m.clock(time.slot.startsAt, time.venue.timeZone)}</span>{" "}
          <span>{time.resource.name}</span>
        </>
      ),
    });
  if (customer)
    chips.push({
      step: "who",
      id: customer.phone + customer.name,
      icon: User,
      label: customer.name,
    });

  return (
    <div className="grid">
      <AnswerLine chips={chips} current={step} onChange={go} />
      <SmoothHeight>
        <section
          key={step}
          aria-labelledby={headingId}
          className={`grid gap-3 ${motion === "next" ? "animate-tt-from-next" : motion === "previous" ? "animate-tt-from-previous" : ""}`}
        >
          <h3 id={headingId} ref={heading} tabIndex={-1} className="font-semibold outline-none">
            {m.steps[step]}
          </h3>
          {bodies[step]()}
        </section>
      </SmoothHeight>
    </div>
  );
}

/** `id` changes with the answer, so a changed answer pops in. */
type Chip = { step: Step; id: string; icon: LucideIcon; label: ReactNode };

const PART =
  "inline-flex h-10 max-w-full cursor-pointer items-center gap-1.5 rounded-xl px-2.5 text-sm font-medium outline-none select-none tt-t1 hover:bg-[var(--tt-panel)] focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.98] aria-[current=step]:bg-[var(--tt-panel)] aria-[current=step]:shadow-[var(--tt-shadow-card)]";

/** Each answered step folds into one line; pressing a part goes back to change it. */
function AnswerLine({
  chips,
  current,
  onChange,
}: {
  chips: Chip[];
  current: Step;
  onChange: (step: Step) => void;
}) {
  return (
    <Collapse isOpen={chips.length > 0}>
      <div className="pb-5">
        <ol
          aria-label={m.answers}
          className="flex flex-wrap items-center gap-1 rounded-2xl bg-accent-soft p-1 text-accent-soft-foreground"
        >
          {chips.map(({ step, id, icon: Icon, label }) => (
            <li key={step} className="flex max-w-full animate-tt-pop">
              <button
                type="button"
                aria-current={step === current ? "step" : undefined}
                onClick={() => onChange(step)}
                className={PART}
              >
                <Icon aria-hidden size={16} className="shrink-0" />
                <span className="sr-only">{m.change}</span>{" "}
                <span key={id} className="animate-tt-pop truncate">
                  {label}
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>
    </Collapse>
  );
}
