import { Skeleton, Tooltip } from "@heroui/react";
import type { BlockedTime, Venue } from "@turftap/contract/client";
import { addDays, daysFrom, onVenueClock } from "@turftap/ui";
import { Ban, LockOpen, Plus } from "lucide-react";
import { useState } from "react";
import { Focusable } from "react-aria-components";

import { DateStub } from "../../components/DateStub";
import { IconAction } from "../../components/IconAction";
import { sweepIndex } from "../../components/look";
import { Row, Rows } from "../../components/Rows";
import { EmptyLine, Section } from "../../components/Section";
import { SkeletonRows } from "../../components/SkeletonRows";
import { usePresence } from "../../components/usePresence";
import m from "../../i18n/en/blockedTimes";
import { useResourceVenue } from "../../lib/resources/useResourceVenue";
import { useNow } from "../../lib/time/useNow";
import { openSpan, partsOn, type Span, weekSpan } from "./blockModel";
import { useBlockedTimes, useClosedDays } from "./useBlockedTimes";
import { useUnblockTime } from "./useChangeBlockedTimes";

const DAYS_SHOWN = 14;

type Props = {
  resourceId: number;
  canUnblock: boolean;
  /** Opens the step-by-step block, on a day when one was pressed; absent for those who can't. */
  onBlock?: (date?: string) => void;
};

/** VEN-07: the next two weeks at a glance, then each Blocked Time that hasn't ended. */
export function BlockedTimeList({ resourceId, canUnblock, onBlock }: Props) {
  const { data: blocks } = useBlockedTimes(resourceId);
  const { venue } = useResourceVenue(resourceId);
  // Pressing a day's column makes its rows flash, so the eye finds them.
  const [pointed, setPointed] = useState<{ date: string; at: number }>();

  return (
    <Section lively hue="plain" icon={Ban} title={m.title} count={blocks?.length}>
      {!blocks || !venue ? (
        <div className="grid gap-3 p-4">
          <Skeleton className="h-28 rounded-2xl" />
          <SkeletonRows label={m.loading} rows={2} />
        </div>
      ) : (
        <>
          <div className="p-3 sm:p-4">
            <TwoWeeks
              venue={venue}
              blocks={blocks}
              onBlock={onBlock}
              onShow={(date) => setPointed({ date, at: Date.now() })}
            />
          </div>
          {blocks.length === 0 ? (
            <div className="border-t border-[var(--tt-line)]">
              <EmptyLine>{m.none}</EmptyLine>
            </div>
          ) : (
            <div className="border-t border-[var(--tt-line)]">
              <BlockRows blocks={blocks} venue={venue} canUnblock={canUnblock} pointed={pointed} />
            </div>
          )}
        </>
      )}
      {onBlock && (
        <div className="border-t border-[var(--tt-line)]">
          <button
            type="button"
            onClick={() => onBlock()}
            className="group flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 text-start font-medium text-accent outline-none tt-t1 hover:bg-[var(--tt-hover)] focus-visible:ring-2 focus-visible:ring-focus focus-visible:ring-inset"
          >
            <span
              aria-hidden
              className="grid size-7 place-items-center rounded-lg border border-dashed border-current transition-[background-color,rotate] duration-(--tt-dur-2) group-hover:rotate-90 group-hover:bg-accent-soft"
            >
              <Plus size={16} />
            </span>
            {m.addTitle}
          </button>
        </div>
      )}
    </Section>
  );
}

type TwoWeeksProps = {
  venue: Venue;
  blocks: BlockedTime[];
  onBlock?: (date: string) => void;
  onShow: (date: string) => void;
};

