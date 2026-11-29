import type { HistoryFilters } from "@turftap/contract";
import { and, eq, gte, inArray, lt, type SQL } from "drizzle-orm";

import { db, type PageRequest, pageOf, sortBy } from "../../lib/db";
import { historyEntries, type NewHistoryEntry } from "./history.tables";

const SORTABLE = { createdAt: historyEntries.createdAt };

export async function insert(tenantId: number, entry: Omit<NewHistoryEntry, "tenantId">) {
  await db()
    .insert(historyEntries)
    .values({ ...entry, tenantId });
}

/** A venue list leaves out tenant-wide entries too, as their venue is null (HIS-03). */
export function list(
  tenantId: number,
  venueIds: number[] | undefined,
  filters: HistoryFilters,
  page: PageRequest<keyof typeof SORTABLE>,
) {
  const conditions: (SQL | undefined)[] = [
    eq(historyEntries.tenantId, tenantId),
    venueIds && inArray(historyEntries.venueId, venueIds),
  ];
  const { subjectType, subjectId, venueId, userId, action, from, to } = filters;
  if (subjectType) conditions.push(eq(historyEntries.subjectType, subjectType));
  if (subjectId !== undefined) conditions.push(eq(historyEntries.subjectId, subjectId));
  if (venueId !== undefined) conditions.push(eq(historyEntries.venueId, venueId));
  if (userId !== undefined) conditions.push(eq(historyEntries.userId, userId));
  if (action) conditions.push(eq(historyEntries.action, action));
  if (from) conditions.push(gte(historyEntries.createdAt, from));
  if (to) conditions.push(lt(historyEntries.createdAt, to));
  const where = and(...conditions);
  return pageOf(
    page,
    db()
      .select()
      .from(historyEntries)
      .where(where)
      .orderBy(...sortBy(page, SORTABLE, historyEntries.id))
      .limit(page.size)
      .offset(page.page * page.size),
    db().$count(historyEntries, where),
  );
}
