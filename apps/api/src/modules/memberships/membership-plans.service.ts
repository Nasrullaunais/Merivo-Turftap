import type {
  CreateMembershipPlan,
  MembershipPlanFilters,
  UpdateMembershipPlan,
} from "@turftap/contract";

import type { AuthContext } from "../../lib/auth/context";
import { transaction } from "../../lib/db";
import type { ListQuery } from "../../lib/resource";
import * as historyService from "../history/history.service";
import * as venuesService from "../venues/venues.service";
import * as membershipPlansRepository from "./membership-plans.repository";
import { membershipErrors } from "./memberships.errors";

type PlanSort = "name" | "createdAt";
type Plan = NonNullable<Awaited<ReturnType<typeof membershipPlansRepository.findById>>>;

/** Staff and background jobs see plans that were turned off; everyone else only sees ones on sale. */
const seesInactive = (auth: AuthContext) =>
  auth.actor === "staff" || auth.actor === "platform_admin" || auth.actor === "system";

const recordChange = (
  auth: AuthContext,
  action: "membership-plan.created" | "membership-plan.updated" | "membership-plan.deleted",
  before: Plan | null,
  after: Plan,
) =>
  historyService.record(auth, {
    action,
    subject: after,
    venueId: after.venueId,
    changes: historyService.changesOf(before, after),
  });

async function lockForChange(auth: AuthContext, id: number) {
  const plan = await membershipPlansRepository.findById(auth.tenantId, id, auth.venueIds, "update");
  if (!plan) throw membershipErrors.planNotFound(id);
  return plan;
}

export function list(
  auth: AuthContext,
  { filters, page }: ListQuery<MembershipPlanFilters, PlanSort>,
) {
  const active = seesInactive(auth) ? filters.active : true;
  return membershipPlansRepository.list(auth.tenantId, auth.venueIds, { ...filters, active }, page);
}

export async function get(auth: AuthContext, id: number) {
  const plan = await membershipPlansRepository.findById(auth.tenantId, id, auth.venueIds);
  if (!plan || (!plan.active && !seesInactive(auth))) throw membershipErrors.planNotFound(id);
  return plan;
}

export function create(auth: AuthContext, input: CreateMembershipPlan) {
  return transaction(async () => {
    const venue = await venuesService.get(auth, input.venueId);
    if (!venue.hasGym) throw membershipErrors.noGym(venue.name);
    const plan = await membershipPlansRepository.insert(auth.tenantId, input);
    await recordChange(auth, "membership-plan.created", null, plan);
    return plan;
  });
}

export function update(auth: AuthContext, id: number, input: UpdateMembershipPlan) {
  if (Object.keys(input).length === 0) return get(auth, id);
  return transaction(async () => {
    const before = await lockForChange(auth, id);
    const plan = (await membershipPlansRepository.update(auth.tenantId, id, auth.venueIds, input))!;
    await recordChange(auth, "membership-plan.updated", before, plan);
    return plan;
  });
}

export function remove(auth: AuthContext, id: number) {
  return transaction(async () => {
    const before = await lockForChange(auth, id);
    const plan = (await membershipPlansRepository.deactivate(auth.tenantId, id, auth.venueIds))!;
    await recordChange(auth, "membership-plan.deleted", before, plan);
  });
}
