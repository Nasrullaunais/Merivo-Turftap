import {
  type CreatePriceRule,
  minuteOfDay,
  priceRuleEndsAfterStart,
  type PriceRuleFilters,
  type Resource,
  type UpdatePriceRule,
} from "@turftap/contract";

import type { AuthContext } from "../../lib/auth/context";
import { transaction } from "../../lib/db";
import { httpErrors } from "../../lib/errors";
import type { ListQuery } from "../../lib/resource";
import * as historyService from "../history/history.service";
import * as priceRulesRepository from "./price-rules.repository";
import * as resourcesService from "./resources.service";
import { venueErrors } from "./venues.errors";

type PriceRuleSort = "startTime" | "createdAt";

/** VEN-05: a rule starts and ends on the resource's Start Interval. */
function checkFitsInterval(rule: { startTime: string; endTime: string }, intervalMinutes: number) {
  const message = `Must be on the resource's Start Interval, every ${intervalMinutes} minutes`;
  const misfits = (["startTime", "endTime"] as const).filter(
    (field) => minuteOfDay(rule[field]) % intervalMinutes !== 0,
  );
  if (misfits.length > 0)
    throw httpErrors.invalidRequest(misfits.map((field) => ({ field, message })));
}

export function list(
  auth: AuthContext,
  { filters, page }: ListQuery<PriceRuleFilters, PriceRuleSort>,
) {
  return priceRulesRepository.list(auth.tenantId, auth.venueIds, filters, page);
}

export async function get(auth: AuthContext, id: number) {
  const rule = await priceRulesRepository.findById(auth.tenantId, id, auth.venueIds);
  if (!rule) throw venueErrors.priceRuleNotFound(id);
  return rule;
}

/** The rules of resources the caller already loaded through the resources service. */
export function forResources(auth: AuthContext, loaded: Resource[]) {
  return priceRulesRepository.listForResources(
    auth.tenantId,
    loaded.map((resource) => resource.id),
  );
}

export function create(auth: AuthContext, input: CreatePriceRule) {
  return transaction(async () => {
    const resource = await resourcesService.get(auth, input.resourceId, "update");
    checkFitsInterval(input, resource.startIntervalMinutes);
    const clashing = await priceRulesRepository.findOverlap(auth.tenantId, input.resourceId, input);
    if (clashing) throw venueErrors.priceRuleClash(clashing);
    const rule = await priceRulesRepository.insert(auth.tenantId, input);
    await historyService.record(auth, {
      action: "price-rule.created",
      subject: rule,
      venueId: resource.venueId,
      changes: historyService.changesOf(null, rule),
    });
    return rule;
  });
}

export function update(auth: AuthContext, id: number, input: UpdatePriceRule) {
  return transaction(async () => {
    const rule = await priceRulesRepository.findById(auth.tenantId, id, auth.venueIds, "update");
    if (!rule) throw venueErrors.priceRuleNotFound(id);
    const changed = { ...rule, ...input };
    if (!priceRuleEndsAfterStart(changed))
      throw httpErrors.invalidRequest([
        { field: "endTime", message: "Must end after it starts, by 04:00 the next morning" },
      ]);
    const resource = await resourcesService.get(auth, rule.resourceId, "update");
    checkFitsInterval(changed, resource.startIntervalMinutes);
    const clashing = await priceRulesRepository.findOverlap(
      auth.tenantId,
      rule.resourceId,
      changed,
      id,
    );
    if (clashing) throw venueErrors.priceRuleClash(clashing);
    const updated = (await priceRulesRepository.update(auth.tenantId, id, auth.venueIds, changed))!;
    await historyService.record(auth, {
      action: "price-rule.updated",
      subject: updated,
      venueId: resource.venueId,
      changes: historyService.changesOf(rule, updated),
    });
    return updated;
  });
}

export function remove(auth: AuthContext, id: number) {
  return transaction(async () => {
    const rule = await priceRulesRepository.remove(auth.tenantId, id, auth.venueIds);
    if (!rule) throw venueErrors.priceRuleNotFound(id);
    const resource = await resourcesService.get(auth, rule.resourceId);
    await historyService.record(auth, {
      action: "price-rule.deleted",
      subject: rule,
      venueId: resource.venueId,
      changes: historyService.changesOf(rule, null),
    });
  });
}
