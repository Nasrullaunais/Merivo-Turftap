import { Alert, Button, Form } from "@heroui/react";
import {
  membershipLastDay,
  phoneShown,
  WALK_IN_PAYMENTS,
  type WalkInPayment,
} from "@turftap/contract";
import type { MembershipPlan, Venue } from "@turftap/contract/client";
import { addDays, ApiError, daysFrom, formatMoney, onVenueClock } from "@turftap/ui";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  CalendarDays,
  Check,
  Clock,
  MapPin,
  RefreshCw,
  User,
} from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";

import { type AnswerChip, AnswerLine } from "../../components/AnswerLine";
import { Avatar } from "../../components/Avatar";
import { Collapse } from "../../components/Collapse";
import { CustomerPicker } from "../../components/CustomerPicker";
import { LoadingButton } from "../../components/LoadingButton";
import { sweepIndex } from "../../components/look";
import { ChoicePills } from "../../components/Pills";
import { SmoothHeight } from "../../components/SmoothHeight";
import gym from "../../i18n/en/gym";
import planWords from "../../i18n/en/membershipPlans";
import m from "../../i18n/en/memberships";
import { useCustomerByPhone } from "../../lib/customers/useCustomerByPhone";
import { useCustomerPick, type Who } from "../../lib/customers/useCustomerPick";
import { useCurrentLastDay, useSellMembership } from "./useMemberships";

// A wrong "paid in cash" records money nobody took; a wrong "pay later" only leaves a Balance.
const DEFAULT_PAYMENT: WalkInPayment = "PAY_LATER";
const PAYMENT_ICONS = { CASH: Banknote, PAY_LATER: Clock };
/** How many days ahead a start can be picked, the first one included. */
const START_DAYS_OFFERED = 14;

export type PlacePlans = { venue: Venue; plans: MembershipPlan[] };

type Step = "plan" | "who" | "start" | "pay";
const STEPS: Step[] = ["plan", "who", "start", "pay"];

type Answers = { planId?: number; who?: Who; startsOn?: string };

const firstUnanswered = (answers: Answers): Step =>
  answers.planId === undefined ? "plan" : !answers.who ? "who" : "pay";

type Props = {
  places: PlacePlans[];
  /** A plan pressed on the Gym page, or a membership being renewed: its plan and customer. */
  start?: Answers;
  onSold: (membershipId: number) => void;
};

/** MEM-03, MEM-04: sell at the desk one question at a time; a renewal goes straight to payment. */
export function SellMembershipForm({ places, start = {}, onSold }: Props) {
  const plans = places.flatMap((place) => place.plans);
  const onSale = plans.some((plan) => plan.id === start.planId);
  const first: Answers = {
    ...start,
    planId: onSale ? start.planId : plans.length === 1 ? plans[0]!.id : undefined,
  };
  const [answers, setAnswers] = useState(first);
  const [step, setStep] = useState(() => firstUnanswered(first));
  const [motion, setMotion] = useState<"next" | "previous">();
  const [payment, setPayment] = useState<WalkInPayment>(DEFAULT_PAYMENT);
  const [now] = useState(() => new Date());
  const headingId = useId();
  const heading = useRef<HTMLHeadingElement>(null);
  const hasMoved = useRef(false);

  useEffect(() => {
    if (hasMoved.current && step !== "who") heading.current?.focus({ preventScroll: true });
    hasMoved.current = true;
  }, [step]);

  const place = places.find((each) => each.plans.some((plan) => plan.id === answers.planId));
  const plan = place?.plans.find((each) => each.id === answers.planId);
  const today = onVenueClock(now, (place ?? places[0]!).venue.timeZone).date;
  const { data: customer } = useCustomerByPhone(answers.who?.phone ?? "");
  const { data: currentLastDay } = useCurrentLastDay(customer?.id, plan?.id);
  const earliest =
    currentLastDay && addDays(currentLastDay, 1) > today ? addDays(currentLastDay, 1) : today;
  const startsOn = answers.startsOn && answers.startsOn > earliest ? answers.startsOn : earliest;

  const go = (to: Step) => {
    setMotion(STEPS.indexOf(to) >= STEPS.indexOf(step) ? "next" : "previous");
    setStep(to);
  };
  const answer = (changes: Partial<Answers>) => {
    const next = { ...answers, ...changes };
    setAnswers(next);
    go(firstUnanswered(next));
  };

  const bodies: Record<Step, () => ReactNode> = {
    plan: () => (
      <PlanStep places={places} picked={answers.planId} onPick={(planId) => answer({ planId })} />
    ),
    who: () => <WhoStep onAnswer={(who) => answer({ who })} />,
    start: () => (
      <StartStep
        earliest={earliest}
        picked={startsOn}
        onPick={(picked) => answer({ startsOn: picked })}
      />
    ),
    pay: () =>
      plan && answers.who ? (
        <PayStep
          plan={plan}
          who={answers.who}
          startsOn={startsOn}
          isRenewal={currentLastDay !== undefined && startsOn === earliest && earliest !== today}
          currentLastDay={currentLastDay}
          payment={payment}
          onPaymentChange={setPayment}
          onSold={onSold}
        />
      ) : null,
  };

  const chips: AnswerChip<Step>[] = [];
  if (plan)
    chips.push({
      step: "plan",
      id: String(plan.id),
      icon: BadgeCheck,
      label: plan.name,
    });
  if (answers.who)
    chips.push({
      step: "who",
      id: answers.who.phone + answers.who.name,
      icon: User,
      label: answers.who.name,
    });
  if (plan && answers.who)
    chips.push({
      step: "start",
      id: startsOn,
      icon: currentLastDay && startsOn === earliest ? RefreshCw : CalendarDays,
      label: startsOn === today ? gym.startsToday : gym.startsOn(startsOn),
    });

  return (
    <div className="grid">
      <AnswerLine
        label={gym.answers}
        changeLabel={gym.change}
        chips={chips}
        current={step}
        onChange={go}
      />
      <SmoothHeight>
        <section
          key={step}
          aria-labelledby={headingId}
          className={`grid gap-3 ${motion === "next" ? "animate-tt-from-next" : motion === "previous" ? "animate-tt-from-previous" : ""}`}
        >
          <h3 id={headingId} ref={heading} tabIndex={-1} className="font-semibold outline-none">
            {gym.steps[step]}
          </h3>
          {bodies[step]()}
        </section>
      </SmoothHeight>
    </div>
  );
}

