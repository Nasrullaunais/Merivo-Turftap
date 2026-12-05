import { createFileRoute, Navigate, redirect, useRouter } from "@tanstack/react-router";
import { LocalDate } from "@turftap/contract";

import { BackLink } from "../../components/BackLink";
import { NotFoundPanel } from "../../components/NotFoundPanel";
import { BuySkeleton } from "../../features/plans/BuySkeleton";
import { BuyStep } from "../../features/plans/BuyStep";
import { usePlan } from "../../features/plans/usePlans";
import { useVenue } from "../../features/venues/useVenue";
import m from "../../i18n/en/memberships";
import { isSignedIn } from "../../lib/auth/session";
import { useMyCustomer } from "../../lib/customer/useMyCustomer";
import { idParam, isMissing, throwIfFailed } from "../../lib/routing/addressRecord";

type Search = { startsOn?: string };

/** MEM-02, MEM-04: buying or renewing a membership. Only for signed-in customers (POR-03). */
export const Route = createFileRoute("/plans/$planId")({
  params: {
    parse: ({ planId }) => ({ planId: idParam(planId) }),
    stringify: ({ planId }) => ({ planId: String(planId) }),
  },
  validateSearch: (search): Search => {
    const startsOn = LocalDate.safeParse(search.startsOn).data;
    return startsOn ? { startsOn } : {};
  },
  beforeLoad: ({ location }) => {
    if (!isSignedIn()) throw redirect({ to: "/sign-in", search: { back: location.href } });
  },
  component: PlanPage,
});

function PlanPage() {
  const { planId } = Route.useParams();
  const { startsOn } = Route.useSearch();
  const router = useRouter();
  const navigate = Route.useNavigate();
  const mine = useMyCustomer({ enabled: true });
  const plan = usePlan(planId);
  const venue = useVenue(plan.data?.venueId);

  if (mine.data === null) {
    return <Navigate to="/sign-in" search={{ back: router.state.location.href }} replace />;
  }
  throwIfFailed(plan.error, venue.error);
  if (isMissing(plan.error) || isMissing(venue.error)) {
    return (
      <BuySkeleton>
        <NotFoundPanel {...m.planNotFound} />
      </BuySkeleton>
    );
  }
  if (!plan.data || !venue.data) return <BuySkeleton />;
  return (
    <BuyStep
      plan={plan.data}
      venue={venue.data}
      customerName={mine.data?.name}
      asked={startsOn}
      back={
        <BackLink
          onBand
          to="/venues/$venueId"
          params={{ venueId: plan.data.venueId }}
          label={venue.data.name}
        />
      }
      onPickDay={(day) => void navigate({ search: { startsOn: day }, replace: true })}
      onBought={(membershipId) =>
        void navigate({
          to: "/memberships/$membershipId",
          params: { membershipId },
          replace: true,
        })
      }
    />
  );
}
