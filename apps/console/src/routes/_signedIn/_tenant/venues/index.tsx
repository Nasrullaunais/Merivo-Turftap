import { Button } from "@heroui/react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import { MapPin, Plus } from "lucide-react";
import { useState } from "react";

import { FormModal } from "../../../../components/FormModal";
import { canOpen } from "../../../../config/routePermissions";
import { AddVenueFlow } from "../../../../features/venues/AddVenueFlow";
import { useVenues } from "../../../../features/venues/useVenues";
import { VenueCards } from "../../../../features/venues/VenueCards";
import { VenuesHero } from "../../../../features/venues/VenuesHero";
import m from "../../../../i18n/en/venues";
import { PageLayout } from "../../../../layout/PageLayout";
import { can } from "../../../../lib/tenant/activeTenant";

/** `add=venue` opens the add form on arrival, as Today's Get set up does. */
type Search = { add?: "venue" };

export const Route = createFileRoute("/_signedIn/_tenant/venues/")({
  validateSearch: (search: Record<string, unknown>): Search =>
    search.add === "venue" ? { add: "venue" } : {},
  beforeLoad: ({ context }) => {
    if (!canOpen(context.tenant, "/venues")) throw redirect({ to: "/" });
  },
  component: VenuesPage,
});

function VenuesPage() {
  const { tenant } = Route.useRouteContext();
  const canAdd = can(tenant, "venues:create");
  const canChange = can(tenant, "venues:update");
  const { add } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: venues } = useVenues();
  const [isAdding, setAdding] = useState(add === "venue");
  // Bumped on each opening, so the flow starts again from its first step.
  const [round, setRound] = useState(0);
  const showAdding = (isOpen: boolean) => {
    setAdding(isOpen);
    if (isOpen) setRound((count) => count + 1);
    if (!isOpen && add) void navigate({ search: {}, replace: true });
  };

  return (
    <PageLayout
      title={m.title}
      actions={
        canAdd &&
        venues?.length !== 0 && (
          <Button onPress={() => showAdding(true)}>
            <Plus aria-hidden size={16} />
            {m.addTitle}
          </Button>
        )
      }
    >
      {venues?.length !== 0 && <VenuesHero />}
      <VenueCards
        canFinish={{
          resources: can(tenant, "resources:create"),
          hours: canChange,
          payment: canChange,
        }}
        onAdd={canAdd ? () => showAdding(true) : undefined}
      />
      {canAdd && (
        <FormModal
          isOpen={isAdding}
          onOpenChange={showAdding}
          hue="place"
          icon={MapPin}
          title={m.addTitle}
          size="lg"
        >
          <AddVenueFlow
            key={round}
            venues={venues ?? []}
            onAdded={(venue) =>
              void navigate({ to: "/venues/$venueId", params: { venueId: venue.id } })
            }
          />
        </FormModal>
      )}
    </PageLayout>
  );
}
