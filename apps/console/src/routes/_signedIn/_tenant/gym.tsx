import { Button, Label, SearchField } from "@heroui/react";
import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import type { Membership, MembershipPlan } from "@turftap/contract/client";
import { onVenueClock } from "@turftap/ui";
import { BadgeCheck, Dumbbell, Layers, MapPin, Plus } from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { EmptyState } from "../../../components/EmptyState";
import { FormModal } from "../../../components/FormModal";
import { TrackPills } from "../../../components/Pills";
import { canOpen } from "../../../config/routePermissions";
import { AddPlanForm } from "../../../features/membership-plans/AddPlanForm";
import { PlanRail, PlanRailSkeleton } from "../../../features/membership-plans/PlanRail";
import { useMembershipPlans } from "../../../features/membership-plans/useMembershipPlans";
import { GymHero } from "../../../features/memberships/GymHero";
import {
  byWhatNeedsAHand,
  gymModel,
  isRenewed,
  matches,
  type Show,
} from "../../../features/memberships/gymModel";
import {
  MembershipCards,
  MembershipCardsSkeleton,
} from "../../../features/memberships/MembershipCards";
import { MembershipDetails } from "../../../features/memberships/MembershipDetails";
import { SellMembershipForm } from "../../../features/memberships/SellMembershipForm";
import { ShowChips } from "../../../features/memberships/ShowChips";
import {
  useCheckedInToday,
  useMemberships,
  useMembershipVenues,
  usePlansOnSale,
} from "../../../features/memberships/useMemberships";
import m from "../../../i18n/en/gym";
import planWords from "../../../i18n/en/membershipPlans";
import memberships from "../../../i18n/en/memberships";
import { PageLayout } from "../../../layout/PageLayout";
import { can } from "../../../lib/tenant/activeTenant";

export const Route = createFileRoute("/_signedIn/_tenant/gym")({
  beforeLoad: ({ context }) => {
    if (!canOpen(context.tenant, "/gym")) throw redirect({ to: "/" });
  },
  component: GymPage,
});

const ALL = "all";
const DAYS_IN_A_MONTH = 30;

/** Shortest first, so a gym's plans read like a price list. */
const daysLong = (plan: MembershipPlan) =>
  plan.lengthCount * (plan.lengthUnit === "MONTHS" ? DAYS_IN_A_MONTH : 1);

type Selling = { opening: number; start?: Parameters<typeof SellMembershipForm>[0]["start"] };
type Opened = { membership: Membership; ready?: "cash" };

