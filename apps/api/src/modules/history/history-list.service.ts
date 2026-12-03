import {
  type HistoryEntry,
  type HistoryFilters,
  type Permission,
  SUBJECTS_WITH_HISTORY,
} from "@turftap/contract";

import type { AuthContext } from "../../lib/auth/context";
import { hasPermission } from "../../lib/auth/permissions";
import { httpErrors } from "../../lib/errors";
import type { ListQuery } from "../../lib/resource";
import * as bookingsService from "../bookings/bookings.service";
import * as customersService from "../customers/customers.service";
import * as membershipsService from "../memberships/memberships.service";
import * as paymentsService from "../payments/payments.service";
import * as usersService from "../platform/users.service";
import * as staffService from "../staff/staff.service";
import * as historyRepository from "./history.repository";
import type { historyEntries } from "./history.tables";

// Apart from history.service.ts, which every module imports to record changes: reading a
// record's History asks that record's module, and one file would make them import each other.

type SubjectWithHistory = (typeof SUBJECTS_WITH_HISTORY)[number];
type Row = typeof historyEntries.$inferSelect;

/** HIS-02: who may open a record may read its History, as the record's own routes decide. */
const SUBJECT_ACCESS: Record<
  SubjectWithHistory,
  { permission: Permission; get: (auth: AuthContext, id: number) => Promise<unknown> }
> = {
  booking: { permission: "bookings:read", get: bookingsService.get },
  payment: { permission: "payments:read", get: paymentsService.get },
  membership: { permission: "memberships:read", get: membershipsService.get },
};

const hasOwnHistory = (type: string): type is SubjectWithHistory =>
  (SUBJECTS_WITH_HISTORY as readonly string[]).includes(type);

async function checkAccess(auth: AuthContext, { subjectType, subjectId }: HistoryFilters) {
  if (subjectId === undefined) {
    if (!hasPermission(auth, "history:read")) throw httpErrors.notAllowed();
    return;
  }
  if (!subjectType || !hasOwnHistory(subjectType)) {
    const message = `Must be one of ${SUBJECTS_WITH_HISTORY.join(", ")} when subjectId is sent`;
    throw httpErrors.invalidRequest([{ field: "subjectType", message }]);
  }
  const access = SUBJECT_ACCESS[subjectType];
  if (!hasPermission(auth, access.permission)) throw httpErrors.notAllowed();
  await access.get(auth, subjectId);
}

/**
 * Names are looked up when read, so a renamed person shows their name of today. Staff are named
 * as this tenant names them; one with no name here is shown by their phone.
 */
async function withActorNames(tenantId: number, rows: Row[]): Promise<HistoryEntry[]> {
  const idsOf = (actorType: Row["actorType"], id: (row: Row) => number | null) => [
    ...new Set(rows.filter((row) => row.actorType === actorType).flatMap((row) => id(row) ?? [])),
  ];
  const staffIds = idsOf("staff", (row) => row.userId);
  const [users, staffNames, customers] = await Promise.all([
    usersService.usersByIds(staffIds),
    staffService.namesByUser(tenantId, staffIds),
    customersService.contactsOf(
      tenantId,
      idsOf("customer", (row) => row.customerId),
    ),
  ]);
  const phones = new Map(users.map((user) => [user.id, user.phone]));
  const actorOf = ({ actorType, userId, customerId }: Row) => {
    if (actorType === "staff" && userId) {
      const name = staffNames.get(userId) ?? null;
      return { actorName: name, actorPhone: name ? null : (phones.get(userId) ?? null) };
    }
    const customerName = actorType === "customer" && customerId && customers.get(customerId)?.name;
    return { actorName: customerName || null, actorPhone: null };
  };
  return rows.map((row) => ({ ...row, ...actorOf(row) }));
}

/**
 * HIS-02, HIS-03: one record's History for whoever may open it, or the whole tenant's for Owners
 * and Managers. Staff limited to some venues see only those venues' entries.
 */
export async function list(
  auth: AuthContext,
  { filters, page }: ListQuery<HistoryFilters, "createdAt">,
) {
  await checkAccess(auth, filters);
  const result = await historyRepository.list(auth.tenantId, auth.venueIds, filters, page);
  return { ...result, content: await withActorNames(auth.tenantId, result.content) };
}
