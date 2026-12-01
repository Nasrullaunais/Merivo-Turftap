import { FieldError, Form, Input, Label, TextField } from "@heroui/react";
import { localTimeAt, minuteOfDay } from "@turftap/contract";
import type { Money, PriceRule } from "@turftap/contract/client";
import { formatMoney, lkr, rupeesOf } from "@turftap/ui";
import { CalendarDays, Clock, Plus, Tag, TriangleAlert } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { Checkbox, CheckboxGroup, Radio, RadioGroup } from "react-aria-components";

import { LoadingButton } from "../../components/LoadingButton";
import { NextForm } from "../../components/NextForm";
import { PILL } from "../../components/Pills";
import { type FlowStep, StepFlow } from "../../components/StepFlow";
import { TimeTrack } from "../../components/TimeTrack";
import { trackPercent } from "../../components/trackPercent";
import m from "../../i18n/en/prices";
import type { Draft } from "./PriceMap";
import {
  clashingRules,
  daysText,
  describeRule,
  type Span,
  suggestedPrices,
  timePresets,
  WEEKDAYS,
  WEEKEND,
  WORK_DAYS,
} from "./priceMap";
import { useAddPriceRule } from "./useChangePriceRules";

type Step = "days" | "times" | "price";

const WHOLE_RUPEES = /^[1-9]\d*$/;
const OTHER = "other";
/** Tried first when the hours question opens: most Price Rules make evenings dearer. */
const PRESET_ORDER = ["evening", "daytime", "morning", "allDay"] as const;

type Props = {
  resourceId: number;
  rules: PriceRule[];
  defaultPrice: Money;
  /** The hours the week map shows; the hours track covers the same. */
  span: Span;
  /** The Start Interval: a rule's times sit on it. */
  step: number;
  /** Shown only while the flow is unfolded; it then draws its rule on the map. */
  isOpen: boolean;
  onDraft: (draft?: Draft) => void;
  onAdded: (ruleId: number) => void;
};

