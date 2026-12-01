import type { Membership } from "@turftap/contract/client";
import { daysFrom } from "@turftap/ui";

/** A week's warning gives the desk time to offer a renewal before the customer's last visit. */
export const ENDING_SOON_DAYS = 7;

/** The Gym's quick filters, from the hero's counts and the chips over the list. */
export type Show = "all" | "active" | "endingSoon" | "owing" | "waiting" | "finished";

const STILL_GOING: Membership["status"][] = ["ACTIVE", "AWAITING_PAYMENT", "AWAITING_CHECK"];
const FINISHED: Membership["status"][] = ["ENDED", "EXPIRED", "CANCELLED"];

/** MEM-04: the customer already holds another membership at the venue that runs past this one. */
export const isRenewed = (membership: Membership, all: Membership[]) =>
  all.some(
    (other) =>
      other.id !== membership.id &&
      other.customerId === membership.customerId &&
      other.venueId === membership.venueId &&
      STILL_GOING.includes(other.status) &&
      other.endsOn > membership.endsOn,
  );

export type GymModel = ReturnType<typeof gymModel>;

/** Sorts and counts the memberships the way the Gym page shows them; `todayAt` is per venue. */
export function gymModel(all: Membership[], todayAt: (venueId: number) => string | undefined) {
  const daysLeft = (membership: Membership) => {
    const today = todayAt(membership.venueId);
    return today === undefined ? undefined : daysFrom(today, membership.endsOn);
  };
  const endingSoon = (membership: Membership) => {
    const left = daysLeft(membership);
    return (
      membership.status === "ACTIVE" &&
      left !== undefined &&
      left <= ENDING_SOON_DAYS &&
      !isRenewed(membership, all)
    );
  };
  const owing = (membership: Membership) =>
    membership.status === "ACTIVE" && membership.balance.amount > 0;
  const is: Record<Show, (membership: Membership) => boolean> = {
    all: () => true,
    active: (membership) => membership.status === "ACTIVE",
    endingSoon,
    owing,
    waiting: (membership) =>
      membership.status === "AWAITING_PAYMENT" || membership.status === "AWAITING_CHECK",
    finished: (membership) => FINISHED.includes(membership.status),
  };
  return {
    is,
    endingSoon,
    owing,
    countOf: (show: Show) => all.filter(is[show]).length,
    toCheck: all.filter((membership) => membership.status === "AWAITING_CHECK").length,
  };
}

// Receipts to check first, then money owed, then waiting, then active ones ending soonest.
const rank = (membership: Membership, model: GymModel) => {
  if (membership.status === "AWAITING_CHECK") return 0;
  if (model.owing(membership)) return 1;
  if (membership.status === "AWAITING_PAYMENT") return 2;
  if (model.endingSoon(membership)) return 3;
  if (membership.status === "ACTIVE") return 4;
  return 5;
};

/** What needs a hand comes first; finished ones last, the most recent first. */
export const byWhatNeedsAHand = (model: GymModel) => (a: Membership, b: Membership) =>
  rank(a, model) - rank(b, model) ||
  (rank(a, model) < 5 ? a.endsOn.localeCompare(b.endsOn) : b.endsOn.localeCompare(a.endsOn));

/** A name, a plan or part of a phone number ("077 000" finds +94770001111). */
export const matches = (search: string) => (membership: Membership) => {
  const words = search.trim().toLowerCase();
  if (!words) return true;
  const digits = words.replace(/\D/g, "");
  return (
    membership.customerName.toLowerCase().includes(words) ||
    membership.planName.toLowerCase().includes(words) ||
    (digits.length > 0 &&
      membership.customerPhone.replace(/\D/g, "").includes(digits.replace(/^0/, "")))
  );
};
