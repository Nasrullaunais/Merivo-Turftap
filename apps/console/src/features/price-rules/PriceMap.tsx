import { localTimeAt, type OpeningHours } from "@turftap/contract";
import type { Money, PriceRule } from "@turftap/contract/client";
import { formatMoney } from "@turftap/ui";
import { Plus } from "lucide-react";
import { useRef } from "react";

import { useElementWidth } from "../../components/useElementWidth";
import m from "../../i18n/en/prices";
import {
  dayRuns,
  mapSpan,
  priceShade,
  type Run,
  shownAmounts,
  type Span,
  WEEKDAYS,
} from "./priceMap";

/** What is lit: one rule, or every stretch at the default price. */
export type Highlight = { rule: number } | { amount: number };

/** A rule being added, drawn over the week as a dashed outline before it is saved. */
export type Draft = {
  weekdays: number[];
  from: number;
  to: number;
  price?: Money;
  clashes: boolean;
};

const MINUTES_PER_HOUR = 60;
/** A bar narrower than this shows its price only in the legend. */
const LABEL_MIN_PX = 44;
const TICK_HOURS = [1, 2, 3, 6];
const TICK_MIN_PX = 30;
const ROW_STAGGER_MS = 45;
/** The rule being made has no id yet; the week splits around it so prices beside it stay readable. */
const DRAFT_ID = -1;

type Props = {
  rules: PriceRule[];
  defaultPrice: Money;
  openingHours: OpeningHours[];
  /** The Start Interval: prices change only on it. */
  step: number;
  /** Today's weekday and minute on the venue's clock: its row is marked, with a line at now. */
  today?: { weekday: number; minute: number };
  highlight?: Highlight;
  onHighlight: (highlight?: Highlight) => void;
  draft?: Draft;
  /** Rules added on this visit: their stretches flash once. */
  landed: Set<number>;
  /** A stretch was pressed: a rule's lights its card, a default one starts a rule there. */
  onPick?: (pick: { weekday: number; run: Run }) => void;
  /** Default stretches can be pressed to price them differently. */
  canAdd?: boolean;
};

const matches = (run: Run, highlight?: Highlight) =>
  !!highlight &&
  !run.closed &&
  ("rule" in highlight
    ? run.ruleId === highlight.rule
    : run.ruleId === undefined && run.price?.amount === highlight.amount);

/** VEN-05: the week as rows of hours, each stretch shaded by its price, so dear times stand out. */
export function PriceMap(props: Props) {
  const { rules, defaultPrice, openingHours, step, today, highlight, draft } = props;
  const span = mapSpan(openingHours, rules);
  const ruler = useRef<HTMLDivElement>(null);
  const width = useElementWidth(ruler);
  const minutes = span.to - span.from;
  const pxOf = (length: number) => (length / minutes) * width;
  const at = (minute: number) => `${((minute - span.from) / minutes) * 100}%`;
  const amounts = shownAmounts(rules, defaultPrice, draft?.price);
  const priced = draft
    ? [
        ...rules,
        {
          id: DRAFT_ID,
          weekdays: draft.weekdays,
          startTime: localTimeAt(draft.from),
          endTime: localTimeAt(draft.to),
          price: draft.price ?? defaultPrice,
        },
      ]
    : rules;
  const days = WEEKDAYS.map((weekday) => ({
    weekday,
    runs: dayRuns(weekday, { span, step, openingHours, rules: priced, defaultPrice }),
  }));
  const hasClosed = days.some((day) => day.runs.some((run) => run.closed));

  return (
    <figure aria-label={m.map.label} className="grid gap-3">
      <div className="grid grid-cols-[2.25rem_minmax(0,1fr)] items-center gap-x-2.5 gap-y-1.5 sm:grid-cols-[2.5rem_minmax(0,1fr)]">
        <span />
        <div ref={ruler} aria-hidden className="relative h-4">
          <Ticks span={span} pxPerHour={pxOf(MINUTES_PER_HOUR)} at={at} />
        </div>
        {days.map(({ weekday, runs }, index) => {
          const isToday = today?.weekday === weekday;
          return (
            <DayRow
              key={weekday}
              index={index}
              weekday={weekday}
              isToday={isToday}
              runs={runs}
              amounts={amounts}
              at={at}
              pxOf={pxOf}
              nowAt={isToday ? today?.minute : undefined}
              span={span}
              highlight={highlight}
              onHighlight={props.onHighlight}
              draft={draft?.weekdays.includes(weekday) ? draft : undefined}
              landed={props.landed}
              onPick={props.onPick}
              canAdd={!!props.canAdd}
            />
          );
        })}
      </div>
      <ul
        aria-label={m.map.legend}
        className="flex flex-wrap items-center gap-1 text-xs sm:ps-[3.125rem]"
      >
        {amounts.map((amount) => {
          const isDefault = amount === defaultPrice.amount;
          const lit = !!highlight && "amount" in highlight && highlight.amount === amount;
          return (
            <li
              key={amount}
              onPointerEnter={() => props.onHighlight(isDefault ? { amount } : undefined)}
              onPointerLeave={() => props.onHighlight(undefined)}
              className={`inline-flex h-7 animate-tt-pop items-center gap-1.5 rounded-full px-2 tt-t1 ${isDefault ? "hover:bg-[var(--tt-hover)]" : ""} ${lit ? "bg-[var(--tt-hover)]" : ""}`}
            >
              <span
                aria-hidden
                className="size-3.5 rounded-[5px] transition-[background-color] duration-(--tt-dur-3)"
                style={priceShade(amount, amounts)}
              />
              <span className="font-semibold tabular-nums">
                {formatMoney({ amount, currency: defaultPrice.currency })}
              </span>
              {isDefault && <span className="text-muted">{m.map.default}</span>}
            </li>
          );
        })}
        {hasClosed && (
          <li className="inline-flex h-7 items-center gap-1.5 px-2 text-muted">
            <span
              aria-hidden
              className="size-3.5 rounded-[5px] bg-[var(--tt-field)] tt-striped tt-tone-off"
            />
            {m.map.closed}
          </li>
        )}
      </ul>
    </figure>
  );
}

