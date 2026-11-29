import {
  type CreateMembershipPlan,
  MEMBERSHIP_HOLDING_STATUSES,
  type UpdateMembershipPlan,
} from "@turftap/contract";
import { and, eq, gte, inArray, type SQL, sql } from "drizzle-orm";

import { db, pageOf, type PageRequest, sortBy } from "../../lib/db";
import { priceFields, priceOf } from "../../lib/db/columns";
import { type MembershipPlanRow, membershipPlans, memberships } from "./memberships.tables";

const SORTABLE = {
  name: sql`lower(${membershipPlans.name})`,
  createdAt: membershipPlans.createdAt,
};

const toPlan = (row: MembershipPlanRow) => ({ ...row, price: priceOf(row) });

/** No list means the caller may use every venue in the tenant. */
const inVenues = (venueIds: number[] | undefined) =>
  venueIds && inArray(membershipPlans.venueId, venueIds);

const ownedBy = (tenantId: number, id: number, venueIds: number[] | undefined) =>
  and(eq(membershipPlans.tenantId, tenantId), eq(membershipPlans.id, id), inVenues(venueIds));

/** With `lock`, no other transaction can change the row until this one ends. */
export async function findById(
  tenantId: number,
  id: number,
  venueIds: number[] | undefined,
  lock?: "update",
) {
  const query = db()
    .select()
    .from(membershipPlans)
    .where(ownedBy(tenantId, id, venueIds));
  const [plan] = await (lock ? query.for(lock) : query);
  return plan && toPlan(plan);
}

export function list(
  tenantId: number,
  venueIds: number[] | undefined,
  filters: { venueId?: number; active?: boolean },
  page: PageRequest<keyof typeof SORTABLE>,
) {
  const conditions: (SQL | undefined)[] = [
    eq(membershipPlans.tenantId, tenantId),
    inVenues(venueIds),
  ];
  if (filters.venueId !== undefined) conditions.push(eq(membershipPlans.venueId, filters.venueId));
  if (filters.active !== undefined) conditions.push(eq(membershipPlans.active, filters.active));
  const where = and(...conditions);
  return pageOf(
    page,
    db()
      .select()
      .from(membershipPlans)
      .where(where)
      .orderBy(...sortBy(page, SORTABLE, membershipPlans.id))
      .limit(page.size)
      .offset(page.page * page.size)
      .then((rows) => rows.map(toPlan)),
    db().$count(membershipPlans, where),
  );
}

export async function insert(tenantId: number, { price, ...values }: CreateMembershipPlan) {
  const [plan] = await db()
    .insert(membershipPlans)
    .values({ ...values, ...priceFields(price), tenantId })
    .returning();
  return toPlan(plan!);
}

export async function update(
  tenantId: number,
  id: number,
  venueIds: number[] | undefined,
  { price, ...values }: UpdateMembershipPlan,
) {
  const [plan] = await db()
    .update(membershipPlans)
    .set({ ...values, ...(price && priceFields(price)) })
    .where(ownedBy(tenantId, id, venueIds))
    .returning();
  return plan && toPlan(plan);
}

/** Turns the plan off instead of deleting it, so memberships sold on it keep working. */
export async function deactivate(tenantId: number, id: number, venueIds: number[] | undefined) {
  const [plan] = await db()
    .update(membershipPlans)
    .set({ active: false })
    .where(ownedBy(tenantId, id, venueIds))
    .returning();
  return plan && toPlan(plan);
}

/** VEN-08: a plan on sale, or a membership that still holds today or a later day, at the venue. */
export async function gymInUse(tenantId: number, venueId: number, today: string) {
  const planOnSale = db()
    .select({ id: membershipPlans.id })
    .from(membershipPlans)
    .where(
      and(
        eq(membershipPlans.tenantId, tenantId),
        eq(membershipPlans.venueId, venueId),
        eq(membershipPlans.active, true),
      ),
    );
  const membershipNotOver = db()
    .select({ id: memberships.id })
    .from(memberships)
    .where(
      and(
        eq(memberships.tenantId, tenantId),
        eq(memberships.venueId, venueId),
        inArray(memberships.status, MEMBERSHIP_HOLDING_STATUSES),
        gte(memberships.endsOn, today),
      ),
    );
  const [plan] = await planOnSale.limit(1);
  if (plan) return true;
  const [membership] = await membershipNotOver.limit(1);
  return membership !== undefined;
}
