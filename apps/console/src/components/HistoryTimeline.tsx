import type { HistoryEntry } from "@turftap/contract/client";
import { formatMoney, onVenueClock } from "@turftap/ui";
import { ArrowRight, EyeOff, MapPin, Quote } from "lucide-react";
import { useState } from "react";

import m from "../i18n/en/history";
import { Avatar } from "./Avatar";
import { ACTOR_ICONS, actionLook, SUBJECT_LOOK } from "./historyLook";
import { HUE_CLASS, HUE_COLOUR, sweepIndex, TONE_COLOUR } from "./look";
import { dayHeading, type HistoryDay, useHistoryDays } from "./useHistoryDays";

type Props = {
  label: string;
  entries: HistoryEntry[];
  timeZoneOf: (entry: HistoryEntry) => string;
};

const FIELD_ORDER = Object.keys(m.fields);
const INSTANT = /^\d{4}-\d{2}-\d{2}T[\d:.]+Z$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const isMoney = (value: object): value is { amount: number; currency: "LKR" } =>
  "amount" in value && "currency" in value;

function shown(value: unknown, timeZone: string): string {
  if (value === null || value === undefined || value === "") return m.empty;
  if (typeof value === "boolean") return value ? m.yes : m.no;
  if (typeof value === "number") return String(value);
  if (typeof value === "string") {
    if (INSTANT.test(value)) return m.dateTime(value, timeZone);
    if (DATE.test(value)) return m.date(value);
    return m.values[value] ?? value;
  }
  if (Array.isArray(value) && value.every((one) => typeof one !== "object"))
    return value.map((one) => shown(one, timeZone)).join(", ");
  if (typeof value === "object" && isMoney(value)) return formatMoney(value);
  return m.changed;
}

/** HIS-02: a record's History, newest first, under a small heading for each day. */
export function HistoryTimeline({ label, entries, timeZoneOf }: Props) {
  const days = useHistoryDays(entries, timeZoneOf);
  const [now] = useState(() => new Date());
  return (
    <div aria-label={label} role="group" className="grid gap-4">
      {days.map((day) => (
        <section key={day.items[0]!.key} aria-label={m.day(day.date)} className="grid gap-1">
          <h3 aria-hidden className="px-2 text-xs font-medium text-muted">
            {dayHeading(day.date, onVenueClock(now, day.timeZone).date)}
          </h3>
          <HistoryEntries day={day} />
        </section>
      ))}
    </div>
  );
}

/** One day's entries; the layout follows its own width, so it fits a window and a page. */
export function HistoryEntries({
  day,
  venueNameOf,
}: {
  day: HistoryDay;
  venueNameOf?: (entry: HistoryEntry) => string | undefined;
}) {
  return (
    <ol className="@container grid tt-sweep">
      {day.items.map((one, index) => (
        <HistoryEntryRow
          key={one.key}
          entry={one.item}
          timeZone={day.timeZone}
          isSameMinute={
            index > 0 &&
            m.time(day.items[index - 1]!.item.createdAt, day.timeZone) ===
              m.time(one.item.createdAt, day.timeZone)
          }
          venueName={venueNameOf?.(one.item)}
          sweep={one.sweep}
          isLanded={one.isLanded}
          isLeaving={one.isLeaving}
        />
      ))}
    </ol>
  );
}

type EntryProps = {
  entry: HistoryEntry;
  timeZone: string;
  venueName: string | undefined;
  /** Made in the same minute as the entry above: its time fades back, so a burst reads as one. */
  isSameMinute: boolean;
  sweep: number;
  isLanded: boolean;
  isLeaving: boolean;
};

// Narrow: the time sits top right. Wide: it leads the row, like a log.
const ENTRY_GRID =
  "grid-cols-[2.25rem_minmax(0,1fr)_auto] [grid-template-areas:'tile_head_time'_'tile_body_body'] @lg:grid-cols-[2.75rem_2.25rem_minmax(0,1fr)] @lg:[grid-template-areas:'time_tile_head'_'._tile_body']";

