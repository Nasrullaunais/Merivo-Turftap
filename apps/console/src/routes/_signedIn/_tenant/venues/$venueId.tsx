import { createFileRoute, redirect } from "@tanstack/react-router";
import { getVenueOptions } from "@turftap/contract/client/react-query";
import { LayoutGrid, MapPin } from "lucide-react";
import { useState } from "react";

import { AddSlot } from "../../../../components/AddSlot";
import { BackLink } from "../../../../components/BackLink";
import { FormModal } from "../../../../components/FormModal";
import { Spot } from "../../../../components/Spot";
import { canOpen } from "../../../../config/routePermissions";
import { ClosedDateList } from "../../../../features/closed-dates/ClosedDateList";
import { CloseDateForm } from "../../../../features/closed-dates/CloseDateForm";
import { PhotoGallery } from "../../../../features/photos/PhotoGallery";
import { AddResourceFlow } from "../../../../features/resources/AddResourceFlow";
import { ResourceList } from "../../../../features/resources/ResourceList";
import { EditVenueForm } from "../../../../features/venues/EditVenueForm";
import { GymSettings } from "../../../../features/venues/GymSettings";
import { OpeningHoursCard } from "../../../../features/venues/OpeningHoursCard";
import { PaymentSettings } from "../../../../features/venues/PaymentSettings";
import { useVenue } from "../../../../features/venues/useVenue";
import { type VenuePart, VenueHero } from "../../../../features/venues/VenueHero";
import closedDates from "../../../../i18n/en/closedDates";
import resources from "../../../../i18n/en/resources";
import m from "../../../../i18n/en/venues";
import { PageLayout, TwoColumns } from "../../../../layout/PageLayout";
import { idParam, loadRecord } from "../../../../lib/routing/addressRecord";
import { can } from "../../../../lib/tenant/activeTenant";

/** Today's Get set up and the venue cards open the add-resource form, or a part to set up. */
type Search = { add?: "resource"; show?: "payment" | "hours" };

export const Route = createFileRoute("/_signedIn/_tenant/venues/$venueId")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    ...(search.add === "resource" && { add: "resource" }),
    ...((search.show === "payment" || search.show === "hours") && { show: search.show }),
  }),
  params: {
    parse: ({ venueId }) => ({ venueId: idParam(venueId) }),
    stringify: ({ venueId }) => ({ venueId: String(venueId) }),
  },
  beforeLoad: ({ context }) => {
    if (!canOpen(context.tenant, "/venues/$venueId")) throw redirect({ to: "/" });
  },
  // The page shows its own error, so the query client doesn't toast it as well.
  loader: ({ context, params }) =>
    loadRecord(
      context.queryClient.ensureQueryData({
        ...getVenueOptions({ path: { id: params.venueId } }),
        meta: { silent: true },
      }),
    ),
  component: VenuePage,
});

/** Which part was asked for, and whether to open it for setting up. */
type Asked = { part: VenuePart; at: number; edit: boolean };

function VenuePage() {
  const { tenant } = Route.useRouteContext();
  const { venueId } = Route.useParams();
  const { data: venue } = useVenue(venueId);
  const canAddResource = can(tenant, "resources:create");
  const canChange = can(tenant, "venues:update");
  const { add, show } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [isAdding, setAdding] = useState(add === "resource" && canAddResource);
  // Bumped on each opening, so the add flow starts again from its first step.
  const [round, setRound] = useState(0);
  const [isEditing, setEditing] = useState(false);
  const [asked, setAsked] = useState<Asked | undefined>(() =>
    show ? { part: show, at: 1, edit: true } : undefined,
  );

  const showAdding = (isOpen: boolean) => {
    setAdding(isOpen);
    if (isOpen) setRound((count) => count + 1);
    if (!isOpen && add)
      void navigate({ search: (search) => ({ ...search, add: undefined }), replace: true });
  };
  const go = (part: VenuePart, needsSetUp: boolean) => {
    if (part === "resources" && needsSetUp && canAddResource) return showAdding(true);
    setAsked({ part, at: Date.now(), edit: needsSetUp });
  };
  const askedAt = (part: VenuePart) => (asked?.part === part ? asked.at : undefined);
  const editAsked = (part: VenuePart) =>
    asked?.part === part && asked.edit ? asked.at : undefined;

  return (
    <PageLayout title={m.title} back={<BackLink to="/venues" label={m.backToVenues} />}>
      <VenueHero
        venueId={venueId}
        onGo={go}
        onEdit={canChange ? () => setEditing(true) : undefined}
        canFinish={{ resources: canAddResource, hours: canChange, payment: canChange }}
      />
      <TwoColumns
        main={
          <>
            <Spot hue="place" askedAt={askedAt("resources")}>
              <ResourceList
                venueId={venueId}
                canTurnOff={can(tenant, "resources:delete")}
                onAdd={canAddResource ? () => showAdding(true) : undefined}
              />
            </Spot>
            <Spot hue="money" askedAt={askedAt("payment")}>
              <PaymentSettings
                venueId={venueId}
                canChange={canChange}
                editAsked={editAsked("payment")}
              />
            </Spot>
            <Spot hue="place" askedAt={askedAt("photos")}>
              <PhotoGallery
                owner={{ venueId }}
                canAdd={can(tenant, "photos:create")}
                canMove={can(tenant, "photos:update")}
                canDelete={can(tenant, "photos:delete")}
                lively
              />
            </Spot>
          </>
        }
        side={
          <>
            <Spot hue="plain" askedAt={askedAt("hours")}>
              <OpeningHoursCard
                venueId={venueId}
                canChange={canChange}
                editAsked={editAsked("hours")}
              />
            </Spot>
            <Spot hue="plain" askedAt={askedAt("closedDates")}>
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
            </Spot>
            <Spot hue="membership" askedAt={askedAt("gym")}>
              <GymSettings venueId={venueId} canChange={canChange} />
            </Spot>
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
          size="lg"
        >
          <AddResourceFlow key={round} venueId={venueId} onAdded={() => showAdding(false)} />
        </FormModal>
      )}
      {canChange && venue && (
        <FormModal
          isOpen={isEditing}
          onOpenChange={setEditing}
          hue="place"
          icon={MapPin}
          title={m.edit.title}
        >
          <EditVenueForm key={String(isEditing)} venue={venue} onDone={() => setEditing(false)} />
        </FormModal>
      )}
    </PageLayout>
  );
}