/** Fourteen days as columns from opening (top) to closing (bottom), blocked parts striped. */
function TwoWeeks({ venue, blocks, onBlock, onShow }: TwoWeeksProps) {
  const now = useNow();
  const clock = onVenueClock(now, venue.timeZone);
  const { data: closedDays } = useClosedDays(venue.id, clock.date);
  const scale = weekSpan(venue.openingHours);
  const days = Array.from({ length: DAYS_SHOWN }, (_, index) => addDays(clock.date, index));
  return (
    <ul aria-label={m.timeline.label} className="grid grid-cols-14 gap-1 tt-sweep">
      {days.map((date, index) => {
        const open = closedDays?.has(date) ? undefined : openSpan(venue.openingHours, date);
        const parts = partsOn(blocks, date, venue.timeZone);
        const count = new Set(parts.map((part) => part.item.id)).size;
        return (
          <li key={date} style={sweepIndex(index)} className="grid">
            <DayColumn
              date={date}
              isToday={index === 0}
              nowMinute={index === 0 ? clock.minute : undefined}
              open={open}
              scale={scale}
              parts={parts}
              label={!open && !count ? m.timeline.closed(date) : m.timeline.day(date, count)}
              onPress={
                count ? () => onShow(date) : open && onBlock ? () => onBlock(date) : undefined
              }
              hint={count ? undefined : open && onBlock ? m.timeline.block(date) : undefined}
            />
          </li>
        );
      })}
    </ul>
  );
}

type ColumnProps = {
  date: string;
  isToday: boolean;
  nowMinute?: number;
  open?: Span;
  scale: Span;
  parts: Span[];
  label: string;
  onPress?: () => void;
  hint?: string;
};

function DayColumn({
  date,
  isToday,
  nowMinute,
  open,
  scale,
  parts,
  label,
  onPress,
  hint,
}: ColumnProps) {
  const length = scale.to - scale.from;
  const top = (minute: number) =>
    `${((Math.min(Math.max(minute, scale.from), scale.to) - scale.from) / length) * 100}%`;
  const height = (from: number, to: number) =>
    `${((Math.min(to, scale.to) - Math.max(from, scale.from)) / length) * 100}%`;
  const showNow = nowMinute !== undefined && open && nowMinute >= open.from && nowMinute < open.to;
  const body = (
    <>
      <span
        aria-hidden
        className={`relative h-24 w-full overflow-hidden rounded-lg ${open ? "bg-[var(--tt-field)]" : "bg-[var(--tt-field)] tt-striped tt-tone-off opacity-70"}`}
      >
        {open && (
          <span
            className={`absolute inset-x-0 rounded-md animate-tt-fade bg-[color-mix(in_oklab,var(--tt-hue-plain)_12%,var(--tt-panel))]`}
            style={{ top: top(open.from), height: height(open.from, open.to) }}
          />
        )}
        {parts.map((part, index) => (
          <span
            key={index}
            className="absolute inset-x-0 min-h-1.5 animate-tt-pop rounded-[5px] bg-[color-mix(in_oklab,var(--tt-hue-plain)_75%,var(--tt-panel))] shadow-[0_0_0_1.5px_var(--tt-panel)]"
            style={{ top: top(part.from), height: height(part.from, part.to) }}
          />
        ))}
        {showNow && (
          <span
            className="absolute inset-x-0 h-0.5 bg-[var(--tt-tone-bad)]"
            style={{ top: top(nowMinute) }}
          />
        )}
        {onPress && !parts.length && (
          <span className="absolute inset-0 grid place-items-center text-accent opacity-0 transition-opacity duration-(--tt-dur-1) group-hover:opacity-100 group-focus-visible:opacity-100">
            <Plus size={14} />
          </span>
        )}
      </span>
      <span
        aria-hidden
        className={`grid justify-items-center leading-none ${isToday ? "font-semibold text-accent" : "text-muted"}`}
      >
        <span className="text-[0.65rem]">{m.shortDate(date).charAt(0)}</span>
        <span className="text-xs tabular-nums">{Number(date.slice(8))}</span>
      </span>
    </>
  );
  const look = "group grid min-w-0 justify-items-stretch gap-1 rounded-xl p-0.5 outline-none";
  if (!onPress)
    return (
      <span role="img" aria-label={label} className={look}>
        {body}
      </span>
    );
  return (
    <Tooltip delay={300}>
      <Focusable>
        <button
          type="button"
          aria-label={hint ?? label}
          onClick={onPress}
          className={`${look} cursor-pointer tt-t1 hover:bg-[var(--tt-hover)] focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.96]`}
        >
          {body}
        </button>
      </Focusable>
      <Tooltip.Content placement="top">{hint ?? label}</Tooltip.Content>
    </Tooltip>
  );
}

