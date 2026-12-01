import { createFileRoute, redirect } from "@tanstack/react-router";
import { Id } from "@turftap/contract";

import { NotFoundPanel } from "../../components/NotFoundPanel";
import { MembershipView } from "../../features/pay/MembershipView";
import { PayFrame, PaySkeleton } from "../../features/pay/PaySkeleton";
import { useMembership } from "../../features/pay/useMembership";
import { useVenue } from "../../features/venues/useVenue";
import m from "../../i18n/en/memberships";
import { isSignedIn } from "../../lib/auth/session";

/** MEM-02, PAY-01, PAY-02: one of the customer's memberships: how to pay for it, or where it stands. */
export const Route = createFileRoute("/memberships/$membershipId")({
  params: {
    parse: ({ membershipId }) => ({ membershipId: Id.parse(Number(membershipId)) }),
    stringify: ({ membershipId }) => ({ membershipId: String(membershipId) }),
  },
  beforeLoad: ({ location }) => {
    if (!isSignedIn()) throw redirect({ to: "/sign-in", search: { back: location.href } });
  },
  staticData: { fullBleed: true },
  component: MembershipPage,
});

function MembershipPage() {
  const { membershipId } = Route.useParams();
  const membership = useMembership(membershipId);
  const venue = useVenue(membership.data?.venueId);

  if (membership.isError || venue.isError) {
    return (
      <PayFrame>
        <NotFoundPanel {...m.notFound} />
      </PayFrame>
    );
  }
  if (!membership.data || !venue.data) return <PaySkeleton label={m.loading} />;
  return <MembershipView membership={membership.data} venue={venue.data} />;
}
