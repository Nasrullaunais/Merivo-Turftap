import type { HistoryEntry } from "@turftap/contract/client";
import { addDays, formatMoney, onVenueClock } from "@turftap/ui";
import { EyeOff, MapPin } from "lucide-react";
import { useState } from "react";

import m from "../i18n/en/history";
import { ACTOR_ICONS, actionLook, SUBJECT_LOOK } from "./historyLook";
import { HUE_CLASS, sweepIndex, TONE_COLOUR } from "./look";
import { usePresence } from "./usePresence";

type Props = {
  label: string;
  entries: HistoryEntry[];
  timeZoneOf: (entry: HistoryEntry) => string;
  /** The venue's name, for the tenant's list when it has more than one venue. */
  venueNameOf?: (entry: HistoryEntry) => string | undefined;
};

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

function dayHeading(date: string, today: string) {
  if (date === today) return m.today;
  if (date === addDays(today, -1)) return m.yesterday;
  return m.date(date);
}

/** HIS-02, HIS-03: what happened, newest first, under a heading for each day on the venue's clock. */
export function HistoryTimeline({ label, entries, timeZoneOf, venueNameOf }: Props) {
  const present = usePresence(entries, (entry) => entry.id);
  const [now] = useState(() => new Date());
  const days: { date: string; timeZone: string; items: typeof present }[] = [];
  for (const one of present) {
    const timeZone = timeZoneOf(one.item);
    const date = onVenueClock(one.item.createdAt, timeZone).date;
    const last = days.at(-1);
    if (last?.date === date) last.items.push(one);
    else days.push({ date, timeZone, items: [one] });
  }
  let index = 0;
  return (
    <div aria-label={label} role="group" className="grid gap-5">
      {days.map((day) => {
        return (
          <section key={day.items[0]!.key} aria-label={m.day(day.date)} className="grid gap-1">
            <h3 aria-hidden className="text-xs font-medium text-muted">
              {dayHeading(day.date, onVenueClock(now, day.timeZone).date)}
            </h3>
            <ol className="grid tt-sweep">
              {day.items.map((one) => (
                <Entry
                  key={one.key}
                  entry={one.item}
                  timeZone={day.timeZone}
                  venueName={venueNameOf?.(one.item)}
                  index={index++}
                  isNew={one.isNew}
                />
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}

type EntryProps = {
  entry: HistoryEntry;
  timeZone: string;
  venueName: string | undefined;
  index: number;
  isNew: boolean;
};

function Entry({ entry, timeZone, venueName, index, isNew }: EntryProps) {
  const look = actionLook(entry.action);
  const ActorIcon = ACTOR_ICONS[entry.actorType];
  const changes = Object.entries(entry.changes).filter(([field]) => field in m.fields);
  const isCreate = changes.every(([, change]) => change !== "changed" && change[0] === null);
  const who = entry.actorName ?? m.actors[entry.actorType];
  return (
    <li
      style={sweepIndex(index)}
      className="group relative grid grid-cols-[auto_1fr] gap-3 pb-4 last:pb-0"
    >
      <span
        aria-hidden
        className="absolute top-9 bottom-1 left-4 w-px -translate-x-1/2 bg-[var(--tt-line-strong)] group-last:hidden"
      />
      <span
        aria-hidden
        className={`tt-tile size-8 ${HUE_CLASS[SUBJECT_LOOK[entry.subjectType].hue]}`}
        style={look.tone ? ({ "--tt-hue": TONE_COLOUR[look.tone] } as React.CSSProperties) : {}}
      >
        <look.icon size={16} />
      </span>
      <div className="relative grid min-w-0 gap-1 rounded-lg">
        {isNew && (
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-1 rounded-lg tt-landed"
          />
        )}
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-medium">{m.actions[entry.action]}</span>{" "}
          <time dateTime={entry.createdAt} className="text-sm text-muted tabular-nums">
            {m.time(entry.createdAt, timeZone)}
          </time>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
          <span className="inline-flex items-center gap-1.5">
            <ActorIcon aria-hidden size={14} />
            {m.by(who)}
          </span>
          {venueName && (
            <>
              {" "}
              <span className="inline-flex items-center gap-1.5">
                <MapPin aria-hidden size={14} />
                {venueName}
              </span>
            </>
          )}
        </div>
        {entry.reason && (
          <p className="mt-1 w-fit max-w-full rounded-lg bg-[var(--tt-field)] px-3 py-1.5 text-sm">
            {entry.reason}
          </p>
        )}
        {changes.length > 0 && (
          <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-sm">
            {changes.map(([field, change]) => (
              <div key={field} className="contents">
                <dt className="text-muted">{m.fields[field]}</dt>
                <dd className="min-w-0 break-words">
                  {change === "changed" ? (
                    <span className="inline-flex items-center gap-1.5 text-muted">
                      <EyeOff aria-hidden size={13} />
                      {m.hidden}
                    </span>
                  ) : isCreate ? (
                    shown(change[1], timeZone)
                  ) : (
                    <>
                      <s className="text-muted">{shown(change[0], timeZone)}</s>
                      {" → "}
                      <span className="font-medium">{shown(change[1], timeZone)}</span>
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </li>
  );
}
