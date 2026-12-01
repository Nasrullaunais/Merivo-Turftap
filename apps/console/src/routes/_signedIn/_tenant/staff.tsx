import { Button, Label, SearchField } from "@heroui/react";
import { createFileRoute, redirect } from "@tanstack/react-router";
import type { StaffRole } from "@turftap/contract";
import type { Staff } from "@turftap/contract/client";
import { Layers, MapPin, Plus, Send, UserPlus } from "lucide-react";
import { useState } from "react";

import { FormModal } from "../../../components/FormModal";
import { TrackPills } from "../../../components/Pills";
import { useSteadyOrder } from "../../../components/useSteadyOrder";
import { canOpen } from "../../../config/routePermissions";
import { AddStaffFlow } from "../../../features/staff/AddStaffFlow";
import { StaffCards, StaffCardsSkeleton } from "../../../features/staff/StaffCards";
import { StaffHero } from "../../../features/staff/StaffHero";
import {
  byRoleThenName,
  hasRole,
  matches,
  whoIs,
  worksAt,
} from "../../../features/staff/staffModel";
import { TellThem } from "../../../features/staff/TellThem";
import { useStaff } from "../../../features/staff/useStaff";
import { useVenueChoices } from "../../../features/staff/useVenueChoices";
import m from "../../../i18n/en/staff";
import { PageLayout } from "../../../layout/PageLayout";
import { can } from "../../../lib/tenant/activeTenant";

/** `add=staff` opens the add form on arrival, as Today's Get set up does. */
type Search = { add?: "staff" };

export const Route = createFileRoute("/_signedIn/_tenant/staff")({
  validateSearch: (search: Record<string, unknown>): Search =>
    search.add === "staff" ? { add: "staff" } : {},
  beforeLoad: ({ context }) => {
    if (!canOpen(context.tenant, "/staff")) throw redirect({ to: "/" });
  },
  component: StaffPage,
});

const EVERY_VENUE = "all";
const NO_ONE: ReadonlySet<number> = new Set();

function StaffPage() {
  const { tenant, me } = Route.useRouteContext();
  const canAdd = can(tenant, "staff:create");
  const { data: staff, isPending } = useStaff();
  const { data: venues } = useVenueChoices();
  const [role, setRole] = useState<StaffRole>();
  const [venueId, setVenueId] = useState<number>();
  const [search, setSearch] = useState("");
  // The person stays after closing, so the window's words don't vanish while it fades out.
  const [told, setTold] = useState<Staff>();
  const [isTelling, setTelling] = useState(false);
  const tell = (person: Staff) => {
    setTold(person);
    setTelling(true);
  };
  const { add } = Route.useSearch();
  const navigate = Route.useNavigate();
  const [isAdding, setAdding] = useState(add === "staff");
  // Bumped on each opening, so the flow starts again from its first step.
  const [round, setRound] = useState(0);
  // People added in the window land on the page only once the window is out of the way.
  const [justAdded, setJustAdded] = useState<number[]>([]);
  const [landingIds, setLandingIds] = useState(NO_ONE);
  const [spot, setSpot] = useState<{ id: number; at: number }>();
  const showAdding = (isOpen: boolean) => {
    setAdding(isOpen);
    if (isOpen) setRound((count) => count + 1);
    if (!isOpen) {
      setLandingIds(new Set(justAdded));
      setJustAdded([]);
    }
    if (!isOpen && add) void navigate({ search: {}, replace: true });
  };
  const showEveryone = () => {
    setRole(undefined);
    setVenueId(undefined);
    setSearch("");
  };
  // A face in the header is in the venue picked, but its card may be hidden by the role or search.
  const showCard = (person: Staff) => {
    if (!hasRole(role)(person)) setRole(undefined);
    if (!matches(search)(person)) setSearch("");
    setSpot({ id: person.id, at: Date.now() });
  };

  const activeVenues = venues?.filter((venue) => venue.active);
  const picked = activeVenues?.find((venue) => venue.id === venueId);
  const all = useSteadyOrder(staff, byRoleThenName, (person) => person.id);
  const team = staff && all.filter(worksAt(picked?.id));
  const shown = (team ?? []).filter(hasRole(role)).filter(matches(search));
  const where = picked
    ? m.hero.atVenue(picked.name)
    : activeVenues?.length === 1
      ? m.hero.atVenue(activeVenues[0]!.name)
      : activeVenues && m.hero.atVenues(activeVenues.length);

  return (
    <PageLayout
      title={m.title}
      actions={
        canAdd && (
          <Button onPress={() => showAdding(true)}>
            <Plus aria-hidden size={16} />
            {m.addTitle}
          </Button>
        )
      }
    >
      <StaffHero
        team={team}
        where={where}
        role={role}
        onRole={setRole}
        onFace={showCard}
        pills={
          activeVenues &&
          activeVenues.length > 1 && (
            <TrackPills
              name="staffVenue"
              label={m.hero.venueLabel}
              value={picked ? String(picked.id) : EVERY_VENUE}
              onChange={(value) => setVenueId(value === EVERY_VENUE ? undefined : Number(value))}
              choices={[
                { value: EVERY_VENUE, label: m.hero.everyVenue, icon: Layers },
                ...activeVenues.map((venue) => ({
                  value: String(venue.id),
                  label: venue.name,
                  icon: MapPin,
                })),
              ]}
            />
          )
        }
      />
      <div className="-mb-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <SearchField value={search} onChange={setSearch} className="w-full sm:w-72">
          <Label className="sr-only">{m.search}</Label>
          <SearchField.Group>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder={m.search} />
            <SearchField.ClearButton />
          </SearchField.Group>
        </SearchField>
        <span aria-live="polite" className="text-sm text-muted tabular-nums">
          {staff && shown.length < all.length && (
            <span key={shown.length} className="inline-block animate-tt-fade">
              {m.count(shown.length, all.length)}
            </span>
          )}
        </span>
      </div>
      {isPending || !tenant ? (
        <StaffCardsSkeleton />
      ) : (
        <StaffCards
          all={all}
          shown={shown}
          landingIds={landingIds}
          spot={spot}
          myUserId={me.id}
          tenantName={tenant.name}
          venues={venues}
          canManage={can(tenant, "staff:update")}
          onTell={canAdd ? tell : undefined}
          onAdd={canAdd ? () => showAdding(true) : undefined}
          onShowEveryone={showEveryone}
        />
      )}
      {canAdd && tenant && (
        <>
          <FormModal
            isOpen={isAdding}
            onOpenChange={showAdding}
            hue="people"
            icon={UserPlus}
            title={m.addTitle}
            size="lg"
          >
            <AddStaffFlow
              key={round}
              tenantName={tenant.name}
              staff={all}
              venues={venues}
              onAdded={(person) => {
                showEveryone();
                setJustAdded((ids) => [...ids, person.id]);
              }}
              onDone={() => showAdding(false)}
            />
          </FormModal>
          <FormModal
            isOpen={isTelling}
            onOpenChange={setTelling}
            hue="people"
            icon={Send}
            title={told ? m.tellFor(whoIs(told)) : m.tellTitle}
          >
            {told && (
              <TellThem
                person={told}
                tenantName={tenant.name}
                isNew={false}
                onDone={() => setTelling(false)}
              />
            )}
          </FormModal>
        </>
      )}
    </PageLayout>
  );
}