function HistoryEntryRow({
  entry,
  timeZone,
  venueName,
  isSameMinute,
  sweep,
  isLanded,
  isLeaving,
}: EntryProps) {
  const changes = Object.entries(entry.changes)
    .filter(([field]) => field in m.fields)
    .sort(([a], [b]) => FIELD_ORDER.indexOf(a) - FIELD_ORDER.indexOf(b));
  return (
    <li
      style={sweepIndex(sweep)}
      className={`group/entry relative grid gap-x-3 gap-y-2 rounded-xl px-2 py-2.5 transition-colors duration-(--tt-dur-1) hover:bg-[color-mix(in_oklab,var(--tt-hover)_55%,transparent)] ${ENTRY_GRID} ${isLeaving ? "tt-leaving" : ""}`}
    >
      {isLanded && (
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-xl tt-landed" />
      )}
      <span
        aria-hidden
        className="absolute top-[3.125rem] -bottom-1.5 left-[calc(0.5rem+1.125rem)] w-px bg-[var(--tt-line-strong)] group-last/entry:hidden @lg:left-[calc(3.75rem+0.5rem+1.125rem)]"
      />
      <time
        dateTime={entry.createdAt}
        className={`pt-0.5 text-sm text-muted tabular-nums [grid-area:time] @lg:pt-2 @lg:text-end ${isSameMinute ? "opacity-35 transition-opacity duration-(--tt-dur-1) group-hover/entry:opacity-100" : ""}`}
      >
        {m.time(entry.createdAt, timeZone)}
      </time>
      <EntryTile entry={entry} />
      <div className="grid min-w-0 gap-1 [grid-area:head]">
        <span className="font-medium">{m.actions[entry.action]}</span>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <Actor entry={entry} />
          {venueName && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <MapPin aria-hidden size={13} className="shrink-0 text-[var(--tt-hue-place)]" />
              <span className="truncate">{venueName}</span>
            </span>
          )}
        </div>
      </div>
      {(entry.reason || changes.length > 0) && (
        <div className="grid min-w-0 justify-items-start gap-2 [grid-area:body]">
          {entry.reason && (
            <p className="flex max-w-full items-start gap-2 rounded-2xl rounded-tl-md bg-[var(--tt-field)] px-3 py-1.5 text-sm">
              <Quote aria-hidden size={13} className="mt-1 shrink-0 text-muted" />
              <span className="min-w-0 break-words">{entry.reason}</span>
            </p>
          )}
          {changes.length > 0 && (
            <dl className="flex max-w-full flex-wrap gap-1.5 text-xs">
              {changes.map(([field, change]) => (
                <div
                  key={field}
                  className="inline-flex max-w-full items-baseline gap-1.5 rounded-lg border border-[var(--tt-line)] bg-[var(--tt-panel)] px-2 py-1"
                >
                  <dt className="shrink-0 text-muted">{m.fields[field]}</dt>
                  <dd className="min-w-0 break-words">
                    {change === "changed" ? (
                      <span className="inline-flex items-center gap-1 text-muted">
                        <EyeOff aria-hidden size={12} className="shrink-0 self-center" />
                        {m.hidden}
                      </span>
                    ) : change[0] === null ? (
                      <span className="font-medium">{shown(change[1], timeZone)}</span>
                    ) : (
                      <>
                        <s className="text-muted">{shown(change[0], timeZone)}</s>
                        <ArrowRight
                          aria-hidden
                          size={11}
                          className="mx-1 inline-block self-center text-muted"
                        />
                        <span className="sr-only"> {m.to} </span>
                        <span className="font-medium">{shown(change[1], timeZone)}</span>
                      </>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
    </li>
  );
}

/** The kind of record on its hue, with what happened to it as a badge in the tone it ended in. */
function EntryTile({ entry }: { entry: HistoryEntry }) {
  const kind = SUBJECT_LOOK[entry.subjectType];
  const verb = actionLook(entry.action);
  const badge = verb.tone ? TONE_COLOUR[verb.tone] : HUE_COLOUR[kind.hue];
  return (
    <span
      aria-hidden
      className={`relative size-9 rounded-xl tt-tile [grid-area:tile] ${HUE_CLASS[kind.hue]}`}
    >
      <kind.icon size={17} />
      <span
        className="absolute -right-1 -bottom-1 grid size-[18px] place-items-center rounded-full text-white ring-2 ring-[var(--tt-panel)]"
        style={{ background: badge }}
      >
        <verb.icon size={10} strokeWidth={3} />
      </span>
    </span>
  );
}

/** Who did it: a person by their face, the Assistant and TurfTap by their icon. */
function Actor({ entry }: { entry: HistoryEntry }) {
  const Icon = ACTOR_ICONS[entry.actorType];
  const who = entry.actorName ?? m.actors[entry.actorType];
  return (
    <span className="inline-flex min-w-0 items-center gap-1.5">
      {entry.actorName ? (
        <Avatar name={entry.actorName} size={22} />
      ) : (
        <span
          aria-hidden
          className="grid size-[22px] shrink-0 place-items-center rounded-full bg-[var(--tt-field)] text-muted"
        >
          <Icon size={12} />
        </span>
      )}
      <span className="sr-only">{m.by(who)}</span>
      <span aria-hidden className="truncate text-foreground/80">
        {who}
      </span>
    </span>
  );
}
