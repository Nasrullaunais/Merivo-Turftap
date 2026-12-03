import {
  type CreateResource,
  DEFAULT_LONGEST_ONLINE_MINUTES,
  fitsLongestOnline,
  INTERVAL_LONGER_THAN_SLOT,
  LONGEST_ONLINE_INVALID,
  type ResourceFilters,
  type UpdateResource,
} from "@turftap/contract";

import type { AuthContext } from "../../lib/auth/context";
import { transaction } from "../../lib/db";
import { httpErrors } from "../../lib/errors";
import type { ListQuery } from "../../lib/resource";
import * as historyService from "../history/history.service";
import * as priceRulesRepository from "./price-rules.repository";
import * as resourcesRepository from "./resources.repository";
import { venueErrors } from "./venues.errors";
import * as venuesService from "./venues.service";

type ResourceSort = "name" | "createdAt";

/** Staff and background jobs see resources that were turned off; everyone else only sees ones that can be booked. */
const seesInactive = (auth: AuthContext) =>
  auth.actor === "staff" || auth.actor === "platform_admin" || auth.actor === "system";

export function list(
  auth: AuthContext,
  { filters, page }: ListQuery<ResourceFilters, ResourceSort>,
) {
  const active = seesInactive(auth) ? filters.active : true;
  return resourcesRepository.list(auth.tenantId, auth.venueIds, { ...filters, active }, page);
}

/**
 * With `lock`, other saves on the resource wait until this transaction ends, so a clash check
 * sees every earlier save. Two clashing inserts at once can otherwise deadlock in Postgres.
 */
export async function get(auth: AuthContext, id: number, lock?: "update") {
  const resource = await resourcesRepository.findById(auth.tenantId, id, auth.venueIds, lock);
  if (!resource || (!resource.active && !seesInactive(auth)))
    throw venueErrors.resourceNotFound(id);
  return resource;
}

export function create(auth: AuthContext, input: CreateResource) {
  return transaction(async () => {
    await venuesService.get(auth, input.venueId);
    const resource = await resourcesRepository.insert(auth.tenantId, {
      ...input,
      longestOnlineMinutes:
        input.longestOnlineMinutes ?? DEFAULT_LONGEST_ONLINE_MINUTES[input.type],
    });
    await historyService.record(auth, {
      action: "resource.created",
      subject: resource,
      venueId: resource.venueId,
      changes: historyService.changesOf(null, resource),
    });
    return resource;
  });
}

export function update(auth: AuthContext, id: number, input: UpdateResource) {
  if (Object.keys(input).length === 0) return get(auth, id);
  return transaction(async () => {
    const saved = await resourcesRepository.findById(auth.tenantId, id, auth.venueIds, "update");
    if (!saved) throw venueErrors.resourceNotFound(id);
    const { slotMinutes, startIntervalMinutes, longestOnlineMinutes } = { ...saved, ...input };
    if (startIntervalMinutes > slotMinutes)
      throw httpErrors.invalidRequest([
        { field: "startIntervalMinutes", message: INTERVAL_LONGER_THAN_SLOT },
      ]);
    if (!fitsLongestOnline(longestOnlineMinutes, slotMinutes))
      throw httpErrors.invalidRequest([
        { field: "longestOnlineMinutes", message: LONGEST_ONLINE_INVALID },
      ]);
    if (startIntervalMinutes !== saved.startIntervalMinutes) {
      const misfit = await priceRulesRepository.findOffInterval(
        auth.tenantId,
        id,
        startIntervalMinutes,
      );
      if (misfit) throw venueErrors.intervalMisfitsPriceRule(misfit);
    }
    const resource = (await resourcesRepository.update(auth.tenantId, id, auth.venueIds, input))!;
    await historyService.record(auth, {
      action: "resource.updated",
      subject: resource,
      venueId: resource.venueId,
      changes: historyService.changesOf(saved, resource),
    });
    return resource;
  });
}

export function remove(auth: AuthContext, id: number) {
  return transaction(async () => {
    const before = await resourcesRepository.findById(auth.tenantId, id, auth.venueIds, "update");
    if (!before) throw venueErrors.resourceNotFound(id);
    const resource = (await resourcesRepository.deactivate(auth.tenantId, id, auth.venueIds))!;
    await historyService.record(auth, {
      action: "resource.deleted",
      subject: resource,
      venueId: resource.venueId,
      changes: historyService.changesOf(before, resource),
    });
  });
}
