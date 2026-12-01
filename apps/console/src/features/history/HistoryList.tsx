import { Button, Skeleton } from "@heroui/react";
import type { HistoryEntry, Venue } from "@turftap/contract/client";
import { onVenueClock } from "@turftap/ui";
import { ChevronDown, CircleDot, History, SearchX, X } from "lucide-react";
import { useState } from "react";

import { Avatar } from "../../components/Avatar";
import { EmptyState } from "../../components/EmptyState";
import { ACTOR_ICONS } from "../../components/historyLook";
import { HistoryEntries } from "../../components/HistoryTimeline";
import { LoadingButton } from "../../components/LoadingButton";
import { sweepIndex } from "../../components/look";
import { SmoothHeight } from "../../components/SmoothHeight";
import { dayHeading, type HistoryDay, useHistoryDays } from "../../components/useHistoryDays";
import m from "../../i18n/en/history";
import { type HistoryChoice, isNarrowed, type useHistoryList } from "./useHistoryList";

const SKELETON_ENTRIES = 5;
/** Faces in a day's heading before "+2". */
const FACES_SHOWN = 4;

type Props = {
  list: ReturnType<typeof useHistoryList>;
  choice: HistoryChoice;
  onClear: () => void;
  /** `undefined` until they load: each day needs its venue's clock. */
  venues: Venue[] | undefined;
  tenantTimeZone: string;
};

/** HIS-03: every change in the tenant the person may see, newest first, a day to a card. */
export function HistoryList({ list, choice, onClear, venues, tenantTimeZone }: Props) {
  // The list on screen is for this choice once its own reply is in, not while the old one waits.
  const choiceKey = JSON.stringify(choice);
  const [shownKey, setShownKey] = useState(choiceKey);
  if (!list.isPlaceholderData && shownKey !== choiceKey) setShownKey(choiceKey);
  if (!list.data || !venues) return <TimelineSkeleton />;
  const { entries, total } = list.data;
  if (entries.length === 0) {
    const narrowed = isNarrowed(choice);
    return (
      <EmptyState
        hue="plain"
        icon={narrowed ? SearchX : History}
        action={
          narrowed && (
            <Button variant="secondary" onPress={onClear}>
              <X aria-hidden size={16} />
              {m.filters.clear}
            </Button>
          )
        }
      >
        {narrowed ? m.noMatches : m.none}
      </EmptyState>
    );
  }
  const venueById = new Map(venues.map((venue) => [venue.id, venue]));
  return (
    <section
      aria-label={m.title}
      aria-busy={list.isPlaceholderData}
      className={`grid gap-5 transition-opacity duration-(--tt-dur-2) ${list.isPlaceholderData ? "opacity-55" : ""}`}
    >
      <SmoothHeight>
        {/* A new choice is a new list: it fades in and its rows rise again, from the top. */}
        <div key={shownKey} className="animate-tt-fade">
          <Days
            entries={entries}
            hasOlder={!!list.hasNextPage}
            timeZoneOf={(entry) =>
              (entry.venueId !== null && venueById.get(entry.venueId)?.timeZone) || tenantTimeZone
            }
            venueNameOf={
              venues.length > 1
                ? (entry) =>
                    entry.venueId === null ? undefined : venueById.get(entry.venueId)?.name
                : undefined
            }
          />
        </div>
      </SmoothHeight>
      <Older
        shown={entries.length}
        total={total}
        hasOlder={!!list.hasNextPage}
        isLoading={list.isFetchingNextPage}
        onMore={() => void list.fetchNextPage()}
      />
    </section>
  );
}

type DaysProps = {
  entries: HistoryEntry[];
  hasOlder: boolean;
  timeZoneOf: (entry: HistoryEntry) => string;
  venueNameOf?: (entry: HistoryEntry) => string | undefined;
};

function Days({ entries, hasOlder, timeZoneOf, venueNameOf }: DaysProps) {
  const days = useHistoryDays(entries, timeZoneOf);
  const [now] = useState(() => new Date());
  return (
    <div role="group" aria-label={m.title} className="grid gap-5">
      {days.map((day, index) => (
        <DayCard
          key={day.items[0]!.key}
          day={day}
          today={onVenueClock(now, day.timeZone).date}
          // The oldest day shown may have more changes on the next page.
          isPartial={hasOlder && index === days.length - 1}
          venueNameOf={venueNameOf}
        />
      ))}
    </div>
  );
}

type DayProps = {
  day: HistoryDay;
  today: string;
  isPartial: boolean;
  venueNameOf?: (entry: HistoryEntry) => string | undefined;
};

/** One day: its page of the calendar, how many changes and who made them, then the entries. */
function DayCard({ day, today, isPartial, venueNameOf }: DayProps) {
  const isToday = day.date === today;
  const count = day.items.filter((one) => !one.isLeaving).length;
  return (
    <section aria-label={m.day(day.date)} className="tt-surface">
      <header className="sticky top-0 z-10 flex items-center gap-3 rounded-t-[20px] border-b border-[var(--tt-line)] bg-[var(--tt-panel)]/85 px-4 py-3 backdrop-blur-md sm:px-5">
        <DayPage date={day.date} isToday={isToday} />
        <div className="grid min-w-0 flex-1 gap-0.5">
          <h3 className="truncate text-base leading-tight font-semibold">
            {dayHeading(day.date, today)}
          </h3>
          <p key={count} className="text-sm text-muted tabular-nums">
            {m.dayCount(count, isPartial)}
          </p>
        </div>
        <Faces entries={day.items.map((one) => one.item)} />
      </header>
      <div className="p-2 sm:p-3">
        <HistoryEntries day={day} venueNameOf={venueNameOf} />
      </div>
    </section>
  );
}