/** VEN-05: a Price Rule one question at a time, drawn on the week map as it takes shape. */
export function AddPriceRuleFlow(props: Props) {
  const { rules, span, step: interval, onDraft } = props;
  const addRule = useAddPriceRule();
  const [step, setStep] = useState<Step>("days");
  const [done, setDone] = useState<Set<Step>>(new Set());
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [hours, setHours] = useState<Span>();
  const [price, setPrice] = useState("");
  const [isOther, setOther] = useState(false);
  const [tried, setTried] = useState<Set<Step>>(new Set());

  const presets = timePresets(span, interval);
  const shapeOf = (picked: Span) => ({
    weekdays,
    startTime: localTimeAt(picked.from),
    endTime: localTimeAt(picked.to),
  });
  const isPriceValid = WHOLE_RUPEES.test(price);

  const shown = hours ?? presets.find((preset) => preset.key === "evening")?.span ?? span;
  const clashes = weekdays.length ? clashingRules(shapeOf(shown), rules) : [];
  const draftPrice = isPriceValid ? Number(price) : undefined;
  const isDrawn = props.isOpen && weekdays.length > 0;
  const dayKey = weekdays.join();
  useEffect(() => {
    if (!isDrawn) return onDraft(undefined);
    onDraft({
      weekdays: dayKey.split(",").map(Number),
      from: shown.from,
      to: shown.to,
      clashes: clashes.length > 0,
      price: draftPrice === undefined ? undefined : lkr(draftPrice),
    });
  }, [isDrawn, dayKey, shown.from, shown.to, clashes.length, draftPrice, onDraft]);
  useEffect(() => () => onDraft(undefined), [onDraft]);

  const finish = (answered: Step, next: Step) => {
    setDone((steps) => new Set(steps).add(answered));
    setStep(next);
  };
  const tryStep = (key: Step) => setTried((steps) => new Set(steps).add(key));
  const toTimes = () => {
    // The first usual window these days have free, so most rules need no dragging at all.
    if (!hours) {
      const ordered = PRESET_ORDER.flatMap((key) => presets.filter((one) => one.key === key));
      const free = ordered.find((one) => clashingRules(shapeOf(one.span), rules).length === 0);
      setHours((free ?? ordered[0])?.span ?? span);
    }
    finish("days", "times");
  };

  const reset = () => {
    setStep("days");
    setDone(new Set());
    setWeekdays([]);
    setHours(undefined);
    setPrice("");
    setOther(false);
    setTried(new Set());
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isPriceValid || !hours) return tryStep("price");
    addRule.mutate(
      {
        body: {
          resourceId: props.resourceId,
          weekdays: weekdays.toSorted((a, b) => a - b),
          startTime: localTimeAt(hours.from),
          endTime: localTimeAt(hours.to),
          price: lkr(Number(price)),
        },
      },
      {
        onSuccess: (reply) => {
          reset();
          props.onAdded(reply.data.id);
        },
      },
    );
  };

  const daysLabel = daysText(weekdays, m.weekdays, m.everyDay);
  const steps: FlowStep<Step>[] = [
    {
      key: "days",
      title: m.flow.steps.days,
      answer:
        done.has("days") && weekdays.length
          ? { id: daysLabel, icon: CalendarDays, label: daysLabel }
          : undefined,
      body: () => (
        <NextForm isValid={weekdays.length > 0} onTried={() => tryStep("days")} onNext={toTimes}>
          <DayPicker
            value={weekdays}
            onChange={setWeekdays}
            isInvalid={tried.has("days") && weekdays.length === 0}
          />
        </NextForm>
      ),
    },
    {
      key: "times",
      title: m.flow.steps.times,
      answer:
        done.has("times") && hours
          ? {
              id: `${hours.from}-${hours.to}`,
              icon: Clock,
              label: m.hours(localTimeAt(hours.from), localTimeAt(hours.to)),
            }
          : undefined,
      body: () =>
        hours && (
          <NextForm
            isValid={clashes.length === 0}
            onTried={() => tryStep("times")}
            onNext={() => finish("times", "price")}
          >
            <HoursPicker
              span={span}
              step={interval}
              value={hours}
              onChange={setHours}
              presets={presets}
              taken={rules.filter((rule) => rule.weekdays.some((day) => weekdays.includes(day)))}
              clashes={clashes}
            />
          </NextForm>
        ),
    },
    {
      key: "price",
      title: m.flow.steps.price,
      body: () => (
        <Form validationBehavior="aria" onSubmit={submit} className="grid gap-5">
          <PricePicker
            key={tried.has("price") ? "tried" : "fresh"}
            defaultPrice={props.defaultPrice}
            rules={rules}
            value={price}
            onChange={setPrice}
            isOther={isOther}
            onOther={setOther}
            isInvalid={tried.has("price") && !isPriceValid}
          />
          <LoadingButton
            type="submit"
            icon={Plus}
            isPending={addRule.isPending}
            className="justify-self-start"
          >
            {m.addRule}
          </LoadingButton>
        </Form>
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

const DAY_PRESETS = [
  { key: "weekdays", days: WORK_DAYS },
  { key: "weekend", days: WEEKEND },
  { key: "everyDay", days: [...WEEKDAYS] },
] as const;

const sameDays = (a: number[], b: readonly number[]) =>
  a.length === b.length && b.every((day) => a.includes(day));

function DayPicker({
  value,
  onChange,
  isInvalid,
}: {
  value: number[];
  onChange: (days: number[]) => void;
  isInvalid: boolean;
}) {
  return (
    <div className="grid gap-3">
      <div role="group" aria-label={m.flow.dayPresetsLabel} className="flex flex-wrap gap-1.5">
        {DAY_PRESETS.map((preset) => (
          <button
            key={preset.key}
            type="button"
            aria-pressed={sameDays(value, preset.days)}
            onClick={() => onChange([...preset.days])}
            className={`${PILL} pointer-coarse:h-11 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-soft-foreground active:scale-[0.97]`}
          >
            {m.flow[preset.key]}
          </button>
        ))}
      </div>
      <CheckboxGroup
        aria-label={m.weekdaysLabel}
        value={value.map(String)}
        onChange={(days) => onChange(days.map(Number))}
        isInvalid={isInvalid}
        className="grid gap-2"
      >
        <div className="grid grid-cols-7 gap-1.5 sm:flex sm:flex-wrap">
          {m.weekdays.map((name, index) => (
            <Checkbox
              key={name}
              value={String(index + 1)}
              aria-label={name}
              className="grid h-12 cursor-pointer place-items-center rounded-xl border border-[var(--tt-line)] bg-[var(--tt-field)] text-sm font-semibold outline-none select-none tt-t1 hover:bg-[var(--tt-hover)] data-focus-visible:ring-2 data-focus-visible:ring-focus data-pressed:scale-[0.96] data-selected:border-transparent data-selected:bg-accent data-selected:text-accent-foreground data-selected:shadow-[0_6px_14px_-6px_var(--accent)] sm:w-14"
            >
              {name}
            </Checkbox>
          ))}
        </div>
        <FieldError className="text-sm text-danger">{m.weekdaysMissing}</FieldError>
      </CheckboxGroup>
    </div>
  );
}

const MARK_EVERY_MINUTES = 6 * 60;

/** The track's ends and every sixth hour between them: 06, 12, 18, 24. */
const hourMarks = (span: Span) => {
  const marks = [span.from];
  const first = Math.ceil((span.from + 1) / MARK_EVERY_MINUTES) * MARK_EVERY_MINUTES;
  for (let minute = first; minute < span.to; minute += MARK_EVERY_MINUTES) marks.push(minute);
  return [...marks, span.to];
};

type HoursProps = {
  span: Span;
  step: number;
  value: Span;
  onChange: (span: Span) => void;
  presets: ReturnType<typeof timePresets>;
  /** Rules already on these days: drawn on the track so a free stretch is easy to find. */
  taken: PriceRule[];
  clashes: PriceRule[];
};

function HoursPicker({ span, step, value, onChange, presets, taken, clashes }: HoursProps) {
  const at = (minute: number) => trackPercent(minute, span.from, span.to);
  const length = value.to - value.from;
  return (
    <div className="grid gap-4">
      <div role="group" aria-label={m.flow.timePresetsLabel} className="flex flex-wrap gap-1.5">
        {presets.map((preset) => {
          const isOn = preset.span.from === value.from && preset.span.to === value.to;
          return (
            <button
              key={preset.key}
              type="button"
              aria-pressed={isOn}
              onClick={() => onChange(preset.span)}
              className={`${PILL} h-auto! flex-col items-start gap-0! py-1.5 aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-soft-foreground active:scale-[0.97]`}
            >
              <span>{m.flow.timePresets[preset.key]}</span>
              <span className="text-xs font-normal tabular-nums opacity-75">
                {m.hours(localTimeAt(preset.span.from), localTimeAt(preset.span.to))}
              </span>
            </button>
          );
        })}
      </div>
      <div className="grid gap-1 rounded-2xl border border-[var(--tt-line)] bg-[var(--tt-panel)] p-3 pt-2">
        <p aria-live="polite" className="flex items-baseline gap-2">
          <span className="text-2xl font-semibold tracking-tight tabular-nums">
            {m.hours(localTimeAt(value.from), localTimeAt(value.to))}
          </span>
          <span className="text-sm text-muted tabular-nums">{m.length(length)}</span>
        </p>
        <TimeTrack
          label={m.flow.hoursLabel}
          thumbs={[
            { label: m.flow.startLabel, minute: value.from },
            { label: m.flow.endLabel, minute: value.to },
          ]}
          min={span.from}
          max={span.to}
          step={step}
          large
          fillClassName={
            clashes.length ? "bg-[var(--tt-tone-bad)] tt-tone-bad" : "bg-[var(--tt-hue-money)]"
          }
          behind={taken.map((rule) => (
            <span
              key={rule.id}
              className="absolute inset-y-0 bg-[color-mix(in_oklab,var(--tt-hue-money)_28%,transparent)]"
              style={{
                left: at(minuteOfDay(rule.startTime)),
                right: `calc(100% - ${at(minuteOfDay(rule.endTime))})`,
              }}
            />
          ))}
          marks={hourMarks(span)}
          onChange={([from, to]) => {
            if (from! < to!) onChange({ from: from!, to: to! });
          }}
        />
      </div>
      {clashes.length > 0 && (
        <p
          role="alert"
          className="inline-flex animate-tt-rise items-center gap-2 justify-self-start rounded-full px-3 py-1.5 text-sm font-medium tt-pill tt-tone-bad h-auto! whitespace-normal"
        >
          <TriangleAlert aria-hidden size={15} className="shrink-0" />
          {m.flow.clash(clashes.map(describeRule).join(", "))}
        </p>
      )}
    </div>
  );
}

type PriceProps = {
  defaultPrice: Money;
  rules: PriceRule[];
  value: string;
  onChange: (rupees: string) => void;
  isOther: boolean;
  onOther: (isOther: boolean) => void;
  isInvalid: boolean;
};

/** Round prices a little under and over the default, and those other rules already charge. */
function PricePicker({
  defaultPrice,
  rules,
  value,
  onChange,
  isOther,
  onOther,
  isInvalid,
}: PriceProps) {
  const defaultRupees = rupeesOf(defaultPrice);
  const choices = suggestedPrices(
    defaultRupees,
    rules.map((rule) => rupeesOf(rule.price)),
  );
  return (
    <div className={`grid gap-3 ${isInvalid ? "animate-tt-nudge" : ""}`}>
      <RadioGroup
        aria-label={m.flow.priceChoices}
        orientation="horizontal"
        isInvalid={isInvalid && !isOther}
        value={isOther ? OTHER : choices.includes(Number(value)) ? value : null}
        onChange={(picked) => {
          onOther(picked === OTHER);
          if (picked !== OTHER) onChange(picked);
        }}
        className="grid gap-2"
      >
        <div className="grid grid-cols-[repeat(auto-fill,minmax(6.5rem,1fr))] gap-1.5">
          {choices.map((rupees) => {
            const difference = (rupees - defaultRupees) * 100;
            return (
              <Radio
                key={rupees}
                value={String(rupees)}
                aria-label={`${formatMoney(lkr(rupees))}, ${m.differenceFor(difference)}`}
                className={`${PILL} h-auto! flex-col items-start gap-0! rounded-2xl! py-2`}
              >
                <span className="font-semibold tabular-nums">{formatMoney(lkr(rupees))}</span>
                <span
                  className={`text-xs tabular-nums ${difference > 0 ? "text-[color-mix(in_oklab,var(--tt-hue-money)_75%,black)]" : "text-muted"}`}
                >
                  {m.difference(difference)}
                </span>
              </Radio>
            );
          })}
          <Radio
            value={OTHER}
            className={`${PILL} h-auto! justify-center rounded-2xl! border-dashed py-2`}
          >
            {m.flow.otherPrice}
          </Radio>
        </div>
        {isInvalid && !isOther && (
          <FieldError className="text-sm text-danger">{m.priceInvalid}</FieldError>
        )}
      </RadioGroup>
      {isOther && (
        <TextField
          name="price"
          autoFocus
          value={value}
          onChange={onChange}
          isInvalid={isInvalid}
          className="animate-tt-rise sm:max-w-64"
        >
          <Label>{m.rulePriceLabel}</Label>
          <Input inputMode="numeric" className="tabular-nums" />
          <FieldError>{m.priceInvalid}</FieldError>
        </TextField>
      )}
      <p className="inline-flex items-center gap-1.5 text-xs text-muted">
        <Tag aria-hidden size={13} />
        {m.defaultPriceTitle} {formatMoney(defaultPrice)}
      </p>
    </div>
  );
}
