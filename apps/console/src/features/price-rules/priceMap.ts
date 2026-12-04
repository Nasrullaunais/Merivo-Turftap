import { dayMinuteOf, type OpenStretch, stretchesOf } from "@turftap/contract";
import type { Money, PriceRule } from "@turftap/contract/client";
import type { CSSProperties } from "react";

import m from "../../i18n/en/prices";

export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
export const WEEKEND = [6, 7];
export const WORK_DAYS = [1, 2, 3, 4, 5];
const MINUTES_PER_HOUR = 60;
const MINUTES_PER_DAY = 24 * MINUTES_PER_HOUR;
const NOON = 12 * MINUTES_PER_HOUR;
const EVENING = 18 * MINUTES_PER_HOUR;

/** The hours a day runs from and to, in minutes from its midnight; past 1440 is after midnight. */
export type Span = { from: number; to: number };

/** A rule as it is being made: its days and hours, before it has a price or an id. */
export type RuleShape = { weekdays: number[]; startTime: string; endTime: string };

/** A stretch of one day with one price; `closed` when the venue isn't open then. */
export type Run = { from: number; to: number; closed: boolean; ruleId?: number; price?: Money };

/** The hours worth showing: earliest opening to latest closing in whole hours, widened to fit every rule. */
export function mapSpan(openingHours: OpenStretch[], rules: RuleShape[]): Span {
  const starts = [
    ...openingHours.map((day) => dayMinuteOf(day.opens)),
    ...rules.map((rule) => dayMinuteOf(rule.startTime)),
  ];
  const ends = [
    ...openingHours.map((day) => dayMinuteOf(day.closes, "end")),
    ...rules.map((rule) => dayMinuteOf(rule.endTime, "end")),
  ];
  if (starts.length === 0) return { from: 0, to: MINUTES_PER_DAY };
  const from = Math.min(...starts);
  const to = Math.max(...ends);
  return {
    from: Math.floor(from / MINUTES_PER_HOUR) * MINUTES_PER_HOUR,
    to: Math.ceil(to / MINUTES_PER_HOUR) * MINUTES_PER_HOUR,
  };
}

/** What the week needs of a rule; a rule still being made has no id from the API yet. */
export type PricedShape = Pick<PriceRule, "id" | "weekdays" | "startTime" | "endTime" | "price">;

type DayInput = {
  span: Span;
  /** The Start Interval: each part of a slot is priced on its own (glossary "Price Rule"). */
  step: number;
  openingHours: OpenStretch[];
  rules: PricedShape[];
  defaultPrice: Money;
};

const covers = (rule: RuleShape, weekday: number, minute: number) =>
  rule.weekdays.includes(weekday) &&
  dayMinuteOf(rule.startTime) <= minute &&
  minute < dayMinuteOf(rule.endTime, "end");

/** One weekday across the span as runs of the same price, the way a booking would be charged. */
export function dayRuns(weekday: number, input: DayInput): Run[] {
  const open = stretchesOf(input.openingHours, weekday);
  const runs: Run[] = [];
  for (let part = input.span.from; part < input.span.to; part += input.step) {
    const closed = !open.some((span) => span.start <= part && part < span.end);
    const rule = closed ? undefined : input.rules.find((one) => covers(one, weekday, part));
    const last = runs.at(-1);
    if (last && last.closed === closed && last.ruleId === rule?.id) {
      last.to = part + input.step;
      continue;
    }
    runs.push({
      from: part,
      to: part + input.step,
      closed,
      ruleId: rule?.id,
      price: closed ? undefined : (rule?.price ?? input.defaultPrice),
    });
  }
  return runs;
}

/** How dear a price is among those shown: 0 for the cheapest, 1 for the dearest. */
export function priceLevel(amount: number, amounts: number[]) {
  const [low, high] = [Math.min(...amounts), Math.max(...amounts)];
  return high === low ? 0 : (amount - low) / (high - low);
}

/** The longest stretch of the span no rule covers on any of these days, or none when all is taken. */
export function freeStretch(
  weekdays: number[],
  rules: RuleShape[],
  span: Span,
  step: number,
): Span | undefined {
  let best: Span | undefined;
  let from: number | undefined;
  for (let minute = span.from; minute <= span.to; minute += step) {
    const isFree =
      minute < span.to && !rules.some((rule) => weekdays.some((day) => covers(rule, day, minute)));
    if (isFree && from === undefined) from = minute;
    if (!isFree && from !== undefined) {
      if (!best || minute - from > best.to - best.from) best = { from, to: minute };
      from = undefined;
    }
  }
  return best;
}

/** Rules in the order the week reads: by their first day, then by the hour they start. */
export const inWeekOrder = <T extends RuleShape>(rules: T[]) =>
  rules.toSorted(
    (a, b) =>
      Math.min(...a.weekdays) - Math.min(...b.weekdays) ||
      dayMinuteOf(a.startTime) - dayMinuteOf(b.startTime),
  );

