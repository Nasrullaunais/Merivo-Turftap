import { PhoneInput, phoneShown, type StaffRole } from "@turftap/contract";
import type { Staff } from "@turftap/contract/client";

import { roleRank } from "./roleLook";

export const whoIs = (person: Pick<Staff, "name" | "phone">) =>
  person.name ?? phoneShown(person.phone);

/** Most rights first; within a role, people with a name by name, then the numbers. */
export const byRoleThenName = (a: Staff, b: Staff) =>
  roleRank(a.role) - roleRank(b.role) ||
  Number(a.name === null) - Number(b.name === null) ||
  whoIs(a).localeCompare(whoIs(b));

export const hasRole = (role: StaffRole | undefined) => (person: Staff) =>
  !role || person.role === role;

export const worksAt = (venueId: number | undefined) => (person: Staff) =>
  venueId === undefined || person.allVenues || person.venueIds.includes(venueId);

/** By name, or by any run of the phone number's digits, typed with or without the leading 0. */
export const matches = (search: string) => (person: Staff) => {
  const words = search.trim().toLowerCase();
  if (!words) return true;
  const digits = words.replace(/\D/g, "");
  return (
    (person.name?.toLowerCase().includes(words) ?? false) ||
    (digits.length > 0 && person.phone.replace(/\D/g, "").includes(digits.replace(/^0/, "")))
  );
};

/** The staff member a typed number already belongs to, once it is a whole number. */
export const staffWithPhone = (staff: Staff[], typed: string) => {
  const parsed = PhoneInput.safeParse(typed);
  return parsed.success ? staff.find((person) => person.phone === parsed.data) : undefined;
};

/** Only one Owner left: they can't be removed or made something else (SIG-04). */
export const isOnlyOwner = (person: Staff, staff: Staff[]) =>
  person.role === "OWNER" && staff.filter((each) => each.role === "OWNER").length === 1;
