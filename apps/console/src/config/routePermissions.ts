import type { MyTenant, Permission } from "@turftap/contract";

import { can } from "../lib/tenant/activeTenant";

/** The permission each page needs; `null` is open to everyone. The sidebar and guards read it (SIG-05). */
const ROUTE_PERMISSIONS = {
  "/": null,
  "/calendar": "bookings:read",
  "/receipt-checks": "payments:read",
  "/check-ins": "check-ins:read",
  "/memberships": "memberships:read",
  "/membership-plans": "membership-plans:read",
  "/staff": "staff:read",
  "/history": "history:read",
  "/venues": "venues:read",
  "/venues/$venueId": "resources:read",
  "/resources/$resourceId": "resources:read",
} as const satisfies Record<string, Permission | null>;

export type GuardedRoute = keyof typeof ROUTE_PERMISSIONS;

export function canOpen(tenant: MyTenant | undefined, route: GuardedRoute): boolean {
  const permission = ROUTE_PERMISSIONS[route];
  return permission === null || can(tenant, permission);
}