/** Existing rules that share a day and an hour with this one; the API refuses those. */
export function clashingRules(shape: RuleShape, rules: PriceRule[]) {
  const [start, end] = [dayMinuteOf(shape.startTime), dayMinuteOf(shape.endTime, "end")];
  return rules.filter(
    (rule) =>
      rule.weekdays.some((day) => shape.weekdays.includes(day)) &&
      dayMinuteOf(rule.startTime) < end &&
      start < dayMinuteOf(rule.endTime, "end"),
  );
}

const SUGGESTED_SHARES = [0.8, 0.9, 1.1, 1.2, 1.33, 1.5];
const ROUNDING_PARTS = 2;

/** A round step for prices like this one: 500 for 4,500, 50 for 600. */
const roundStep = (rupees: number) =>
  Math.max(1, 10 ** Math.floor(Math.log10(Math.max(rupees, 1))) / ROUNDING_PARTS);

/** Prices to pick from: round ones a little under and over the default, and those other rules use. */
export function suggestedPrices(defaultRupees: number, ruleRupees: number[]) {
  const step = roundStep(defaultRupees);
  const around = SUGGESTED_SHARES.map((share) =>
    Math.max(step, Math.round((defaultRupees * share) / step) * step),
  );
  return [...new Set([...around, ...ruleRupees])]
    .filter((rupees) => rupees !== defaultRupees)
    .toSorted((a, b) => a - b);
}

/** One more or one fewer round step from a price, for the default price's stepper. */
export const stepPrice = (rupees: number, direction: 1 | -1) => {
  const step = roundStep(rupees);
  const next = (Math.round(rupees / step) + direction) * step;
  return Math.max(step, next);
};

export type TimePreset = { key: "morning" | "daytime" | "evening" | "allDay"; span: Span };

/** Usual windows inside the hours shown, on the Start Interval; any that would be empty are left out. */
export function timePresets(span: Span, step: number): TimePreset[] {
  const fit = (from: number, to: number): Span => ({
    from: Math.ceil(Math.max(from, span.from) / step) * step,
    to: Math.floor(Math.min(to, span.to) / step) * step,
  });
  const presets: TimePreset[] = [
    { key: "morning", span: fit(span.from, NOON) },
    { key: "daytime", span: fit(NOON, EVENING) },
    { key: "evening", span: fit(EVENING, span.to) },
    { key: "allDay", span: fit(span.from, span.to) },
  ];
  return presets.filter(
    (preset, index) =>
      preset.span.to > preset.span.from &&
      // A day that is all morning, say, needs only one of the two.
      !presets
        .slice(0, index)
        .some((other) => other.span.from === preset.span.from && other.span.to === preset.span.to),
  );
}

/** Weekdays as short words with runs of three or more joined: "Mon–Fri", "Sat, Sun", "Mon, Wed–Fri". */
export function daysText(weekdays: number[], names: readonly string[], everyDay: string) {
  const days = [...new Set(weekdays)].toSorted((a, b) => a - b);
  if (days.length === WEEKDAYS.length) return everyDay;
  const groups: number[][] = [];
  for (const day of days) {
    const group = groups.at(-1);
    if (group && group.at(-1) === day - 1) group.push(day);
    else groups.push([day]);
  }
  return groups
    .flatMap((group) =>
      group.length >= 3
        ? [`${names[group[0]! - 1]}–${names[group.at(-1)! - 1]}`]
        : group.map((day) => names[day - 1]!),
    )
    .join(", ");
}

const LIGHTEST_SHARE = 14;
const DARKEST_SHARE = 78;
const SINGLE_PRICE_SHARE = 22;
// The deepest shade the usual dark text reads on at 4.5:1; darker cells get a deeper text.
const DARK_TEXT_UNTIL = 58;

/** A price's colour: the money hue, deeper the dearer it is among the prices shown. */
export function priceShade(amount: number, amounts: number[]): CSSProperties {
  const share =
    new Set(amounts).size < 2
      ? SINGLE_PRICE_SHARE
      : LIGHTEST_SHARE + priceLevel(amount, amounts) * (DARKEST_SHARE - LIGHTEST_SHARE);
  return {
    backgroundColor: `color-mix(in oklab, var(--tt-hue-money) ${share}%, var(--tt-panel))`,
    color: `color-mix(in oklab, var(--tt-hue-money) ${share <= DARK_TEXT_UNTIL ? 70 : 30}%, black)`,
  };
}

/** Every price a week of these rules charges, cheapest first. */
export function shownAmounts(rules: PriceRule[], defaultPrice: Money, draft?: Money) {
  const all = [defaultPrice.amount, ...rules.map((rule) => rule.price.amount)];
  if (draft) all.push(draft.amount);
  return [...new Set(all)].toSorted((a, b) => a - b);
}

/** "Sat, Sun 18:00–22:00", the way the API names a rule when it refuses a clash. */
export const describeRule = (rule: Pick<PriceRule, "weekdays" | "startTime" | "endTime">) =>
  m.rule(daysText(rule.weekdays, m.weekdays, m.everyDay), rule.startTime, rule.endTime);
