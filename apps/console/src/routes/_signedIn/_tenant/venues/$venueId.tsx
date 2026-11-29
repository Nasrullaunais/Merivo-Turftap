import { createFileRoute, redirect } from "@tanstack/react-router";
import { Id } from "@turftap/contract";
import { LayoutGrid } from "lucide-react";
import { useState } from "react";

import { AddSlot } from "../../../../components/AddSlot";
import { BackLink } from "../../../../components/BackLink";
import { FormModal } from "../../../../components/FormModal";
import { canOpen } from "../../../../config/routePermissions";
import { ClosedDateList } from "../../../../features/closed-dates/ClosedDateList";
import { CloseDateForm } from "../../../../features/closed-dates/CloseDateForm";
import { PhotoGallery } from "../../../../features/photos/PhotoGallery";
import { AddResourceForm } from "../../../../features/resources/AddResourceForm";
import { ResourceList } from "../../../../features/resources/ResourceList";
import { GymSettings } from "../../../../features/venues/GymSettings";
import { OpeningHoursCard } from "../../../../features/venues/OpeningHoursCard";
import { PaymentSettings } from "../../../../features/venues/PaymentSettings";
import { VenueHeader } from "../../../../features/venues/VenueHeading";
import closedDates from "../../../../i18n/en/closedDates";
import resources from "../../../../i18n/en/resources";
import m from "../../../../i18n/en/venues";
import { PageLayout, TwoColumns } from "../../../../layout/PageLayout";
import { can } from "../../../../lib/tenant/activeTenant";

/** Today's Get set up opens the add-resource form, or brings the payment settings into view. */
type Search = { add?: "resource"; show?: "payment" };

export const Route = createFileRoute("/_signedIn/_tenant/venues/$venueId")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    ...(search.add === "resource" && { add: "resource" }),
    ...(search.show === "payment" && { show: "payment" }),
  }),
  params: {
    parse: ({ venueId }) => ({ venueId: Id.parse(Number(venueId)) }),
    stringify: ({ venueId }) => ({ venueId: String(venueId) }),
  },
  beforeLoad: ({ context }) => {
    if (!canOpen(context.tenant, "/venues/$venueId")) throw redirect({ to: "/" });
  },
  component: VenuePage,
});

function VenuePage() {
  const { tenant } = Route.useRouteContext();
  const { venueId } = Route.useParams();
  const canAddResource = can(tenant, "resources:create");
  const { add, show } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [isAdding, setAdding] = useState(add === "resource" && canAddResource);
  const showAdding = (isOpen: boolean) => {
    setAdding(isOpen);
    if (!isOpen && add)
      void navigate({ search: (search) => ({ ...search, add: undefined }), replace: true });
  };

  return (
    <PageLayout title={m.title} back={<BackLink to="/venues" label={m.backToVenues} />}>
      <VenueHeader venueId={venueId} />
      <TwoColumns
        main={
          <>
            <ResourceList
              venueId={venueId}
              canTurnOff={can(tenant, "resources:delete")}
              onAdd={canAddResource ? () => setAdding(true) : undefined}
            />
            <PhotoGallery
              owner={{ venueId }}
              canAdd={can(tenant, "photos:create")}
              canMove={can(tenant, "photos:update")}
              canDelete={can(tenant, "photos:delete")}
            />
            <PaymentSettings
              venueId={venueId}
              canChange={can(tenant, "venues:update")}
              isAsked={show === "payment"}
            />
          </>
        }
        side={
          <>
            <OpeningHoursCard venueId={venueId} />
            <GymSettings venueId={venueId} canChange={can(tenant, "venues:update")} />
            <ClosedDateList
              venueId={venueId}
              canReopen={can(tenant, "closed-dates:delete")}
              addSlot={
                can(tenant, "closed-dates:create") && (
                  <AddSlot label={closedDates.addTitle}>
                    {(fold) => <CloseDateForm venueId={venueId} onClosed={fold} />}
                  </AddSlot>
                )
              }
            />
          </>
        }
      />
      {canAddResource && (
        <FormModal
          isOpen={isAdding}
          onOpenChange={showAdding}
          hue="place"
          icon={LayoutGrid}
          title={resources.addTitle}
        >
          <AddResourceForm venueId={venueId} onAdded={() => showAdding(false)} />
        </FormModal>
      )}
    </PageLayout>
  );
}
