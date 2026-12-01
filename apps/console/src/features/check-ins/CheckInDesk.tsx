import { Button, Label, SearchField } from "@heroui/react";
import { checkInRefusal, PhoneInput, phoneShown } from "@turftap/contract";
import type { CheckIn, Customer, Membership, Venue } from "@turftap/contract/client";
import {
  BadgeCheck,
  ChevronRight,
  DoorOpen,
  type LucideIcon,
  MapPin,
  SearchX,
  UserRoundSearch,
  UsersRound,
} from "lucide-react";
import { useEffect, useRef } from "react";

import { Avatar } from "../../components/Avatar";
import { Collapse } from "../../components/Collapse";
import { sweepIndex } from "../../components/look";
import { TrackPills } from "../../components/Pills";
import { SkeletonRows } from "../../components/SkeletonRows";
import { SmoothHeight } from "../../components/SmoothHeight";
import { TopicTile } from "../../components/TopicTile";
import m from "../../i18n/en/checkIns";
import { useCustomerSearch } from "../../lib/customers/useCustomerSearch";
import { MembershipCheckIn } from "./MembershipCheckIn";
import { type DeskCustomer, useCustomerMemberships, useFacesAtDesk } from "./useCheckIns";

export type Picked = Pick<Customer, "id" | "name" | "phone">;

type Props = {
  venues: Venue[];
  venue: Venue;
  onVenue: (venueId: number) => void;
  today: string;
  todaysCheckIns: CheckIn[] | undefined;
  typed: string;
  onType: (typed: string) => void;
  picked: Picked | undefined;
  onPick: (customer: Picked | undefined) => void;
  /** Picks a customer and shows their number in the search box. */
  onOpen: (customer: Picked) => void;
  /** Opens the sale, with the customer (and the plan, for a renewal) already answered. */
  onSell?: (customer?: Picked, planId?: number) => void;
  can: { checkIn: boolean; takeCash: boolean };
};

/** MEM-05: find the customer by a face, a phone number or a name, then check them in. */
export function CheckInDesk(props: Props) {
  const { venues, venue, onVenue, typed, onType, picked, onPick, onOpen } = props;
  const search = useRef<HTMLInputElement>(null);
  const recent = useFacesAtDesk(venue.id, props.today, props.todaysCheckIns);
  const isLooking = picked === undefined && typed.trim() !== "";

  const startOver = () => {
    onPick(undefined);
    onType("");
    search.current?.focus();
  };

  return (
    <div className="grid gap-4">
      <section
        aria-label={m.title}
        className="relative isolate grid animate-tt-card-in gap-4 overflow-hidden tt-surface tt-glow tt-hue-membership p-4 sm:p-6"
      >
        {venues.length > 1 && (
          <TrackPills
            name="deskVenue"
            label={m.venueLabel}
            value={String(venue.id)}
            onChange={(value) => onVenue(Number(value))}
            choices={venues.map((each) => ({
              value: String(each.id),
              label: each.name,
              icon: MapPin,
            }))}
          />
        )}
        <div className="flex items-end gap-4">
          <span
            aria-hidden
            className={`tt-tile-solid size-14 rounded-2xl transition-transform duration-(--tt-dur-3) ease-(--tt-ease-pop) max-sm:hidden ${picked ? "scale-105 -rotate-6" : ""}`}
          >
            <DoorOpen size={28} />
          </span>
          <SearchField value={typed} onChange={onType} autoFocus className="min-w-0 flex-1">
            <Label className="font-medium">{m.searchLabel}</Label>
            <SearchField.Group className="h-14 rounded-2xl bg-[var(--tt-panel)] shadow-[var(--tt-shadow-card)]">
              <SearchField.SearchIcon />
              <SearchField.Input
                ref={search}
                inputMode="tel"
                autoComplete="off"
                placeholder="077 123 4567"
                className="text-xl tabular-nums"
              />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>
        </div>
        <Collapse isOpen={!picked && !isLooking && (recent?.length ?? 0) > 0}>
          <RecentFaces customers={recent ?? []} onOpen={onOpen} />
        </Collapse>
      </section>
      <SmoothHeight>
        {picked ? (
          <CustomerAtDesk
            key={`${picked.id}-${venue.id}`}
            {...props}
            picked={picked}
            onClear={startOver}
            onCheckedIn={() => search.current?.select()}
          />
        ) : isLooking ? (
          <Matches
            typed={typed}
            onPick={onPick}
            onSell={props.onSell && (() => props.onSell?.())}
          />
        ) : null}
      </SmoothHeight>
    </div>
  );
}

