import { Popover, RangeCalendar, Spinner, Tooltip } from "@heroui/react";
import { parseDate } from "@internationalized/date";
import type { HistoryEntry } from "@turftap/contract/client";
import { addDays } from "@turftap/ui";
import { CalendarRange, History } from "lucide-react";
import { type CSSProperties, type ReactNode, useState } from "react";
import { Radio, RadioGroup } from "react-aria-components";

import { CountUp } from "../../components/CountUp";
import { SUBJECT_LOOK } from "../../components/historyLook";
import { HUE_CLASS, HUE_COLOUR, type Hue } from "../../components/look";
import { TRACK_PILL } from "../../components/Pills";
import { SkeletonLine } from "../../components/SkeletonRows";
import m from "../../i18n/en/history";
import { daysOf, type HistoryChoice, PERIODS, type Period } from "./useHistoryList";

type Props = {
  choice: HistoryChoice;
  onChange: (choice: HistoryChoice) => void;
  /** Today on the venue's clock; missing until the venues load. */
  today: string | undefined;
  /** `undefined` until the first list arrives. */
  total: number | undefined;
  /** The newest entries shown, for the line of what happened lately. */
  recent: HistoryEntry[];
  /** A narrowed list is on its way; the old one stays dimmed until then. */
  isUpdating: boolean;
  /** The other filters, on screens too narrow for the side panel. */
  filters?: ReactNode;
};

/** HIS-03: how many changes the list holds and when; it takes the hue of the kind picked. */
export function HistoryHero({
  choice,
  onChange,
  today,
  total,
  recent,
  isUpdating,
  filters,
}: Props) {
  const days = today ? daysOf(choice, today) : undefined;
  const kind = choice.subjectType ? SUBJECT_LOOK[choice.subjectType] : undefined;
  const Icon = kind?.icon ?? History;
  return (
    <section
      className={`@container relative isolate animate-tt-card-in overflow-hidden tt-surface px-5 py-6 sm:px-7 ${HUE_CLASS[kind?.hue ?? "booking"]}`}
    >
      <Glow hue={kind?.hue ?? "booking"} />
      <div className="flex items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-4">
          <span
            aria-hidden
            key={choice.subjectType ?? "all"}
            className={`tt-tile-solid size-13 animate-tt-pop rounded-2xl ${HUE_CLASS[kind?.hue ?? "plain"]}`}
          >
            <Icon size={26} />
          </span>
          <div className="grid min-w-0 gap-1">
            {total === undefined ? (
              <SkeletonLine label={m.loading} className="h-9 w-44" />
            ) : (
              <p className="flex items-baseline gap-2.5">
                <span className="sr-only" aria-live="polite">
                  {m.count(total)}
                </span>
                <Total total={total} />
                <span aria-hidden className="text-lg font-medium">
                  {m.changeWord(total)}
                </span>
                <span
                  className={`self-center transition-opacity duration-(--tt-dur-2) ${isUpdating ? "opacity-100" : "opacity-0"}`}
                >
                  {isUpdating && <Spinner size="sm" color="current" aria-label={m.updating} />}
                </span>
              </p>
            )}
            <p className="min-h-5 text-sm text-muted tabular-nums">
              {days && (
                <span key={`${days.start}${days.end}`} className="inline-block animate-tt-fade">
                  {m.between(days.start, days.end)}
                </span>
              )}
            </p>
          </div>
        </div>
        <RecentLine entries={recent} />
      </div>
      <div className="mt-5">
        <WhenTrack choice={choice} onChange={onChange} today={today} />
      </div>
      {filters && <div className="mt-4 border-t border-[var(--tt-line)] pt-4">{filters}</div>}
    </section>
  );
}

/** Counts up on arrival; after that a new total pops in instead of counting from zero again. */
function Total({ total }: { total: number }) {
  const [first] = useState(total);
  const [hasChanged, setChanged] = useState(false);
  if (!hasChanged && total !== first) setChanged(true);
  return (
    <span
      aria-hidden
      key={hasChanged ? total : "first"}
      className={`text-4xl leading-none font-semibold tracking-tight tabular-nums ${hasChanged ? "animate-tt-pop" : ""}`}
    >
      {hasChanged ? total : <CountUp value={total} />}
    </span>
  );
}

/** The hero's wash; a new hue fades in over the old one instead of switching at once. */
function Glow({ hue }: { hue: Hue }) {
  const [layers, setLayers] = useState<Hue[]>([hue]);
  if (layers.at(-1) !== hue) setLayers([layers.at(-1)!, hue]);
  return layers.map((one, index) => (
    <span
      key={`${one}-${index}`}
      aria-hidden
      className={`pointer-events-none absolute inset-0 -z-10 tt-glow ${HUE_CLASS[one]} ${index > 0 ? "animate-[tt-fade_var(--tt-dur-3)_var(--tt-ease)_both]" : ""}`}
    />
  ));
}

/** When, as one track: the usual periods, then a calendar for any days. */
function WhenTrack({ choice, onChange, today }: Pick<Props, "choice" | "onChange" | "today">) {
  return (
    <RadioGroup
      name="period"
      orientation="horizontal"
      aria-label={m.filters.when}
      value={choice.period === "days" ? null : choice.period}
      onChange={(period) => onChange({ ...choice, period: period as Period, days: undefined })}
      className="flex min-w-0"
    >
      <div className="flex max-w-full items-center gap-1 rounded-full border border-[var(--tt-line)] bg-[var(--tt-panel)]/80 p-1 backdrop-blur-sm @max-sm:w-full">
        {PERIODS.map((period) => (
          <Radio
            key={period}
            value={period}
            aria-label={m.filters.periods[period]}
            className={`${TRACK_PILL} @max-sm:flex-1 @max-sm:justify-center @max-sm:px-2 @max-xl:px-3`}
          >
            <span className="@xl:hidden">{m.filters.shortPeriods[period]}</span>
            <span className="@max-xl:hidden">{m.filters.periods[period]}</span>
          </Radio>
        ))}
        {today && <DaysPicker choice={choice} onChange={onChange} today={today} />}
      </div>
    </RadioGroup>
  );
}

