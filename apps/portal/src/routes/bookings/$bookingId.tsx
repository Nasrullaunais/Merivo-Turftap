import { createFileRoute, redirect } from "@tanstack/react-router";

import { NotFoundPanel } from "../../components/NotFoundPanel";
import { BookingView } from "../../features/pay/BookingView";
import { PayFrame, PaySkeleton } from "../../features/pay/PaySkeleton";
import { useBooking } from "../../features/pay/useBooking";
import { useResource } from "../../features/resources/useResource";
import { useVenue } from "../../features/venues/useVenue";
import m from "../../i18n/en/booking";
import { isSignedIn } from "../../lib/auth/session";
import { idParam, isMissing, throwIfFailed } from "../../lib/routing/addressRecord";

/** PAY-01, PAY-02: one of the customer's bookings: how to pay for it, or where it stands. */
export const Route = createFileRoute("/bookings/$bookingId")({
  params: {
    parse: ({ bookingId }) => ({ bookingId: idParam(bookingId) }),
    stringify: ({ bookingId }) => ({ bookingId: String(bookingId) }),
  },
  beforeLoad: ({ location }) => {
    if (!isSignedIn()) throw redirect({ to: "/sign-in", search: { back: location.href } });
  },
  component: BookingPage,
});

function BookingPage() {
  const { bookingId } = Route.useParams();
  const booking = useBooking(bookingId);
  const resource = useResource(booking.data?.resourceId);
  const venue = useVenue(booking.data?.venueId);

  throwIfFailed(booking.error, resource.error, venue.error);
  if (isMissing(booking.error) || isMissing(resource.error) || isMissing(venue.error)) {
    return (
      <PayFrame>
        <NotFoundPanel {...m.notFound} />
      </PayFrame>
    );
  }
  if (!booking.data || !resource.data || !venue.data) return <PaySkeleton label={m.loading} />;
  return <BookingView booking={booking.data} resource={resource.data} venue={venue.data} />;
}
