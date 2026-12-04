import { Skeleton } from "@heroui/react";
import { DAY_STARTS_AT_MINUTE } from "@turftap/contract";
import type { Money, Resource } from "@turftap/contract/client";
import { addDays, onVenueClock, weekdayOf } from "@turftap/ui";
import { Plus, Tag } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Collapse } from "../../components/Collapse";
import { EmptyLine, Section } from "../../components/Section";
import { SkeletonCards } from "../../components/SkeletonRows";
import { SmoothHeight } from "../../components/SmoothHeight";
import m from "../../i18n/en/prices";
import { useResourceVenue } from "../../lib/resources/useResourceVenue";
import { useNow } from "../../lib/time/useNow";
import { AddPriceRuleFlow } from "./AddPriceRuleFlow";
import { DefaultPrice } from "./DefaultPrice";
import { type Draft, type Highlight, PriceMap } from "./PriceMap";
import { dayRuns, mapSpan, type Run, shownAmounts, type Span, WEEKDAYS } from "./priceMap";
import { PriceRuleCards } from "./PriceRuleCards";
import { usePriceRules } from "./usePriceRules";

const MAP_ROWS = 7;

/** As long as `Collapse` takes to unfold (--tt-dur-3). */
const UNFOLD_MS = 320;

type Seed = { round: number; weekdays: number[]; hours: Span };

type Props = {
  resourceId: number;
  canChangeDefault: boolean;
  canAdd: boolean;
  canDelete: boolean;
};

/** VEN-05: the default price, the week shaded by price, each Price Rule, and adding one. */
const MINUTES_PER_DAY = 24 * 60;

/** Before 04:00 it is still the night before on the week (ADR 0015). */
const dayNow = ({ date, minute }: { date: string; minute: number }) =>
  minute < DAY_STARTS_AT_MINUTE
    ? { weekday: weekdayOf(addDays(date, -1)), minute: minute + MINUTES_PER_DAY }
    : { weekday: weekdayOf(date), minute };

export function PriceBoard({ resourceId, ...can }: Props) {
  const { resource, venue } = useResourceVenue(resourceId);
  const { data: rules } = usePriceRules(resourceId);
  return (
    <Section lively hue="money" icon={Tag} title={m.title} count={rules?.length}>
      {resource && venue && rules ? (
        <Board resource={resource} venue={venue} rules={rules} {...can} />
      ) : (
        <div role="status" aria-label={m.map.loading} className="grid gap-5 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <Skeleton className="size-12 rounded-2xl" />
            <div className="grid gap-1.5">
              <Skeleton className="h-3 w-24 rounded-md" />
              <Skeleton className="h-7 w-36 rounded-lg" />
            </div>
          </div>
          <div className="grid gap-1.5">
            {Array.from({ length: MAP_ROWS }, (_, index) => (
              <Skeleton key={index} className="ms-12 h-8 rounded-lg sm:h-9" />
            ))}
          </div>
          <SkeletonCards label={m.rulesLoading} cards={2} min="15rem" />
        </div>
      )}
    </Section>
  );
}

type BoardProps = Omit<Props, "resourceId"> & {
  resource: Resource;
  venue: NonNullable<ReturnType<typeof useResourceVenue>["venue"]>;
  rules: NonNullable<ReturnType<typeof usePriceRules>["data"]>;
};

