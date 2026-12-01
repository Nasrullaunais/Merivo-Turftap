import { createFileRoute, useNavigate } from "@tanstack/react-router";
import type { MyTenant } from "@turftap/contract";
import type { Booking, Membership, Resource } from "@turftap/contract/client";
import { onVenueClock } from "@turftap/ui";
import { BadgeCheck, CalendarDays, CalendarPlus, LayoutGrid } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState } from "../../../components/EmptyState";
import { FormModal } from "../../../components/FormModal";
import { useMediaQuery } from "../../../components/useMediaQuery";
import { canOpen } from "../../../config/routePermissions";
import { BookingDetails } from "../../../features/bookings/BookingDetails";
import { MembershipDetails } from "../../../features/memberships/MembershipDetails";
import { SellMembershipForm } from "../../../features/memberships/SellMembershipForm";
import { useMembership, usePlansOnSale } from "../../../features/memberships/useMemberships";
import { GetSetUp } from "../../../features/today/GetSetUp";
import { NeedsYou } from "../../../features/today/NeedsYou";
import { NowAndNext } from "../../../features/today/NowAndNext";
import { Shortcuts } from "../../../features/today/Shortcuts";
import { ThisWeek } from "../../../features/today/ThisWeek";
import { TodayHero } from "../../../features/today/TodayHero";
import { TodayLayout } from "../../../features/today/TodayLayout";
import { TodaySoFar } from "../../../features/today/TodaySoFar";
import {
  useCheckInCount,
  useMembershipsOwing,
  useNow,
  useNowAndNext,
  useReceiptsToCheck,
  useTodayVenues,
  useWeek,
} from "../../../features/today/useToday";
import { useGetSetUp } from "../../../features/today/useGetSetUp";
import { VenuePills } from "../../../features/today/VenuePills";
import { QuickWalkIn } from "../../../features/walk-ins/QuickWalkIn";
import memberships from "../../../i18n/en/memberships";
import m from "../../../i18n/en/today";
import walkIns from "../../../i18n/en/walkIns";
import { PageLayout } from "../../../layout/PageLayout";
import { can } from "../../../lib/tenant/activeTenant";

export const Route = createFileRoute("/_signedIn/_tenant/")({ component: TodayPage });

/** Tailwind's `lg`: wide enough for the shortcuts to sit in a row inside the greeting. */
const SHORTCUTS_IN_HERO = "(min-width: 64rem)";

/** TOD-01 to TOD-05: the first page staff see, read top to bottom in order of importance. */
function TodayPage() {
  const { tenant, me } = Route.useRouteContext();
  if (!tenant) return <PageLayout title={m.title}>{null}</PageLayout>;
  const name = me.name?.split(" ")[0] || tenant.name;
  return <Today key={tenant.id} tenant={tenant} name={name} />;
}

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

type OpenedBooking = { booking: Booking; resource: Resource; timeZone: string; ready?: "cash" };
/** `opening` counts the times it opened, so each opening starts with nothing answered. */
type OpenedWalkIn = { from?: Resource; opening: number };

