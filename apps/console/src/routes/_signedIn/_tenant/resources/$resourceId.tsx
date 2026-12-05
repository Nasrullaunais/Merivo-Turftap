import { createFileRoute, redirect } from "@tanstack/react-router";
import { getResourceOptions } from "@turftap/contract/client/react-query";
import { Ban } from "lucide-react";
import { useState } from "react";

import { FormModal } from "../../../../components/FormModal";
import { Spot } from "../../../../components/Spot";
import { canOpen } from "../../../../config/routePermissions";
import { BlockedTimeList } from "../../../../features/blocked-times/BlockedTimeList";
import { BlockFlow } from "../../../../features/blocked-times/BlockFlow";
import { PhotoGallery } from "../../../../features/photos/PhotoGallery";
import { PriceBoard } from "../../../../features/price-rules/PriceBoard";
import {
  ResourceBackLink,
  type ResourcePart,
  ResourceHero,
  ResourceVenueName,
} from "../../../../features/resources/ResourceHero";
import blockedTimes from "../../../../i18n/en/blockedTimes";
import { PageLayout, TwoColumns } from "../../../../layout/PageLayout";
import { idParam, loadRecord } from "../../../../lib/routing/addressRecord";
import { can } from "../../../../lib/tenant/activeTenant";

export const Route = createFileRoute("/_signedIn/_tenant/resources/$resourceId")({
  params: {
    parse: ({ resourceId }) => ({ resourceId: idParam(resourceId) }),
    stringify: ({ resourceId }) => ({ resourceId: String(resourceId) }),
  },
  beforeLoad: ({ context }) => {
    if (!canOpen(context.tenant, "/resources/$resourceId")) throw redirect({ to: "/" });
  },
  // The page shows its own error, so the query client doesn't toast it as well.
  loader: ({ context, params }) =>
    loadRecord(
      context.queryClient.ensureQueryData({
        ...getResourceOptions({ path: { id: params.resourceId } }),
        meta: { silent: true },
      }),
    ),
  component: ResourcePage,
});

/** The block window: closed, or open on a day pressed in the two-week view (or none). */
type Blocking = { round: number; date?: string };

function ResourcePage() {
  const { tenant } = Route.useRouteContext();
  const { resourceId } = Route.useParams();
  const canBlock = can(tenant, "blocked-times:create");
  const [asked, setAsked] = useState<{ part: ResourcePart; at: number }>();
  const [blocking, setBlocking] = useState<Blocking>();
  const [isBlocking, setIsBlocking] = useState(false);
  const askedAt = (part: ResourcePart) => (asked?.part === part ? asked.at : undefined);
  const block = (date?: string) => {
    // A new round starts the steps again; the window keeps its content while it fades out.
    setBlocking((last) => ({ round: (last?.round ?? 0) + 1, date }));
    setIsBlocking(true);
  };

  return (
    <PageLayout
      title={<ResourceVenueName resourceId={resourceId} />}
      back={<ResourceBackLink resourceId={resourceId} />}
    >
      <ResourceHero
        key={resourceId}
        resourceId={resourceId}
        onGo={(part) => setAsked({ part, at: Date.now() })}
        onBlock={canBlock ? () => block() : undefined}
        canChange={can(tenant, "resources:update")}
      />
      <TwoColumns
        main={
          <Spot hue="money" askedAt={askedAt("prices")}>
            <PriceBoard
              key={resourceId}
              resourceId={resourceId}
              canChangeDefault={can(tenant, "resources:update")}
              canAdd={can(tenant, "price-rules:create")}
              canDelete={can(tenant, "price-rules:delete")}
            />
          </Spot>
        }
        side={
          <>
            <Spot hue="plain" askedAt={askedAt("blockedTimes")}>
              <BlockedTimeList
                key={resourceId}
                resourceId={resourceId}
                canUnblock={can(tenant, "blocked-times:delete")}
                onBlock={canBlock ? block : undefined}
              />
            </Spot>
            <Spot hue="place" askedAt={askedAt("photos")}>
              <PhotoGallery
                key={resourceId}
                owner={{ resourceId }}
                canAdd={can(tenant, "photos:create")}
                canMove={can(tenant, "photos:update")}
                canDelete={can(tenant, "photos:delete")}
                lively
              />
            </Spot>
          </>
        }
      />
      {canBlock && (
        <FormModal
          isOpen={isBlocking}
          onOpenChange={setIsBlocking}
          hue="plain"
          icon={Ban}
          title={blockedTimes.addTitle}
          size="lg"
        >
          {blocking && (
            <BlockFlow
              key={`${resourceId}-${blocking.round}`}
              resourceId={resourceId}
              date={blocking.date}
              onBlocked={() => setIsBlocking(false)}
            />
          )}
        </FormModal>
      )}
    </PageLayout>
  );
}
