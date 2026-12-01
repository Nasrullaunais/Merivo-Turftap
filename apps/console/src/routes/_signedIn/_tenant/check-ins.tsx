import { Skeleton } from "@heroui/react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { phoneShown } from "@turftap/contract";
import type { CheckIn } from "@turftap/contract/client";
import { BadgeCheck, Dumbbell } from "lucide-react";
import { useCallback, useState } from "react";

import { EmptyState } from "../../../components/EmptyState";
import { FormModal } from "../../../components/FormModal";
import { canOpen } from "../../../config/routePermissions";
import { CheckInDesk, type Picked } from "../../../features/check-ins/CheckInDesk";
import { TodayCheckIns } from "../../../features/check-ins/TodayCheckIns";
import { useDeskVenues, useTodaysCheckIns } from "../../../features/check-ins/useCheckIns";
import { SellMembershipForm } from "../../../features/memberships/SellMembershipForm";
import { usePlansOnSale } from "../../../features/memberships/useMemberships";
import m from "../../../i18n/en/checkIns";
import gym from "../../../i18n/en/gym";
import { PageLayout, TwoColumns } from "../../../layout/PageLayout";
import { can } from "../../../lib/tenant/activeTenant";
import { useVenueToday } from "../../../lib/time/useVenueToday";

export const Route = createFileRoute("/_signedIn/_tenant/check-ins")({
  beforeLoad: ({ context }) => {
    if (!canOpen(context.tenant, "/check-ins")) throw redirect({ to: "/" });
  },
  component: CheckInsPage,
});

/** A desk usually stands at one venue, so the venue picked last time opens first. */
const DESK_VENUE_KEY = "tt.checkInVenue";

function CheckInsPage() {
  const { tenant } = Route.useRouteContext();
  const { data: deskVenues } = useDeskVenues();
  const [venueId, setVenueId] = useState(() => Number(localStorage.getItem(DESK_VENUE_KEY)));
  const venue = deskVenues?.find((each) => each.id === venueId) ?? deskVenues?.[0];
  const pickVenue = (id: number) => {
    setVenueId(id);
    localStorage.setItem(DESK_VENUE_KEY, String(id));
  };

  return (
    <PageLayout title={m.title}>
      {!deskVenues ? (
        <TwoColumns
          main={
            <div
              role="status"
              aria-label={m.loading}
              className="flex items-end gap-4 tt-surface p-6"
            >
              <Skeleton className="size-14 shrink-0 rounded-2xl max-sm:hidden" />
              <div className="grid flex-1 gap-2">
                <Skeleton className="h-3.5 w-28 rounded" />
                <Skeleton className="h-14 w-full rounded-2xl" />
              </div>
            </div>
          }
          side={<TodayCheckIns checkIns={undefined} timeZone="UTC" canUndo={false} />}
        />
      ) : !venue ? (
        <EmptyState
          hue="membership"
          icon={Dumbbell}
          action={
            canOpen(tenant, "/venues") && (
              <Link to="/venues" className="font-medium text-accent hover:underline">
                {m.openVenues}
              </Link>
            )
          }
        >
          {m.noGyms}
        </EmptyState>
      ) : (
        <Desk venues={deskVenues} venue={venue} onVenue={pickVenue} />
      )}
    </PageLayout>
  );
}

type DeskProps = Pick<React.ComponentProps<typeof CheckInDesk>, "venues" | "venue" | "onVenue">;
type Selling = { opening: number; customer?: Picked; planId?: number };

function Desk({ venues: all, venue, onVenue }: DeskProps) {
  const { tenant } = Route.useRouteContext();
  const today = useVenueToday(venue.timeZone)!;
  const { data: todaysCheckIns } = useTodaysCheckIns(venue.id, today);
  const places = usePlansOnSale()?.filter((place) => place.venue.id === venue.id);
  const [typed, setTyped] = useState("");
  const [picked, setPicked] = useState<Picked>();
  const [selling, setSelling] = useState<Selling>();
  const [isSellOpen, setSellOpen] = useState(false);
  const canSell = can(tenant, "memberships:create") && (places?.length ?? 0) > 0;

  const onType = useCallback((value: string) => {
    setTyped(value);
    setPicked(undefined);
  }, []);
  const open = useCallback((customer: Picked) => {
    setTyped(phoneShown(customer.phone));
    setPicked(customer);
  }, []);
  const onOpen = useCallback(
    (checkIn: CheckIn) =>
      open({ id: checkIn.customerId, name: checkIn.customerName, phone: checkIn.customerPhone }),
    [open],
  );
  const sell = (customer?: Picked, planId?: number) => {
    setSelling({ opening: (selling?.opening ?? 0) + 1, customer, planId });
    setSellOpen(true);
  };

  return (
    <>
      <TwoColumns
        main={
          <CheckInDesk
            venues={all}
            venue={venue}
            onVenue={onVenue}
            today={today}
            todaysCheckIns={todaysCheckIns}
            typed={typed}
            onType={onType}
            picked={picked}
            onPick={setPicked}
            onOpen={open}
            onSell={canSell ? sell : undefined}
            can={{
              checkIn: can(tenant, "check-ins:create"),
              takeCash: can(tenant, "payments:create"),
            }}
          />
        }
        side={
          <div className="animate-tt-card-in [animation-delay:90ms]">
            <TodayCheckIns
              checkIns={todaysCheckIns}
              timeZone={venue.timeZone}
              canUndo={can(tenant, "check-ins:delete")}
              onOpen={onOpen}
            />
          </div>
        }
      />
      {canSell && places && (
        <FormModal
          isOpen={isSellOpen}
          onOpenChange={setSellOpen}
          hue="membership"
          icon={BadgeCheck}
          title={gym.sell}
          size="lg"
        >
          {selling && (
            <SellMembershipForm
              key={selling.opening}
              places={places}
              start={{
                planId: selling.planId,
                who: selling.customer && {
                  phone: selling.customer.phone,
                  name: selling.customer.name,
                },
              }}
              onSold={() => setSellOpen(false)}
            />
          )}
        </FormModal>
      )}
    </>
  );
}
