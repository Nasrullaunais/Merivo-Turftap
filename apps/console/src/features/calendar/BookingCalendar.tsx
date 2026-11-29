import { Button, Kbd, Tooltip } from "@heroui/react";
import type { Booking, Venue } from "@turftap/contract/client";
import { CalendarDays, CalendarPlus, LayoutGrid, MapPin } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "../../components/EmptyState";
import { HUE_COLOUR, TONE_COLOUR } from "../../components/look";
import { type StateChip, StateChips } from "../../components/StateChips";
import m from "../../i18n/en/calendar";
import {
  addDays,
  type CalendarView,
  countByState,
  datesShown,
  fullness,
  layOut,
  onVenueClock,
} from "./calendarGrid";
import { type BookingPress, CalendarGrid, type SlotPress } from "./CalendarGrid";
import { CalendarSkeleton } from "./CalendarSkeleton";
import { type CalendarState, STATE_ICONS, STATE_TONES } from "./calendarStates";
import { CalendarToolbar } from "./CalendarToolbar";
import { DateHeader, type DayLoad } from "./DateHeader";
import { useCalendar, useCalendarVenues } from "./useCalendar";
import { useCalendarKeys } from "./useCalendarKeys";

const DAYS_PER_WEEK = 7;
const BOOKING_STATES = ["AWAITING_PAYMENT", "AWAITING_CHECK", "CONFIRMED"] as const;

/** How the grid arrives: sliding in from the side it was moved to, or fading in place. */
type Motion = "next" | "previous" | "swap";
const ARRIVAL: Record<Motion, string> = {
  next: "animate-tt-from-next",
  previous: "animate-tt-from-previous",
  swap: "animate-tt-fade",
};

/** T18 and T19 open the walk-in form and the booking details from these. */
type Props = {
  onSlotPress?: SlotPress;
  onBookingPress?: BookingPress;
  /** Starts a booking asked one thing at a time, from the day shown or today if that has gone. */
  onNewBooking?: (venue: Venue, date: string) => void;
  /** A booking just made elsewhere on the page; the calendar moves to its day to show it land. */
  landed?: Booking;
};

/** BKG-05: a day or week of one venue's bookings, kept fresh by live updates. */
export function BookingCalendar({ startVenueId, ...props }: Props & { startVenueId?: number }) {
  const { data: venues, isPending } = useCalendarVenues();
  const [venueId, setVenueId] = useState(startVenueId);
  const venue = venues?.find((each) => each.id === venueId) ?? venues?.[0];

  if (isPending) return <CalendarSkeleton label={m.loading} withToolbar />;
  if (!venues || !venue)
    return (
      <EmptyState hue="place" icon={MapPin}>
        {m.noVenues}
      </EmptyState>
    );
  return (
    <VenueCalendar
      key={venue.id}
      {...props}
      venues={venues}
      venue={venue}
      onVenueChange={setVenueId}
    />
  );
}