type RowsProps = {
  blocks: BlockedTime[];
  venue: Venue;
  canUnblock: boolean;
  pointed?: { date: string; at: number };
};

function BlockRows({ blocks, venue, canUnblock, pointed }: RowsProps) {
  const unblock = useUnblockTime();
  const now = useNow();
  const shown = usePresence(blocks, (block) => block.id);
  const timeZone = venue.timeZone;
  return (
    <Rows label={m.title}>
      {shown.map(({ item: block, isNew, isLeaving }, index) => {
        const window = m.window(block.startsAt, block.endsAt, timeZone);
        const startDate = m.startDate(block.startsAt, timeZone);
        const endDate = m.startDate(new Date(Date.parse(block.endsAt) - 1).toISOString(), timeZone);
        const dayCount = daysFrom(startDate, endDate) + 1;
        const isNow = Date.parse(block.startsAt) <= now.getTime();
        const isPointed = !!pointed && startDate <= pointed.date && pointed.date <= endDate;
        return (
          <Row
            key={block.id}
            index={index}
            landed={isNew}
            leaving={isLeaving}
            lead={
              <span className="relative">
                <DateStub date={startDate} label={window} />
                {isPointed && (
                  <span
                    key={pointed.at}
                    aria-hidden
                    className="pointer-events-none absolute -inset-1 rounded-xl tt-flash tt-hue-plain"
                  />
                )}
              </span>
            }
            title={
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span aria-hidden className="tabular-nums">
                  {m.hours(block.startsAt, block.endsAt, timeZone)}
                </span>
                {isNow && (
                  <span className="tt-pill tt-tone-off">
                    <span className="relative flex size-2">
                      <span className="absolute inset-0 animate-tt-breathe rounded-full bg-[var(--tt-tone)]" />
                      <span className="tt-dot size-2" />
                    </span>
                    {m.now}
                  </span>
                )}
              </span>
            }
            detail={
              <>
                {dayCount > 1 ? (
                  <span className="tabular-nums">{m.days(dayCount)}</span>
                ) : (
                  <DayBar block={block} venue={venue} date={startDate} />
                )}
                {block.reason && <span className="truncate">{block.reason}</span>}
              </>
            }
            end={
              canUnblock && (
                <IconAction
                  icon={LockOpen}
                  label={m.unblockFor(window)}
                  hint={m.unblock}
                  isPending={unblock.isPending && unblock.variables?.path.id === block.id}
                  onPress={() => unblock.mutate({ path: { id: block.id } })}
                />
              )
            }
          />
        );
      })}
    </Rows>
  );
}

const DAY_BAR_REM = 5;

/** The day's opening hours as a thin bar with the blocked part striped, so its size reads at once. */
function DayBar({ block, venue, date }: { block: BlockedTime; venue: Venue; date: string }) {
  const open = openSpan(venue.openingHours, date) ?? weekSpan(venue.openingHours);
  const [part] = partsOn([block], date, venue.timeZone);
  if (!part || open.to <= open.from) return null;
  const at = (minute: number) =>
    `${((Math.min(Math.max(minute, open.from), open.to) - open.from) / (open.to - open.from)) * 100}%`;
  return (
    <span
      aria-hidden
      className="relative mt-1.5 inline-block h-2 shrink-0 overflow-hidden rounded-full bg-[var(--tt-field)]"
      style={{ width: `${DAY_BAR_REM}rem` }}
    >
      <span
        className="absolute inset-y-0 animate-tt-reveal rounded-full bg-[color-mix(in_oklab,var(--tt-hue-plain)_60%,var(--tt-panel))]"
        style={{ left: at(part.from), right: `calc(100% - ${at(part.to)})` }}
      />
    </span>
  );
}