/** The day as a small calendar page; today's is solid teal, so "now" is found at a glance. */
function DayPage({ date, isToday }: { date: string; isToday: boolean }) {
  const [, , day] = date.split("-");
  return (
    <span
      aria-hidden
      className={`grid w-11 shrink-0 justify-items-center rounded-xl py-1 leading-none ${isToday ? "bg-accent text-accent-foreground shadow-[0_6px_14px_-6px_var(--accent)]" : "border border-[var(--tt-line)] bg-[var(--tt-field)]"}`}
    >
      <span className={`text-[0.6875rem] font-medium ${isToday ? "opacity-85" : "text-muted"}`}>
        {m.weekday(date)}
      </span>
      <span className="pt-0.5 text-lg font-semibold tabular-nums">{Number(day)}</span>
    </span>
  );
}

/** Who made that day's changes: people by their face, the Assistant and TurfTap by their icon. */
function Faces({ entries }: { entries: HistoryEntry[] }) {
  const who = new Map<string, HistoryEntry>();
  for (const entry of entries) {
    const key = entry.actorName ?? entry.actorType;
    if (!who.has(key)) who.set(key, entry);
  }
  const all = [...who.values()];
  const shown = all.slice(0, FACES_SHOWN);
  const more = all.length - shown.length;
  const names = all.map((entry) => entry.actorName ?? m.actors[entry.actorType]);
  return (
    <div className="flex shrink-0 items-center ps-1.5">
      <span className="sr-only">{m.whoThatDay(names)}</span>
      {shown.map((entry, index) => {
        const Icon = ACTOR_ICONS[entry.actorType];
        const name = entry.actorName ?? m.actors[entry.actorType];
        return (
          <span
            key={entry.actorName ?? entry.actorType}
            title={name}
            style={sweepIndex(index)}
            className="-ms-1.5 grid animate-tt-pop rounded-full [animation-delay:calc(var(--i)*60ms+150ms)] transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) hover:z-10 hover:-translate-y-0.5"
          >
            {entry.actorName ? (
              <Avatar name={entry.actorName} size={30} />
            ) : (
              <span
                aria-hidden
                className="grid size-[30px] place-items-center rounded-full bg-[var(--tt-field)] text-muted shadow-[0_0_0_2px_var(--tt-panel)]"
              >
                <Icon size={14} />
              </span>
            )}
          </span>
        );
      })}
      {more > 0 && (
        <span
          aria-hidden
          className="-ms-1.5 grid h-[30px] min-w-[30px] animate-tt-pop place-items-center rounded-full bg-[var(--tt-field)] px-1.5 text-xs font-semibold text-muted shadow-[0_0_0_2px_var(--tt-panel)] tabular-nums"
        >
          {m.morePeople(more)}
        </span>
      )}
    </div>
  );
}

type OlderProps = {
  shown: number;
  total: number;
  hasOlder: boolean;
  isLoading: boolean;
  onMore: () => void;
};

/** How far down the list has come, and the way to older changes; or the list's end. */
function Older({ shown, total, hasOlder, isLoading, onMore }: OlderProps) {
  if (!hasOlder)
    return (
      <p className="flex animate-tt-rise items-center justify-center gap-2 py-2 text-sm text-muted">
        <CircleDot aria-hidden size={14} />
        {m.end}
      </p>
    );
  return (
    <div className="grid justify-items-center gap-3 py-1">
      <div className="grid w-48 gap-1.5 text-center">
        <span className="text-xs text-muted tabular-nums">{m.shown(shown, total)}</span>
        <span
          aria-hidden
          className="h-1 overflow-hidden rounded-full bg-[color-mix(in_oklab,var(--accent)_14%,var(--tt-field))]"
        >
          <span
            className="block h-full rounded-full bg-accent transition-[width] duration-(--tt-dur-3) ease-(--tt-ease)"
            style={{ width: `${(shown / total) * 100}%` }}
          />
        </span>
      </div>
      <LoadingButton variant="secondary" icon={ChevronDown} isPending={isLoading} onPress={onMore}>
        {m.more}
      </LoadingButton>
    </div>
  );
}

/** A day card still loading, shaped like the one that replaces it. */
function TimelineSkeleton() {
  return (
    <div role="status" aria-label={m.loading} className="tt-surface">
      <div className="flex items-center gap-3 border-b border-[var(--tt-line)] px-4 py-3 sm:px-5">
        <Skeleton className="h-11 w-11 rounded-xl" />
        <div className="grid flex-1 gap-2">
          <Skeleton className="h-4 w-24 rounded" />
          <Skeleton className="h-3 w-16 rounded" />
        </div>
        <Skeleton className="size-[30px] rounded-full" />
      </div>
      <div className="grid gap-1 p-2 tt-sweep sm:p-3">
        {Array.from({ length: SKELETON_ENTRIES }, (_, index) => (
          <div key={index} style={sweepIndex(index)} className="flex items-start gap-3 px-2 py-2.5">
            <Skeleton className="size-9 shrink-0 rounded-xl" />
            <div className="grid flex-1 gap-2 pt-1">
              <Skeleton className="h-3.5 w-2/5 rounded" />
              <Skeleton className="h-3 w-1/4 rounded" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