function Ticks({
  span,
  pxPerHour,
  at,
}: {
  span: Span;
  pxPerHour: number;
  at: (minute: number) => string;
}) {
  if (!pxPerHour) return null;
  const hours = TICK_HOURS.find((count) => count * pxPerHour >= TICK_MIN_PX) ?? TICK_HOURS.at(-1)!;
  const every = hours * MINUTES_PER_HOUR;
  const first = Math.ceil(span.from / every) * every;
  const ticks = Array.from(
    { length: Math.floor((span.to - first) / every) + 1 },
    (_, index) => first + index * every,
  );
  return ticks.map((minute) => (
    <span
      key={minute}
      className={`absolute text-[0.7rem] leading-4 text-muted tabular-nums ${minute === span.from ? "" : minute === span.to ? "-translate-x-full" : "-translate-x-1/2"}`}
      style={{ left: at(minute) }}
    >
      {localTimeAt(minute).slice(0, 2)}
    </span>
  ));
}

type RowProps = {
  index: number;
  weekday: number;
  isToday: boolean;
  runs: Run[];
  amounts: number[];
  at: (minute: number) => string;
  pxOf: (length: number) => number;
  nowAt?: number;
  span: Span;
  highlight?: Highlight;
  onHighlight: (highlight?: Highlight) => void;
  draft?: Draft;
  landed: Set<number>;
  onPick?: Props["onPick"];
  canAdd: boolean;
};