function DaysPicker({
  choice,
  onChange,
  today,
}: Pick<Props, "choice" | "onChange"> & { today: string }) {
  const [isOpen, setOpen] = useState(false);
  const picked = choice.period === "days" ? choice.days : undefined;
  return (
    <Popover isOpen={isOpen} onOpenChange={setOpen}>
      <Tooltip delay={TOOLTIP_DELAY_MS}>
        <Popover.Trigger
          aria-label={m.filters.pickDays}
          className={`${TRACK_PILL} shrink-0 px-2.5 ${picked ? "bg-accent text-accent-foreground shadow-[0_6px_14px_-6px_var(--accent)] hover:bg-accent hover:text-accent-foreground" : ""}`}
        >
          <CalendarRange aria-hidden size={16} />
          <span className="hidden @xl:inline">{m.filters.pickDays}</span>
        </Popover.Trigger>
        <Tooltip.Content placement="top">{m.filters.pickDays}</Tooltip.Content>
      </Tooltip>
      <Popover.Content placement="bottom end" className="p-0">
        <Popover.Dialog aria-label={m.filters.pickDays} className="p-3">
          <RangeCalendar
            aria-label={m.filters.pickDays}
            firstDayOfWeek="mon"
            maxValue={parseDate(today)}
            defaultFocusedValue={parseDate(picked?.end ?? addDays(today, -LOOK_BACK_DAYS))}
            value={picked ? { start: parseDate(picked.start), end: parseDate(picked.end) } : null}
            onChange={(range) => {
              if (!range) return;
              onChange({
                ...choice,
                period: "days",
                days: { start: range.start.toString(), end: range.end.toString() },
              });
              setOpen(false);
            }}
          >
            <RangeCalendar.Header>
              <RangeCalendar.Heading />
              <RangeCalendar.NavButton slot="previous" />
              <RangeCalendar.NavButton slot="next" />
            </RangeCalendar.Header>
            <RangeCalendar.Grid>
              <RangeCalendar.GridHeader>
                {(day) => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}
              </RangeCalendar.GridHeader>
              <RangeCalendar.GridBody>
                {(day) => <RangeCalendar.Cell date={day} />}
              </RangeCalendar.GridBody>
            </RangeCalendar.Grid>
          </RangeCalendar>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}

const TOOLTIP_DELAY_MS = 300;
/** The calendar opens on the month of two weeks ago, so early in a month the last one shows. */
const LOOK_BACK_DAYS = 14;
const RECENT_DOTS = 24;
const LINE_WIDTH = 320;
const LINE_HEIGHT = 88;
const DOT_STAGGER_MS = 35;
const DOTS_START_MS = 350;
/** The newest dot breathes while its change is this fresh: "something just happened". */
const FRESH_MINUTES = 15;
const MINUTE_MS = 60_000;

const waveY = (x: number) => LINE_HEIGHT / 2 + 15 * Math.sin(x / 42);
const WAVE = Array.from({ length: LINE_WIDTH / 8 + 1 }, (_, step) => {
  const x = step * 8;
  return `${step === 0 ? "M" : "L"}${x} ${waveY(x).toFixed(1)}`;
}).join(" ");

/** The latest changes as dots along a line, each in its kind's hue, newest on the right. */
function RecentLine({ entries }: { entries: HistoryEntry[] }) {
  const [now] = useState(() => Date.now());
  const dots = entries.slice(0, RECENT_DOTS).reverse();
  const newest = dots.at(-1);
  const isFresh =
    !!newest && now - new Date(newest.createdAt).getTime() < FRESH_MINUTES * MINUTE_MS;
  const gap = (LINE_WIDTH - 24) / Math.max(1, RECENT_DOTS - 1);
  const start = LINE_WIDTH - 12 - gap * (dots.length - 1);
  return (
    <svg
      aria-hidden
      key={`${newest?.id}-${dots.length}`}
      viewBox={`0 0 ${LINE_WIDTH} ${LINE_HEIGHT}`}
      className="pointer-events-none -my-4 hidden h-[5.5rem] w-80 shrink-0 [mask-image:linear-gradient(to_right,transparent,black_35%)] @2xl:block"
    >
      <path
        d={WAVE}
        fill="none"
        stroke="var(--tt-hue)"
        strokeOpacity={0.3}
        strokeWidth={1.5}
        pathLength={1}
        strokeDasharray={1}
        className="animate-tt-draw"
      />
      {dots.map((entry, index) => {
        const x = start + index * gap;
        const isNewest = index === dots.length - 1;
        const style = {
          animationDelay: `${DOTS_START_MS + index * DOT_STAGGER_MS}ms`,
          transformBox: "fill-box",
          transformOrigin: "center",
        } as CSSProperties;
        const colour = HUE_COLOUR[SUBJECT_LOOK[entry.subjectType].hue];
        return (
          <g key={entry.id}>
            {isNewest && isFresh && (
              <circle
                cx={x}
                cy={waveY(x)}
                r={7}
                fill={colour}
                className="animate-tt-breathe"
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
              />
            )}
            <circle
              cx={x}
              cy={waveY(x)}
              r={isNewest ? 7 : 4.5}
              fill={colour}
              stroke="var(--tt-panel)"
              strokeWidth={2}
              className="animate-tt-pop"
              style={style}
            />
          </g>
        );
      })}
    </svg>
  );
}
