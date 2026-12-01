import { STAFF_ROLES, type StaffRole } from "@turftap/contract";
import {
  BadgeCheck,
  BriefcaseBusiness,
  CalendarDays,
  ConciergeBell,
  Crown,
  LayoutGrid,
  type LucideIcon,
  MapPin,
  ReceiptText,
  Users,
} from "lucide-react";

import type { Hue } from "../../components/look";
import m from "../../i18n/en/staff";

/** Each role's icon, on the people hue. */
export const ROLE_ICONS: Record<StaffRole, LucideIcon> = {
  OWNER: Crown,
  MANAGER: BriefcaseBusiness,
  FRONT_DESK: ConciergeBell,
};

/** Most rights first: the order of the role cards and of the staff list. */
export const roleRank = (role: StaffRole) => STAFF_ROLES.indexOf(role);

export type AreaKey = keyof typeof m.areas;
export type Reach = keyof typeof m.reach;

/** The parts of the console a role opens, with the hue and icon they have everywhere else. */
export const AREAS: { key: AreaKey; hue: Hue; icon: LucideIcon }[] = [
  { key: "bookings", hue: "booking", icon: CalendarDays },
  { key: "receipts", hue: "money", icon: ReceiptText },
  { key: "memberships", hue: "membership", icon: BadgeCheck },
  { key: "resources", hue: "place", icon: LayoutGrid },
  { key: "venues", hue: "place", icon: MapPin },
  { key: "staff", hue: "people", icon: Users },
];

// The permissions table in docs/architecture/api.md, in words people know; keep the two in step.
export const ROLE_REACH: Record<StaffRole, Record<AreaKey, Reach>> = {
  OWNER: {
    bookings: "change",
    receipts: "change",
    memberships: "change",
    resources: "change",
    venues: "change",
    staff: "change",
  },
  MANAGER: {
    bookings: "change",
    receipts: "change",
    memberships: "change",
    resources: "change",
    venues: "look",
    staff: "look",
  },
  FRONT_DESK: {
    bookings: "change",
    receipts: "change",
    memberships: "change",
    resources: "look",
    venues: "look",
    staff: "none",
  },
};

/** The cards' icon buttons grow to a finger's size on touch screens (console-design.md §8). */
export const TOUCH_SIZE = "pointer-coarse:size-11";