const PRESS =
  "cursor-pointer outline-none select-none tt-t1 focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-offset-1 active:scale-[0.98]";
const TILE = `${PRESS} rounded-2xl border border-[var(--tt-line)] bg-[var(--tt-panel)] hover:-translate-y-0.5 hover:border-[var(--tt-hue-membership)] hover:shadow-[var(--tt-shadow-card)] aria-pressed:border-[var(--tt-hue-membership)] aria-pressed:bg-[color-mix(in_oklab,var(--tt-hue-membership)_8%,var(--tt-panel))]`;

type PlanStepProps = {
  places: PlacePlans[];
  picked: number | undefined;
  onPick: (planId: number) => void;
};

/** The plans on sale as price cards; with more than one gym, each gym's plans under its name. */
function PlanStep({ places, picked, onPick }: PlanStepProps) {
  const firstIndexOf = places.map((_, at) =>
    places.slice(0, at).reduce((sum, place) => sum + place.plans.length, 0),
  );
  return (
    <div className="grid gap-4 tt-sweep">
      {places.map(({ venue, plans }, at) => (
        <div key={venue.id} role="group" aria-label={venue.name} className="grid gap-2">
          {places.length > 1 && (
            <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
              <MapPin aria-hidden size={13} />
              {venue.name}
            </p>
          )}
          <ul className="grid gap-2 sm:grid-cols-2">
            {plans.map((plan, index) => (
              <li key={plan.id} style={sweepIndex(firstIndexOf[at]! + index)}>
                <button
                  type="button"
                  aria-pressed={plan.id === picked}
                  onClick={() => onPick(plan.id)}
                  className={`${TILE} group flex w-full items-center gap-3 p-3 text-start`}
                >
                  <LengthBadge plan={plan} />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate font-semibold">{plan.name}</span>
                    <span className="text-sm text-muted tabular-nums">
                      {formatMoney(plan.price)}
                    </span>
                  </span>
                  <span
                    aria-hidden
                    className="grid size-6 shrink-0 scale-75 place-items-center rounded-full bg-[var(--tt-hue-membership)] text-white opacity-0 transition-[opacity,scale] duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:scale-90 group-hover:opacity-40 group-aria-pressed:scale-100 group-aria-pressed:opacity-100"
                  >
                    <Check size={13} strokeWidth={3.5} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** A plan's length as the big thing on its card: "1" over "month". */
function LengthBadge({ plan }: { plan: MembershipPlan }) {
  const [count, ...unit] = planWords.length(plan.lengthCount, plan.lengthUnit).split(" ");
  return (
    <span
      aria-hidden
      className="tt-tile-solid tt-hue-membership size-12 flex-col leading-none transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:-rotate-6"
    >
      <span className="text-lg font-bold tabular-nums">{count}</span>
      <span className="text-[10px] font-medium opacity-90">{unit.join(" ")}</span>
    </span>
  );
}

function WhoStep({ onAnswer }: { onAnswer: (who: Who) => void }) {
  const pick = useCustomerPick();
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (pick.who) onAnswer(pick.who);
  };
  return (
    <Form className="grid gap-5" onSubmit={submit}>
      <CustomerPicker pick={pick} onChoose={onAnswer} />
      <Button type="submit" isDisabled={!pick.who} className="justify-self-start">
        {gym.next}
        <ArrowRight aria-hidden size={16} />
      </Button>
    </Form>
  );
}

type StartProps = { earliest: string; picked: string; onPick: (date: string) => void };

/** MEM-04: a renewal can't start before the current one ends, so its days begin after that. */
function StartStep({ earliest, picked, onPick }: StartProps) {
  return (
    <ul className="grid grid-cols-4 gap-2 tt-sweep sm:grid-cols-7">
      {Array.from({ length: START_DAYS_OFFERED }, (_, index) => {
        const day = addDays(earliest, index);
        return (
          <li key={day} style={sweepIndex(index)}>
            <button
              type="button"
              aria-pressed={day === picked}
              aria-label={gym.dayChoice(day)}
              onClick={() => onPick(day)}
              className={`${TILE} grid w-full justify-items-center gap-0.5 rounded-xl px-1 py-2`}
            >
              <span aria-hidden className="text-xs text-muted">
                {gym.dayWord(day, earliest)}
              </span>
              <span aria-hidden className="text-lg font-semibold tabular-nums">
                {gym.dayNumber(day)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

type PayProps = {
  plan: MembershipPlan;
  who: Who;
  startsOn: string;
  isRenewal: boolean;
  currentLastDay: string | undefined;
  payment: WalkInPayment;
  onPaymentChange: (payment: WalkInPayment) => void;
  onSold: (membershipId: number) => void;
};

function PayStep({ plan, who, startsOn, isRenewal, currentLastDay, payment, ...on }: PayProps) {
  const sell = useSellMembership(on.onSold);
  const refused = sell.error instanceof ApiError ? sell.error : undefined;
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    sell.mutate({
      body: {
        planId: plan.id,
        startsOn,
        walkIn: { customerName: who.name, customerPhone: who.phone, payment },
      },
    });
  };
  return (
    <Form className="grid gap-5" onSubmit={submit}>
      <SaleSummary
        plan={plan}
        who={who}
        startsOn={startsOn}
        renewsAfter={isRenewal ? currentLastDay : undefined}
        payment={payment}
      />
      <ChoicePills
        name="payment"
        label={m.paymentLabel}
        hideLabel
        value={payment}
        onChange={(picked) => {
          on.onPaymentChange(picked);
          sell.reset();
        }}
        choices={WALK_IN_PAYMENTS.map((value) => ({
          value,
          label: m.payments[value],
          icon: PAYMENT_ICONS[value],
        }))}
      />
      {refused && (
        <Alert status="danger" role="alert" className="animate-tt-rise">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>{refused.message}</Alert.Title>
          </Alert.Content>
        </Alert>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <LoadingButton type="submit" icon={BadgeCheck} isPending={sell.isPending}>
          {m.submit}
        </LoadingButton>
        <span className="text-sm text-muted">{m.customerTold}</span>
      </div>
    </Form>
  );
}

type SummaryProps = {
  plan: MembershipPlan;
  who: Who;
  startsOn: string;
  renewsAfter: string | undefined;
  payment: WalkInPayment;
};

/** What is being sold, worked out as the server will (D-28, MEM-04), before it is sent. */
function SaleSummary({ plan, who, startsOn, renewsAfter, payment }: SummaryProps) {
  const last = membershipLastDay(startsOn, plan.lengthCount, plan.lengthUnit);
  const balance = payment === "CASH" ? { ...plan.price, amount: 0 } : plan.price;
  return (
    <section
      aria-label={plan.name}
      className="relative isolate grid gap-3 overflow-hidden rounded-2xl border border-[var(--tt-line)] tt-glow tt-hue-membership p-4"
    >
      <div className="flex items-center gap-3">
        <Avatar name={who.name} size={40} />
        <span className="grid min-w-0 flex-1">
          <span className="truncate font-semibold">{who.name}</span>
          <span className="text-sm text-muted tabular-nums">{phoneShown(who.phone)}</span>
        </span>
        <LengthBadge plan={plan} />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <span key={`${startsOn}-${last}`} className="animate-tt-pop font-semibold tabular-nums">
          {m.runs(startsOn, last)}
        </span>
        <span className="text-sm text-muted tabular-nums">
          {m.length(daysFrom(startsOn, last) + 1)}
        </span>
      </div>
      <Collapse isOpen={renewsAfter !== undefined}>
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-[color-mix(in_oklab,var(--tt-hue)_75%,black)]">
          <RefreshCw aria-hidden size={14} />
          {renewsAfter && m.renews(renewsAfter)}
        </span>
      </Collapse>
      <dl className="grid grid-cols-2 gap-3 border-t border-[var(--tt-line)] pt-3">
        <div className="grid gap-0.5">
          <dt className="text-xs text-muted">{m.price}</dt>
          <dd className="font-semibold tabular-nums">{formatMoney(plan.price)}</dd>
        </div>
        <div className="grid justify-items-end gap-0.5">
          <dt className="text-xs text-muted">{m.balance}</dt>
          <dd
            key={`${payment}-${plan.id}`}
            className={`animate-tt-pop font-semibold tabular-nums ${balance.amount > 0 ? "tt-tone-watch tt-tone-text" : ""}`}
          >
            {formatMoney(balance)}
          </dd>
        </div>
      </dl>
    </section>
  );
}