const FACE =
  "group inline-flex h-11 max-w-56 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-[var(--tt-line)] bg-[var(--tt-panel)] ps-1.5 pe-3.5 text-sm font-medium outline-none select-none transition-[translate,box-shadow,border-color] duration-(--tt-dur-2) ease-(--tt-ease) hover:-translate-y-0.5 hover:border-[color-mix(in_oklab,var(--tt-hue-membership)_40%,transparent)] hover:shadow-[var(--tt-shadow-card)] focus-visible:ring-2 focus-visible:ring-focus active:translate-y-0 active:scale-[0.97]";

/** One press opens someone who can come in today; a regular never needs typing. */
function RecentFaces({
  customers,
  onOpen,
}: {
  customers: DeskCustomer[];
  onOpen: (customer: Picked) => void;
}) {
  return (
    <div className="grid gap-2">
      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-muted">
        <UsersRound aria-hidden size={13} />
        {m.notInYet}
      </p>
      <ul aria-label={m.notInYet} className="flex flex-wrap gap-2 tt-sweep">
        {customers.map((customer, index) => (
          <li key={customer.id} style={sweepIndex(index)} className="max-w-full">
            <button type="button" onClick={() => onOpen(customer)} className={FACE}>
              <span className="relative shrink-0">
                <Avatar
                  name={customer.name}
                  size={32}
                  className="transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:scale-110"
                />
                {customer.owes && (
                  <span
                    aria-hidden
                    className="absolute -end-0.5 -top-0.5 tt-dot tt-tone-watch shadow-[0_0_0_2px_var(--tt-panel)]"
                  />
                )}
              </span>
              <span className="truncate">{customer.name}</span>
              {customer.owes && <span className="sr-only">{m.refusals.BALANCE_OWED}</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const CHOICE =
  "group flex w-full cursor-pointer items-center gap-3 tt-card p-3 text-start outline-none focus-visible:ring-2 focus-visible:ring-focus active:scale-[0.99]";

function Matches({
  typed,
  onPick,
  onSell,
}: {
  typed: string;
  onPick: (customer: Picked) => void;
  onSell?: () => void;
}) {
  const { customers, isSearching } = useCustomerSearch(typed);
  const phone = PhoneInput.safeParse(typed);
  const exact = phone.success ? customers?.find((each) => each.phone === phone.data) : undefined;

  // A whole phone number that belongs to one customer opens them straight away.
  useEffect(() => {
    if (exact) onPick(exact);
  }, [exact, onPick]);

  if (!customers) return isSearching ? <SkeletonRows label={m.searching} rows={2} /> : null;
  if (customers.length === 0)
    return (
      <Nobody icon={SearchX} hue="people" onSell={onSell}>
        {m.noCustomer}
      </Nobody>
    );
  return (
    <ul aria-label={m.matches} className="grid gap-2 tt-sweep sm:grid-cols-2">
      {customers.map((customer, index) => (
        <li key={customer.id} style={sweepIndex(index)} className="flex">
          <button type="button" onClick={() => onPick(customer)} className={CHOICE}>
            <Avatar
              name={customer.name}
              size={40}
              className="transition-transform duration-(--tt-dur-2) ease-(--tt-ease-pop) group-hover:scale-110"
            />
            <span className="grid min-w-0 flex-1 gap-0.5">
              <span className="truncate font-medium">{customer.name}</span>
              <span className="text-sm text-muted tabular-nums">{phoneShown(customer.phone)}</span>
            </span>
            <ChevronRight
              aria-hidden
              size={18}
              className="shrink-0 text-muted transition-transform duration-(--tt-dur-2) group-hover:translate-x-0.5"
            />
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Nothing to check in: the reason, and the sale that fixes it when the person may sell. */
function Nobody({
  icon,
  hue,
  onSell,
  children,
}: {
  icon: LucideIcon;
  hue: "people" | "membership";
  onSell?: () => void;
  children: string;
}) {
  return (
    <div className="grid animate-tt-rise justify-items-center gap-3 tt-panel px-6 py-8 text-center">
      <TopicTile hue={hue} icon={icon} size={44} className="rounded-xl" />
      <p className="text-muted">{children}</p>
      {onSell && (
        <Button onPress={onSell}>
          <BadgeCheck aria-hidden size={16} />
          {m.sell}
        </Button>
      )}
    </div>
  );
}

type CustomerProps = Props & {
  picked: Picked;
  onClear: () => void;
  onCheckedIn: () => void;
};

/** Usable ones first, then ones with something to fix, then ones that can't be used. */
const ORDER = {
  usable: 0,
  BALANCE_OWED: 1,
  NOT_PAID: 2,
  NOT_STARTED: 3,
  ENDED: 4,
  CANCELLED: 5,
};

function CustomerAtDesk({
  picked,
  venue,
  today,
  todaysCheckIns,
  can,
  onSell,
  onClear,
  onCheckedIn,
}: CustomerProps) {
  const { data: memberships } = useCustomerMemberships(picked.id, venue.id);
  const rank = (membership: Membership) => ORDER[checkInRefusal(membership, today) ?? "usable"];
  const isOver = (membership: Membership) => rank(membership) >= ORDER.ENDED;
  const current = memberships?.filter((each) => each.status !== "EXPIRED" && !isOver(each)) ?? [];
  // With nothing current, the latest finished one says why they can't come in.
  const latestOver = memberships
    ?.filter((each) => each.status !== "EXPIRED" && isOver(each))
    .sort((a, b) => b.endsOn.localeCompare(a.endsOn))
    .at(0);
  const shown = (current.length > 0 || !latestOver ? current : [latestOver]).sort(
    (a, b) => rank(a) - rank(b) || a.endsOn.localeCompare(b.endsOn),
  );
  const lastInOf = (membershipId: number) =>
    todaysCheckIns?.find((checkIn) => checkIn.membershipId === membershipId);

  return (
    <div className="grid gap-3">
      <div className="flex animate-tt-rise items-center gap-3 px-1">
        <Avatar name={picked.name} size={48} className="animate-tt-pop" />
        <div className="grid min-w-0 flex-1">
          <h2 className="truncate text-xl font-semibold tracking-tight">{picked.name}</h2>
          <span className="text-sm text-muted tabular-nums">{phoneShown(picked.phone)}</span>
        </div>
        <Button variant="secondary" aria-label={m.clear} onPress={onClear} className="shrink-0">
          <UserRoundSearch aria-hidden size={16} />
          <span aria-hidden className="max-sm:hidden">
            {m.someoneElse}
          </span>
        </Button>
      </div>
      {!memberships ? (
        <SkeletonRows label={m.loadingMemberships} rows={1} />
      ) : shown.length === 0 ? (
        <Nobody icon={BadgeCheck} hue="membership" onSell={onSell && (() => onSell(picked))}>
          {m.noMembership}
        </Nobody>
      ) : (
        <ul aria-label={m.memberships(picked.name)} className="grid gap-3">
          {shown.map((membership, index) => (
            <li key={membership.id}>
              <MembershipCheckIn
                membership={membership}
                venue={venue}
                today={today}
                lastIn={lastInOf(membership.id)}
                canCheckIn={can.checkIn}
                canTakeCash={can.takeCash}
                index={index}
                onCheckedIn={onCheckedIn}
                onRenew={onSell && (() => onSell(picked, membership.planId))}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
