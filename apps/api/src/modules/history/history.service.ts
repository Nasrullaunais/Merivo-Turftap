import {
  type HistoryAction,
  type HistoryChanges,
  LIVE_EVENT_TYPES,
  type LiveEventType,
  PERSONAL_CHANGE,
  subjectTypeOf,
} from "@turftap/contract";

import type { AuthContext } from "../../lib/auth/context";
import { inTransaction } from "../../lib/db";
import { currentRequestId } from "../../lib/request-context";
import * as eventsService from "../notifications/events.service";
import * as historyRepository from "./history.repository";

type Entry = {
  action: HistoryAction;
  subject: { id: number };
  /** Null for records that belong to the whole tenant, such as staff. */
  venueId: number | null;
  changes: HistoryChanges;
  reason?: string | null;
};

/**
 * Ids and timestamps History keeps itself (a payment's decision is the entry's own who and when),
 * and the columns `price` is stored in.
 */
const NOT_RECORDED = new Set([
  "id",
  "tenantId",
  "createdAt",
  "updatedAt",
  "decidedAt",
  "decidedBy",
  "priceAmount",
  "priceCurrency",
]);

const isLiveEventType = (type: string): type is LiveEventType =>
  (LIVE_EVENT_TYPES as readonly string[]).includes(type);

function actorOf(auth: AuthContext) {
  if (auth.actor === "public") throw new Error("A caller who isn't signed in changed data");
  return {
    actorType: auth.actor,
    userId: auth.userId ?? null,
    customerId: auth.customerId ?? null,
  };
}

/**
 * HIS-01: saves who changed what in the change's own transaction, then tells open consoles once it
 * commits. A save that changed nothing records nothing.
 */
export async function record(
  auth: AuthContext,
  { action, subject, venueId, changes, reason }: Entry,
) {
  if (!inTransaction()) throw new Error(`${action} must be recorded inside its transaction`);
  if (Object.keys(changes).length === 0) return;
  const subjectType = subjectTypeOf(action);
  await historyRepository.insert(auth.tenantId, {
    venueId,
    subjectType,
    subjectId: subject.id,
    action,
    changes,
    reason: reason ?? null,
    ...actorOf(auth),
    requestId: currentRequestId() ?? null,
  });
  const liveEvent = `${subjectType}.changed`;
  if (venueId !== null && isLiveEventType(liveEvent))
    eventsService.publish(auth, liveEvent, { id: subject.id, venueId });
}

const jsonOf = (value: unknown) => (value instanceof Date ? value.toISOString() : (value ?? null));

/**
 * The fields that differ between two versions of a record, as `{ field: [before, after] }`.
 * `before` is null for a create and `after` for a delete. Personal fields keep no values (D-64).
 */
export function changesOf<Row extends object>(
  before: Row | null,
  after: Row | null,
  personal: readonly (keyof Row & string)[] = [],
): HistoryChanges {
  const old: Record<string, unknown> = before ?? {};
  const now: Record<string, unknown> = after ?? {};
  const changes: HistoryChanges = {};
  for (const field of new Set([...Object.keys(old), ...Object.keys(now)])) {
    if (NOT_RECORDED.has(field)) continue;
    const pair: [unknown, unknown] = [jsonOf(old[field]), jsonOf(now[field])];
    if (JSON.stringify(pair[0]) === JSON.stringify(pair[1])) continue;
    changes[field] = (personal as readonly string[]).includes(field) ? PERSONAL_CHANGE : pair;
  }
  return changes;
}