function VenueCalendar({
  venues,
  venue,
  onVenueChange,
  onNewBooking,
  landed,
  ...handlers
}: Props & { venues: Venue[]; venue: Venue; onVenueChange: (id: number) => void }) {
  const today = () => onVenueClock(new Date(), venue.timeZone).date;
  const [view, setViewNow] = useState<CalendarView>("day");
  const [date, setDate] = useState(today);
  const [resourceId, setResourceIdNow] = useState<number>();
  const [filter, setFilter] = useState<CalendarState>();
  const [motion, setMotion] = useState<Motion>("swap");
  // The whole week loads at once, so moving between its days is instant and the strip can count.
  const week = datesShown("week", date);
  const dates = view === "day" ? [date] : week;
  const { isPending, resources, ...shown } = useCalendar(venue, week);
  const weekResource = resources.find((each) => each.id === resourceId) ?? resources[0];
  const resourcesShown = view === "day" ? resources : resources.filter((r) => r === weekResource);
  const layout = layOut({ venue, dates, resources: resourcesShown, ...shown });

  const go = (next: string, how: Motion) => {
    if (next === date) return;
    setMotion(how);
    setDate(next);
  };
  const move = (steps: number) =>
    go(
      addDays(date, steps * (view === "day" ? 1 : DAYS_PER_WEEK)),
      steps > 0 ? "next" : "previous",
    );
  const toDate = (next: string) => go(next, next > date ? "next" : "previous");
  const setView = (next: CalendarView) => {
    setMotion("swap");
    setViewNow(next);
  };
  const setResourceId = (next: number) => {
    setMotion("swap");
    setResourceIdNow(next);
  };
  const newBooking =
    onNewBooking && (() => onNewBooking(venue, dates.find((day) => day >= today()) ?? today()));
  useCalendarKeys({ move, today: () => toDate(today()), setView, newBooking });

  const [seenLanded, setSeenLanded] = useState(landed);
  if (landed !== seenLanded) {
    setSeenLanded(landed);
    if (landed) toDate(onVenueClock(landed.startsAt, venue.timeZone).date);
  }

  const weekLoad: DayLoad[] = week.map((day) => {
    const ofDay = layOut({ venue, dates: [day], resources, ...shown });
    const { open, taken } = fullness(ofDay);
    const counts = countByState(ofDay.entries);
    return {
      date: day,
      bookings: BOOKING_STATES.reduce((sum, state) => sum + (counts[state] ?? 0), 0),
      share: open === 0 ? 0 : taken / open,
      isClosed: ofDay.columns.every((column) => !column.hours || column.closedDate),
    };
  });

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4">
      <section
        aria-label={m.title}
        className="grid grid-cols-1 gap-5 tt-surface tt-glow tt-hue-booking p-4 sm:p-6 [&>*]:min-w-0"
      >
        <CalendarToolbar
          venues={venues}
          venue={venue}
          onVenueChange={onVenueChange}
          view={view}
          onViewChange={setView}
          resources={resources}
          resourceId={weekResource?.id}
          onResourceChange={setResourceId}
        />
        <DateHeader
          view={view}
          date={date}
          dates={dates}
          today={today()}
          timeZone={venue.timeZone}
          week={weekLoad}
          motion={motion}
          onPick={(picked) => {
            toDate(picked);
            if (view === "week" && week.includes(picked)) setView("day");
          }}
          onMove={move}
          onToday={() => toDate(today())}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--tt-line)] pt-4">
          <StateFilter isPending={isPending} layout={layout} filter={filter} onFilter={setFilter} />
          {newBooking && (
            <Tooltip delay={500}>
              <Button
                size="lg"
                onPress={newBooking}
                className="group rounded-full shadow-[0_10px_22px_-10px_var(--accent)] max-sm:w-full"
              >
                <CalendarPlus
                  aria-hidden
                  size={18}
                  className="transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:scale-110 group-hover:-rotate-6"
                />
                {m.newBooking}
              </Button>
              <Tooltip.Content placement="bottom">
                <Kbd>{m.keys.newBooking}</Kbd>
              </Tooltip.Content>
            </Tooltip>
          )}
        </div>
      </section>
      {isPending && <CalendarSkeleton label={m.loading} />}
      {!isPending && resources.length === 0 && (
        <EmptyState hue="place" icon={LayoutGrid}>
          {m.noResources}
        </EmptyState>
      )}
      {!isPending && resources.length > 0 && (
        <div
          key={`${view}-${dates[0]}-${weekResource?.id}`}
          className={`flex min-h-96 flex-1 flex-col ${ARRIVAL[motion]}`}
        >
          <CalendarGrid
            view={view}
            timeZone={venue.timeZone}
            filter={filter}
            {...layout}
            {...handlers}
          />
        </div>
      )}
    </div>
  );
}

/** How many bookings are in each state on what is shown; pressing one makes it stand out. */
function StateFilter({
  isPending,
  layout,
  filter,
  onFilter,
}: {
  isPending: boolean;
  layout: ReturnType<typeof layOut>;
  filter: CalendarState | undefined;
  onFilter: (state: CalendarState | undefined) => void;
}) {
  const counts = countByState(layout.entries);
  const { open, taken } = fullness(layout);
  const count = (value: number) => (isPending ? undefined : value);
  const chips: StateChip<CalendarState>[] = [
    {
      show: undefined,
      label: m.allBookings,
      icon: CalendarDays,
      colour: HUE_COLOUR.booking,
      count: count(BOOKING_STATES.reduce((sum, state) => sum + (counts[state] ?? 0), 0)),
    },
    ...BOOKING_STATES.map((state) => ({
      show: state,
      label: m.states[state],
      icon: STATE_ICONS[state],
      colour: TONE_COLOUR[STATE_TONES[state]],
      count: count(counts[state] ?? 0),
    })),
  ];
  return (
    <StateChips
      label={m.byState}
      chips={chips}
      share={isPending ? undefined : { value: open === 0 ? 0 : taken / open, label: m.booked }}
      show={filter}
      onShow={onFilter}
    />
  );
}