function Board({ resource, venue, rules, canChangeDefault, canAdd, canDelete }: BoardProps) {
  const [highlight, setHighlight] = useState<Highlight>();
  const [draft, setDraft] = useState<Draft>();
  const [draftDefault, setDraftDefault] = useState<Money>();
  const [landed, setLanded] = useState<Set<number>>(new Set());
  const [isAdding, setAdding] = useState(false);
  // A default stretch pressed on the week starts a fresh rule with its days and hours answered.
  const [seed, setSeed] = useState<Seed>();
  const [pointed, setPointed] = useState<{ rule: number; at: number }>();
  const formId = useId();
  const adder = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!seed) return;
    // Once the flow has unfolded, bring its question into view (it may be below the fold).
    const timer = setTimeout(
      () => adder.current?.scrollIntoView?.({ behavior: "smooth", block: "nearest" }),
      UNFOLD_MS,
    );
    return () => clearTimeout(timer);
  }, [seed]);
  const now = useNow();
  const clock = onVenueClock(now, venue.timeZone);
  const defaultPrice = draftDefault ?? resource.price;
  const span = mapSpan(venue.openingHours, rules);
  const amounts = shownAmounts(rules, defaultPrice, draft?.price);
  const runsOf = (weekday: number) =>
    dayRuns(weekday, {
      span,
      step: resource.startIntervalMinutes,
      openingHours: venue.openingHours,
      rules,
      defaultPrice,
    });
  const pick = ({ weekday, run }: { weekday: number; run: Run }) => {
    if (run.ruleId !== undefined) return setPointed({ rule: run.ruleId, at: Date.now() });
    // Every day with the same default stretch is a likely part of the same rule.
    const alike: number[] = WEEKDAYS.filter((day) =>
      runsOf(day).some(
        (other) =>
          !other.closed &&
          other.ruleId === undefined &&
          other.from === run.from &&
          other.to === run.to,
      ),
    );
    setSeed((last) => ({
      round: (last?.round ?? 0) + 1,
      weekdays: alike.includes(weekday) ? alike : [weekday],
      hours: { from: run.from, to: run.to },
    }));
    setAdding(true);
  };

  return (
    <>
      <div className="grid gap-5 p-4 sm:p-5">
        <DefaultPrice resource={resource} canChange={canChangeDefault} onDraft={setDraftDefault} />
        <PriceMap
          rules={rules}
          defaultPrice={defaultPrice}
          openingHours={venue.openingHours}
          step={resource.startIntervalMinutes}
          today={dayNow(clock)}
          highlight={highlight}
          onHighlight={setHighlight}
          draft={draft}
          landed={landed}
          onPick={pick}
          canAdd={canAdd}
        />
      </div>
      {canAdd && (
        <div ref={adder} className="scroll-mb-4 border-t border-[var(--tt-line)]">
          <h3>
            <button
              type="button"
              aria-expanded={isAdding}
              aria-controls={formId}
              onClick={() => setAdding((open) => !open)}
              className="group flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 text-start font-medium text-accent outline-none tt-t1 hover:bg-[var(--tt-hover)] focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset sm:px-5"
            >
              <span
                aria-hidden
                className="grid size-7 place-items-center rounded-lg border border-dashed border-current transition-colors duration-(--tt-dur-2) group-hover:bg-accent-soft"
              >
                <Plus
                  size={16}
                  className={`transition-transform duration-(--tt-dur-2) ${isAdding ? "rotate-45" : ""}`}
                />
              </span>
              {m.addRuleTitle}
            </button>
          </h3>
          <Collapse id={formId} isOpen={isAdding}>
            <div className="px-4 pt-1 pb-5 sm:px-5">
              <AddPriceRuleFlow
                key={seed?.round ?? 0}
                seed={seed}
                resourceId={resource.id}
                rules={rules}
                defaultPrice={resource.price}
                span={span}
                step={resource.startIntervalMinutes}
                isOpen={isAdding}
                onDraft={setDraft}
                onAdded={(id) => {
                  setLanded((ids) => new Set(ids).add(id));
                  setAdding(false);
                }}
              />
            </div>
          </Collapse>
        </div>
      )}
      <SmoothHeight>
        {rules.length > 0 ? (
          <div className="border-t border-[var(--tt-line)] p-4 sm:px-5">
            <PriceRuleCards
              rules={rules}
              defaultPrice={defaultPrice}
              amounts={amounts}
              canDelete={canDelete}
              highlight={highlight}
              onHighlight={setHighlight}
              pointed={pointed}
            />
          </div>
        ) : (
          <div className="border-t border-[var(--tt-line)]">
            <EmptyLine>{m.noRules}</EmptyLine>
          </div>
        )}
      </SmoothHeight>
    </>
  );
}