function DayRow(props: RowProps) {
  const { weekday, runs, at, pxOf, highlight, draft, span } = props;
  const name = m.weekdayNames[weekday - 1]!;
  const spoken = m.map.day(
    props.isToday ? `${name} (${m.map.today})` : name,
    runs.map((run) =>
      m.map.part(
        localTimeAt(run.from),
        localTimeAt(run.to),
        run.price ? formatMoney(run.price) : null,
      ),
    ),
  );
  const widthOf = (from: number, to: number) => at(to - from + span.from);
  const showNow = props.nowAt !== undefined && props.nowAt >= span.from && props.nowAt < span.to;
  return (
    <>
      <span
        aria-hidden
        className={`inline-flex items-center gap-1 text-xs ${props.isToday ? "font-semibold text-accent" : "font-medium text-muted"}`}
      >
        {m.weekdays[weekday - 1]}
      </span>
      <div
        className={`relative h-8 rounded-lg bg-[var(--tt-field)] sm:h-9 ${props.isToday ? "outline-2 outline-offset-2 outline-accent/35" : ""}`}
      >
        <span className="sr-only">{spoken}</span>
        <div
          aria-hidden
          className="absolute inset-0 animate-tt-reveal"
          style={{ animationDelay: `${props.index * ROW_STAGGER_MS}ms` }}
        >
          {runs.map((run) => {
            const isDraft = run.ruleId === DRAFT_ID;
            const lit = matches(run, highlight);
            const dim = !!highlight && !lit;
            const canPick =
              !!props.onPick &&
              !run.closed &&
              !isDraft &&
              (run.ruleId !== undefined || props.canAdd);
            const isFreeToPrice = canPick && run.ruleId === undefined;
            const lightUp = () =>
              !run.closed &&
              !isDraft &&
              props.onHighlight(
                run.ruleId !== undefined ? { rule: run.ruleId } : { amount: run.price!.amount },
              );
            return (
              <span
                key={run.from}
                onPointerEnter={lightUp}
                onPointerLeave={() => props.onHighlight(undefined)}
                onClick={canPick ? () => props.onPick?.({ weekday, run }) : undefined}
                className={`group/run absolute inset-y-0 grid place-items-center overflow-hidden rounded-md text-[0.7rem] font-semibold tabular-nums transition-[opacity,box-shadow,background-color,color,scale] duration-(--tt-dur-2) ease-(--tt-ease) ${run.closed ? "bg-[var(--tt-field)] tt-striped tt-tone-off" : ""} ${canPick ? "cursor-pointer active:scale-y-90" : ""} ${dim ? "opacity-35" : ""} ${lit ? "z-10 shadow-[0_0_0_2px_var(--tt-panel),0_0_0_4px_color-mix(in_oklab,var(--tt-hue-money)_55%,transparent)]" : ""}`}
                style={{
                  left: `calc(${at(run.from)} + 1px)`,
                  width: `calc(${widthOf(run.from, run.to)} - 2px)`,
                  ...(run.price && priceShade(run.price.amount, props.amounts)),
                }}
              >
                {run.price && !isDraft && pxOf(run.to - run.from) >= LABEL_MIN_PX && (
                  <span
                    className={`truncate px-1 ${isFreeToPrice ? "transition-opacity duration-(--tt-dur-1) group-hover/run:opacity-0" : ""}`}
                  >
                    {m.map.short(run.price.amount)}
                  </span>
                )}
                {isFreeToPrice && (
                  <span className="pointer-events-none absolute inset-0 grid place-items-center rounded-md border-2 border-dashed border-accent bg-accent-soft text-accent-soft-foreground opacity-0 transition-opacity duration-(--tt-dur-1) group-hover/run:opacity-100">
                    <span className="inline-flex items-center gap-0.5 truncate px-1">
                      <Plus aria-hidden size={13} className="shrink-0" />
                      {pxOf(run.to - run.from) >= LABEL_MIN_PX * 2 && m.map.priceIt}
                    </span>
                  </span>
                )}
                {run.ruleId !== undefined && props.landed.has(run.ruleId) && (
                  <span className="pointer-events-none absolute inset-0 tt-landed" />
                )}
              </span>
            );
          })}
        </div>
        {draft && (
          <span
            aria-hidden
            className={`pointer-events-none absolute -inset-y-0.5 z-20 grid animate-tt-fade place-items-center overflow-hidden rounded-lg border-2 border-dashed text-[0.7rem] font-bold tabular-nums transition-[left,width,background-color,border-color,color] duration-(--tt-dur-2) ease-(--tt-ease) ${draft.clashes ? "border-[var(--tt-tone)] bg-[color-mix(in_oklab,var(--tt-tone)_14%,var(--tt-panel))] tt-striped tt-tone-bad tt-tone-text" : "border-accent text-accent-soft-foreground"}`}
            style={{
              left: at(draft.from),
              width: widthOf(draft.from, draft.to),
              ...(!draft.clashes &&
                (draft.price
                  ? priceShade(draft.price.amount, props.amounts)
                  : {
                      backgroundColor: "color-mix(in oklab, var(--accent) 18%, var(--tt-panel))",
                    })),
            }}
          >
            {draft.price && pxOf(draft.to - draft.from) >= LABEL_MIN_PX && (
              <span className="truncate px-1">{m.map.short(draft.price.amount)}</span>
            )}
          </span>
        )}
        {showNow && (
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-y-1 z-30 w-0.5 -translate-x-1/2 rounded-full bg-[var(--tt-tone-bad)]"
            style={{ left: at(props.nowAt!) }}
          >
            <span className="absolute -top-1 left-1/2 size-2 -translate-x-1/2 rounded-full bg-[var(--tt-tone-bad)]" />
          </span>
        )}
      </div>
    </>
  );
}
