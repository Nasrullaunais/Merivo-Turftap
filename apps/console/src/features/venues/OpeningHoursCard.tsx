import { Button } from "@heroui/react";
import { stretchesOf } from "@turftap/contract";
import type { Venue } from "@turftap/contract/client";
import { LoadingButton, weekdayOf } from "@turftap/ui";
import { Clock, Pencil } from "lucide-react";
import { useState } from "react";

import { Collapse } from "../../components/Collapse";
import { IconAction } from "../../components/IconAction";
import { sweepIndex } from "../../components/look";
import { Section } from "../../components/Section";
import { SkeletonRows } from "../../components/SkeletonRows";
import m from "../../i18n/en/venues";
import { useVenueToday } from "../../lib/time/useVenueToday";
import { HoursEditor } from "./HoursEditor";
import { useChangeVenue } from "./useChangeVenue";
import { useOpeningHours } from "./useOpeningHours";
import { useVenue } from "./useVenue";
import { useVenues } from "./useVenues";
import { onDayBar, stretchTimes } from "./venueModel";

const MIDNIGHT = 24 * 60;
const MIDNIGHT_ON_BAR = `${onDayBar({ start: MIDNIGHT, end: MIDNIGHT }).from * 100}%`;

type Props = {
  venueId: number;
  canChange: boolean;
  /** Bumped when someone came here to set the hours: the editor opens. */
  editAsked?: number;
};

/** The venue's week at a glance; an Owner drags new hours into place with the pencil. */
export function OpeningHoursCard({ venueId, canChange, editAsked }: Props) {
  const { data: venue } = useVenue(venueId);
  const [isEditing, setEditing] = useState(false);
  // Each opening starts the editor afresh from the hours as they are now.
  const [round, setRound] = useState(0);
  const [savedAt, setSavedAt] = useState<number>();
  const edit = () => {
    setRound((count) => count + 1);
    setEditing(true);
  };
  // Someone asked to set this up (a tile, a link): open the editor once per ask.
  const [answeredAsk, setAnsweredAsk] = useState<number>();
  if (editAsked && canChange && editAsked !== answeredAsk) {
    setAnsweredAsk(editAsked);
    setRound((count) => count + 1);
    setEditing(true);
  }

  return (
    <Section
      lively
      hue="plain"
      icon={Clock}
      title={m.hoursLabel}
      actions={
        canChange &&
        venue &&
        !isEditing && (
          <IconAction icon={Pencil} label={m.edit.hours} hint={m.edit.label} onPress={edit} />
        )
      }
    >
      {!venue && (
        <div className="p-3">
          <SkeletonRows label={m.loadingOne} rows={2} tile={false} />
        </div>
      )}
      {venue && (
        <>
          <Collapse isOpen={!isEditing}>
            <div key={savedAt} className={savedAt ? "tt-saved" : ""}>
              <Week venue={venue} />
            </div>
          </Collapse>
          <Collapse isOpen={isEditing}>
            {/* Mounted from the first opening on, so it can still fold shut smoothly. */}
            {round > 0 && (
              <EditHours
                key={round}
                venue={venue}
                onDone={(saved) => {
                  setEditing(false);
                  if (saved) setSavedAt(Date.now());
                }}
              />
            )}
          </Collapse>
        </>
      )}
    </Section>
  );
}

function Week({ venue }: { venue: Venue }) {
  const todayDate = useVenueToday(venue.timeZone);
  const today = todayDate && weekdayOf(todayDate);
  if (venue.openingHours.length === 0)
    return <p className="px-4 py-5 font-medium tt-tone-watch tt-tone-text">{m.facts.notSet}</p>;
  return (
    <ul className="grid gap-0.5 p-2 tt-sweep">
      {m.weekdays.map((day, index) => {
        const weekday = index + 1;
        const spans = stretchesOf(venue.openingHours, weekday);
        const isToday = weekday === today;
        return (
          <li
            key={day}
            style={sweepIndex(index)}
            className={`grid grid-cols-[6.5rem_1fr_auto] items-center gap-3 rounded-lg px-2.5 py-2 text-sm ${isToday ? "bg-accent-soft font-medium text-accent-soft-foreground" : ""}`}
          >
            <span>{day}</span>
            <span
              aria-hidden
              className={`relative h-1.5 rounded-full bg-[var(--tt-field)] ${spans.length > 0 ? "" : "tt-striped tt-tone-off"}`}
            >
              <span
                className="absolute -inset-y-1 w-px bg-[var(--tt-line-strong)]"
                style={{ insetInlineStart: MIDNIGHT_ON_BAR }}
              />
              {spans.map((span) => {
                const { from, to } = onDayBar(span);
                return (
                  <span
                    key={span.start}
                    className={`absolute inset-y-0 rounded-full ${isToday ? "bg-accent" : "bg-[color-mix(in_oklab,var(--tt-hue-plain)_45%,transparent)]"}`}
                    style={{
                      insetInlineStart: `${from * 100}%`,
                      insetInlineEnd: `${100 - to * 100}%`,
                    }}
                  />
                );
              })}
            </span>
            <span className={`text-end tabular-nums ${spans.length > 0 ? "" : "text-muted"}`}>
              {spans.length > 0
                ? m.stretches(stretchTimes(venue.openingHours, weekday))
                : m.closedDay}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function EditHours({ venue, onDone }: { venue: Venue; onDone: (saved: boolean) => void }) {
  const hours = useOpeningHours(venue.openingHours);
  const changeVenue = useChangeVenue(venue.id);
  const { data: venues } = useVenues();
  const copies = (venues ?? [])
    .filter((each) => each.id !== venue.id && each.active && each.openingHours.length > 0)
    .map(({ name, openingHours }) => ({ name, openingHours }));

  const save = () =>
    changeVenue.mutateAsync(
      { path: { id: venue.id }, body: { openingHours: hours.openingHours } },
      { onSuccess: () => onDone(true) },
    );

  return (
    <div className="grid gap-5 p-4">
      <HoursEditor hours={hours} copies={copies} />
      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--tt-line)] pt-4">
        <LoadingButton isDisabled={hours.openingHours.length === 0} onPress={save}>
          {m.edit.save}
        </LoadingButton>
        <Button variant="secondary" onPress={() => onDone(false)}>
          {m.edit.cancel}
        </Button>
        {hours.isChanged && (
          <span className="ms-1 inline-flex animate-tt-pop items-center gap-2 text-sm tt-tone-watch">
            <span className="tt-dot" />
            <span className="tt-tone-text">{m.edit.unsaved}</span>
          </span>
        )}
      </div>
    </div>
  );
}