function Today({ tenant, name }: { tenant: MyTenant; name: string }) {
  const navigate = useNavigate();
  const shortcutsInHero = useMediaQuery(SHORTCUTS_IN_HERO);
  const now = useNow();
  const setUp = useGetSetUp(tenant);
  const venues = useTodayVenues();
  const shown = venues.shown;
  const live = useNowAndNext(shown, tenant, now);
  const receipts = useReceiptsToCheck(shown, tenant);
  const owing = useMembershipsOwing(shown, tenant);
  const checkIns = useCheckInCount(shown, tenant, now);
  const { week, channels, withGym } = useWeek(shown, venues.picked, tenant, now);
  const places = usePlansOnSale();
  const bookingWindow = useWindow<OpenedBooking>();
  const membershipWindow = useWindow<Membership>();
  const walkInWindow = useWindow<OpenedWalkIn>();
  const [landed, setLanded] = useState<Booking>();
  const [isSelling, setSelling] = useState(false);

  const venueOf = useMemo(
    () => new Map(venues.all?.map((venue) => [venue.id, venue])),
    [venues.all],
  );
  const resources = useMemo(
    () => new Map(live.resources?.map((resource) => [resource.id, resource])),
    [live.resources],
  );
  const timeZoneOf = (venueId: number) => venueOf.get(venueId)?.timeZone ?? "UTC";
  const shownIds = new Set(shown?.map((venue) => venue.id));
  const sellAt = places?.filter((place) => shownIds.has(place.venue.id));
  const gymsShown = shown?.filter((venue) => venue.hasGym) ?? [];
  const hasGym = gymsShown.length > 0;

  const openBooking = (booking: Booking, ready?: "cash") => {
    const resource = resources.get(booking.resourceId);
    if (resource)
      bookingWindow.open({ booking, resource, timeZone: timeZoneOf(booking.venueId), ready });
  };
  const opened = bookingWindow.shown;
  const canBook = can(tenant, "bookings:create") && (shown?.length ?? 0) > 0;
  const openWalkIn = (from?: Resource) =>
    walkInWindow.open({ from, opening: (walkInWindow.shown?.opening ?? 0) + 1 });
  const { data: membershipNow } = useMembership(membershipWindow.shown);
  const membershipVenue = membershipNow && venueOf.get(membershipNow.venueId);

  const pills = venues.all && (
    <VenuePills venues={venues.all} picked={venues.picked} onPick={venues.pick} />
  );
  const readable = {
    receipts: can(tenant, "payments:read"),
    bookings: can(tenant, "bookings:read"),
    memberships: can(tenant, "memberships:read"),
    week: can(tenant, "summaries:read"),
  };
  const needGroups = [
    readable.receipts && receipts.data,
    readable.bookings && live.balances,
    readable.memberships && owing,
  ].filter((group) => group !== false);
  const needCount =
    needGroups.length === 0
      ? null
      : needGroups.some((group) => group === undefined)
        ? undefined
        : needGroups.reduce((sum, group) => sum + (group?.length ?? 0), 0);

  const shortcuts = (
    <Shortcuts
      onWalkIn={canBook ? () => openWalkIn() : undefined}
      checkIn={canOpen(tenant, "/check-ins") && hasGym}
      checkInAt={gymsShown.length === 1 ? gymsShown[0]!.id : undefined}
      onSell={
        can(tenant, "memberships:create") && sellAt?.length ? () => setSelling(true) : undefined
      }
    />
  );

  return (
    <PageLayout title={m.title}>
      <TodayLayout
        isReady={setUp.isReady}
        hero={
          <TodayHero
            now={now}
            timeZone={shown?.[0]?.timeZone}
            name={name}
            needCount={setUp.nothingYet ? null : needCount}
            pills={pills}
            shortcuts={shortcutsInHero && !setUp.nothingYet ? shortcuts : undefined}
          />
        }
        top={
          setUp.panel ? (
            <GetSetUp panel={setUp.panel} />
          ) : (
            setUp.nothingYet && (
              <EmptyState hue="place" icon={LayoutGrid}>
                {m.noResources}
              </EmptyState>
            )
          )
        }
        onlyTop={setUp.nothingYet}
        needsYou={
          (readable.receipts || readable.bookings || readable.memberships) && (
            <NeedsYou
              now={now}
              receipts={readable.receipts ? receipts.data : null}
              balances={readable.bookings ? live.balances : null}
              memberships={readable.memberships ? owing : null}
              resources={resources}
              timeZoneOf={timeZoneOf}
              onBalance={(booking) => openBooking(booking, "cash")}
              onMembership={membershipWindow.open}
            />
          )
        }
        shortcuts={!shortcutsInHero && shortcuts}
        nowAndNext={
          readable.bookings && (
            <NowAndNext
              now={now}
              venueCards={live.venueCards}
              onBooking={(booking) => openBooking(booking)}
              onFree={canBook ? openWalkIn : undefined}
              landed={landed}
            />
          )
        }
        side={
          <>
            <TodaySoFar
              bookings={readable.bookings ? live.bookingCount : null}
              checkIns={can(tenant, "check-ins:read") && hasGym ? checkIns : null}
              full={readable.week ? week && (week.fillToday ?? 0) : null}
            />
            {readable.week && <ThisWeek week={week} channels={channels} withGym={withGym} />}
          </>
        }
      />

      <FormModal
        isOpen={bookingWindow.isOpen}
        onOpenChange={bookingWindow.setOpen}
        hue="booking"
        icon={CalendarDays}
        title={opened?.booking.customerName ?? ""}
        size="lg"
      >
        {opened && (
          <BookingDetails
            key={`${opened.booking.id}-${opened.ready}`}
            booking={opened.booking}
            resource={opened.resource}
            timeZone={opened.timeZone}
            tenant={tenant}
            ready={opened.ready}
            onOpenReceipt={(id) =>
              void navigate({ to: "/receipt-checks", search: { receipt: id } })
            }
          />
        )}
      </FormModal>
      {canBook && shown && (
        <FormModal
          isOpen={walkInWindow.isOpen}
          onOpenChange={walkInWindow.setOpen}
          hue="booking"
          icon={CalendarPlus}
          title={walkIns.title}
        >
          {walkInWindow.shown && (
            <QuickWalkIn
              key={walkInWindow.shown.opening}
              venues={shown}
              today={onVenueClock(now, shown[0]!.timeZone).date}
              from={walkInWindow.shown.from}
              onBooked={(booking) => {
                walkInWindow.setOpen(false);
                setLanded(booking);
              }}
            />
          )}
        </FormModal>
      )}
      {membershipNow && membershipVenue && (
        <FormModal
          isOpen={membershipWindow.isOpen}
          onOpenChange={membershipWindow.setOpen}
          hue="membership"
          icon={BadgeCheck}
          title={membershipNow.customerName}
          size="lg"
        >
          <MembershipDetails
            key={membershipNow.id}
            membership={membershipNow}
            venueName={(venues.all?.length ?? 0) > 1 ? membershipVenue.name : undefined}
            timeZone={membershipVenue.timeZone}
            today={onVenueClock(now, membershipVenue.timeZone).date}
            canTakeCash={can(tenant, "payments:create")}
            ready="cash"
          />
        </FormModal>
      )}
      {sellAt && sellAt.length > 0 && (
        <FormModal
          isOpen={isSelling}
          onOpenChange={setSelling}
          hue="membership"
          icon={BadgeCheck}
          title={memberships.sell}
          size="lg"
        >
          <SellMembershipForm places={sellAt} onSold={() => setSelling(false)} />
        </FormModal>
      )}
    </PageLayout>
  );
}
