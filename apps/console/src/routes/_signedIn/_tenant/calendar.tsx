import { createFileRoute, redirect } from "@tanstack/react-router";
import type { Booking, Venue } from "@turftap/contract/client";
import { onVenueClock } from "@turftap/ui";
import { CalendarDays, CalendarPlus, ReceiptText } from "lucide-react";
import { useState } from "react";

import { FormModal } from "../../../components/FormModal";
import { SmoothHeight } from "../../../components/SmoothHeight";
import { canOpen } from "../../../config/routePermissions";
import { BookingDetails } from "../../../features/bookings/BookingDetails";
import { BookingCalendar } from "../../../features/calendar/BookingCalendar";
import type { BookingPress, SlotPress } from "../../../features/calendar/CalendarGrid";
import { ReceiptReview } from "../../../features/receipts/ReceiptReview";
import { QuickWalkIn } from "../../../features/walk-ins/QuickWalkIn";
import { WalkInForm } from "../../../features/walk-ins/WalkInForm";
import m from "../../../i18n/en/calendar";
import receipts from "../../../i18n/en/receipts";
import walkIns from "../../../i18n/en/walkIns";
import { PageLayout } from "../../../layout/PageLayout";
import { can } from "../../../lib/tenant/activeTenant";

type Search = { venue?: number };

export const Route = createFileRoute("/_signedIn/_tenant/calendar")({
  beforeLoad: ({ context }) => {
    if (!canOpen(context.tenant, "/calendar")) throw redirect({ to: "/" });
  },
  validateSearch: (search: Record<string, unknown>): Search => {
    const venue = Number(search.venue);
    return Number.isInteger(venue) && venue > 0 ? { venue } : {};
  },
  component: CalendarPage,
});

type Slot = Parameters<SlotPress>[0];
type PressedBooking = Parameters<BookingPress>[0];

/** A window that keeps showing what it last opened while it fades out after closing. */
function useWindow<T>() {
  const [shown, setShown] = useState<T>();
  const [isOpen, setOpen] = useState(false);
  const open = (pressed: T) => {
    setShown(pressed);
    setOpen(true);
  };
  return { shown, isOpen, setOpen, open };
}

function CalendarPage() {
  const { tenant } = Route.useRouteContext();
  const { venue: startVenueId } = Route.useSearch();
  const walkIn = useWindow<Slot>();
  const newBooking = useWindow<{ venue: Venue; date: string; today: string; opening: number }>();
  const [landed, setLanded] = useState<Booking>();
  const canBook = can(tenant, "bookings:create");
  const details = useWindow<PressedBooking>();
  const slot = walkIn.shown;
  const pressed = details.shown;
  // A booking's receipts open in the same window, so staff check them without leaving.
  const [checking, setChecking] = useState<number>();
  const [wasChecking, setWasChecking] = useState(false);
  const openBooking = (booking: PressedBooking) => {
    setChecking(undefined);
    setWasChecking(false);
    details.open(booking);
  };
  const backToBooking = () => {
    setChecking(undefined);
    setWasChecking(true);
  };

  return (
    <PageLayout title={m.title} width="fill">
      <BookingCalendar
        startVenueId={startVenueId}
        onSlotPress={canBook ? walkIn.open : undefined}
        onBookingPress={openBooking}
        onNewBooking={
          canBook
            ? (venue, date) =>
                newBooking.open({
                  venue,
                  date,
                  today: onVenueClock(new Date(), venue.timeZone).date,
                  opening: Date.now(),
                })
            : undefined
        }
        landed={landed}
      />
      <FormModal
        isOpen={newBooking.isOpen}
        onOpenChange={newBooking.setOpen}
        hue="booking"
        icon={CalendarPlus}
        title={m.newBooking}
      >
        {newBooking.shown && (
          <QuickWalkIn
            key={newBooking.shown.opening}
            venues={[newBooking.shown.venue]}
            today={newBooking.shown.today}
            date={newBooking.shown.date}
            onBooked={(booking) => {
              newBooking.setOpen(false);
              setLanded(booking);
            }}
          />
        )}
      </FormModal>
      <FormModal
        isOpen={walkIn.isOpen}
        onOpenChange={walkIn.setOpen}
        hue="booking"
        icon={CalendarPlus}
        title={walkIns.title}
      >
        {slot && (
          <WalkInForm
            key={`${slot.resource.id}-${slot.startsAt}`}
            {...slot}
            canRepeat={can(tenant, "repeat-series:create")}
            onBooked={() => walkIn.setOpen(false)}
          />
        )}
      </FormModal>
      <FormModal
        isOpen={details.isOpen}
        onOpenChange={details.setOpen}
        hue={checking === undefined ? "booking" : "money"}
        icon={checking === undefined ? CalendarDays : ReceiptText}
        title={checking === undefined ? (pressed?.booking.customerName ?? "") : receipts.receipt}
        size="lg"
      >
        <SmoothHeight>
          {pressed && checking !== undefined && (
            <ReceiptReview
              key={checking}
              paymentId={checking}
              tenant={tenant}
              onBack={backToBooking}
              onDecided={backToBooking}
            />
          )}
          {pressed && checking === undefined && (
            <div
              key={pressed.booking.id}
              className={wasChecking ? "animate-tt-from-previous" : undefined}
            >
              <BookingDetails {...pressed} tenant={tenant} onOpenReceipt={setChecking} />
            </div>
          )}
        </SmoothHeight>
      </FormModal>
    </PageLayout>
  );
}