/** MEM-01 to MEM-05: everything the gym sells and who holds it, on one page. */
function GymPage() {
  const { tenant } = Route.useRouteContext();
  const [now] = useState(() => new Date());
  const { data } = useMemberships();
  const { data: venues } = useMembershipVenues();
  const { data: plans } = useMembershipPlans();
  const places = usePlansOnSale();
  const [pickedId, setPickedId] = useState<number>();
  const [show, setShow] = useState<Show>("all");
  const [search, setSearch] = useState("");
  const [selling, setSelling] = useState<Selling>();
  const [isSellOpen, setSellOpen] = useState(false);
  const [opened, setOpened] = useState<Opened>();
  const [isDetailsOpen, setDetailsOpen] = useState(false);
  const [adding, setAdding] = useState<{ venueId: number; opening: number }>();
  const [isAddOpen, setAddOpen] = useState(false);
  const list = useRef<HTMLElement>(null);

  const venueMap = useMemo(() => new Map(venues?.map((venue) => [venue.id, venue])), [venues]);
  const gyms = venues?.filter((venue) => venue.active && venue.hasGym);
  const picked = gyms?.find((venue) => venue.id === pickedId);
  const shownGyms = picked ? [picked] : gyms;
  const isShown = (venueId: number) => !picked || picked.id === venueId;
  const todayAt = (venueId: number) => {
    const venue = venueMap.get(venueId);
    return venue && onVenueClock(now, venue.timeZone).date;
  };
  const checkedIn = useCheckedInToday(shownGyms, now, can(tenant, "check-ins:read"));

  const all = (data?.memberships ?? []).filter((membership) => isShown(membership.venueId));
  const model = gymModel(all, todayAt);
  const openedNow =
    opened && (all.find((one) => one.id === opened.membership.id) ?? opened.membership);
  const listed = all.filter(model.is[show]).filter(matches(search)).sort(byWhatNeedsAHand(model));
  const sellAt = places?.filter((place) => isShown(place.venue.id));
  const canSell = can(tenant, "memberships:create") && (sellAt?.length ?? 0) > 0;
  const shownPlans = plans
    ?.filter((plan) => isShown(plan.venueId) && venueMap.get(plan.venueId)?.hasGym)
    .sort(
      (a, b) =>
        (venueMap.get(a.venueId)?.name ?? "").localeCompare(venueMap.get(b.venueId)?.name ?? "") ||
        daysLong(a) - daysLong(b),
    );
  const activeOn = (planId: number) =>
    data && all.filter((each) => each.planId === planId && each.status === "ACTIVE").length;
  const canRenew = (membership: Membership) =>
    (model.endingSoon(membership) || membership.status === "ENDED") && !isRenewed(membership, all);

  const sell = (start?: Selling["start"]) => {
    setDetailsOpen(false);
    setSelling({ opening: (selling?.opening ?? 0) + 1, start });
    setSellOpen(true);
  };
  const renew = (membership: Membership) =>
    sell({
      planId: membership.planId,
      who: { phone: membership.customerPhone, name: membership.customerName },
    });
  const open = (membership: Membership, ready?: "cash") => {
    setOpened({ membership, ready });
    setDetailsOpen(true);
  };
  const showOnly = (picked: Show) => {
    setShow(picked);
    setSearch("");
    const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    list.current?.scrollIntoView?.({ behavior: calm ? "auto" : "smooth", block: "start" });
  };
  const addPlanAt = (venueId: number) => {
    setAdding({ venueId, opening: (adding?.opening ?? 0) + 1 });
    setAddOpen(true);
  };

  if (gyms?.length === 0)
    return (
      <PageLayout title={m.title}>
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
      </PageLayout>
    );

  const gymZone = shownGyms?.[0]?.timeZone;
  const isFiltered = show !== "all" || search.trim() !== "";
  return (
    <PageLayout title={m.title}>
      <GymHero
        today={gymZone && onVenueClock(now, gymZone).date}
        timeZone={gymZone}
        checkedIn={can(tenant, "check-ins:read") ? checkedIn : null}
        needs={
          data && {
            endingSoon: model.countOf("endingSoon"),
            owing: model.countOf("owing"),
            toCheck: model.toCheck,
          }
        }
        onShow={showOnly}
        pills={
          gyms &&
          gyms.length > 1 && (
            <TrackPills
              name="gymVenue"
              label={m.venueLabel}
              value={picked ? String(picked.id) : ALL}
              onChange={(value) => setPickedId(value === ALL ? undefined : Number(value))}
              choices={[
                { value: ALL, label: m.allGyms, icon: Layers },
                ...gyms.map((venue) => ({
                  value: String(venue.id),
                  label: venue.name,
                  icon: MapPin,
                })),
              ]}
            />
          )
        }
        canCheckIn={canOpen(tenant, "/check-ins")}
        onSell={canSell ? () => sell() : undefined}
        isSellLoading={can(tenant, "memberships:create") && !places}
      />

      {!shownPlans || !gyms ? (
        <PlanRailSkeleton />
      ) : (
        <PlanRail
          plans={shownPlans}
          venueNameOf={
            gyms.length > 1 && !picked ? (venueId) => venueMap.get(venueId)?.name : undefined
          }
          activeOn={activeOn}
          onSell={canSell ? (plan) => sell({ planId: plan.id }) : undefined}
          canTurnOff={can(tenant, "membership-plans:delete")}
          onAdd={
            can(tenant, "membership-plans:create")
              ? () => addPlanAt(picked?.id ?? gyms[0]!.id)
              : undefined
          }
        />
      )}

      <section
        ref={list}
        aria-labelledby="memberships-heading"
        className="grid min-w-0 scroll-mt-4 grid-cols-[minmax(0,1fr)] gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="memberships-heading" className="text-lg font-semibold">
            {m.memberships}
          </h2>
          {data && data.memberships.length > 0 && (
            <SearchField
              aria-label={memberships.search}
              value={search}
              onChange={setSearch}
              className="w-full sm:w-72"
            >
              <Label className="sr-only">{memberships.search}</Label>
              <SearchField.Group>
                <SearchField.SearchIcon />
                <SearchField.Input placeholder={memberships.search} />
                <SearchField.ClearButton />
              </SearchField.Group>
            </SearchField>
          )}
        </div>
        {data && all.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            <ShowChips show={show} onShow={setShow} countOf={(each) => model.countOf(each)} />
            <span aria-live="polite" className="text-sm text-muted tabular-nums">
              {memberships.shownOf(listed.length, all.length)}
              {data.total > data.memberships.length &&
                ` · ${memberships.newestOnly(data.memberships.length, data.total)}`}
            </span>
          </div>
        )}
        {!data || !venues ? (
          <MembershipCardsSkeleton label={memberships.loading} />
        ) : (
          <MembershipCards
            memberships={listed}
            venues={venueMap}
            todayAt={todayAt}
            isFiltered={isFiltered}
            onOpen={(membership) => open(membership)}
            onRenew={canSell ? renew : undefined}
            canRenew={canRenew}
            onTakeCash={
              can(tenant, "payments:create") ? (membership) => open(membership, "cash") : undefined
            }
            canCheckReceipts={canOpen(tenant, "/receipt-checks")}
            empty={
              <EmptyState
                hue="membership"
                icon={BadgeCheck}
                action={
                  canSell && (
                    <Button onPress={() => sell()}>
                      <Plus aria-hidden size={16} />
                      {m.sell}
                    </Button>
                  )
                }
              >
                {memberships.none}
              </EmptyState>
            }
          />
        )}
      </section>

      {canSell && sellAt && (
        <FormModal
          isOpen={isSellOpen}
          onOpenChange={setSellOpen}
          hue="membership"
          icon={BadgeCheck}
          title={m.sell}
          size="lg"
        >
          {selling && (
            <SellMembershipForm
              key={selling.opening}
              places={sellAt}
              start={selling.start}
              onSold={() => {
                setSellOpen(false);
                setShow("all");
                setSearch("");
              }}
            />
          )}
        </FormModal>
      )}
      {openedNow && venueMap.get(openedNow.venueId) && (
        <FormModal
          isOpen={isDetailsOpen}
          onOpenChange={setDetailsOpen}
          hue="membership"
          icon={BadgeCheck}
          title={openedNow.customerName}
          size="lg"
        >
          <MembershipDetails
            key={`${openedNow.id}-${opened?.ready}`}
            membership={openedNow}
            venueName={venueMap.size > 1 ? venueMap.get(openedNow.venueId)!.name : undefined}
            timeZone={venueMap.get(openedNow.venueId)!.timeZone}
            today={todayAt(openedNow.venueId)}
            canTakeCash={can(tenant, "payments:create")}
            ready={opened?.ready}
            onRenew={canSell && canRenew(openedNow) ? () => renew(openedNow) : undefined}
          />
        </FormModal>
      )}
      {can(tenant, "membership-plans:create") && gyms && (
        <FormModal
          isOpen={isAddOpen}
          onOpenChange={setAddOpen}
          hue="membership"
          icon={BadgeCheck}
          title={planWords.addTitle}
        >
          {adding && (
            <AddPlanForm
              key={adding.opening}
              venues={gyms}
              venueId={adding.venueId}
              onAdded={() => setAddOpen(false)}
            />
          )}
        </FormModal>
      )}
    </PageLayout>
  );
}
