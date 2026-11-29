import type { AuthContext } from "../../lib/auth/context";
import { transaction } from "../../lib/db";
import { describeDate } from "../../lib/time";
import { WHATSAPP_TEMPLATES } from "../../ports/messaging-channel";
import * as historyService from "../history/history.service";
import * as notificationsService from "../notifications/notifications.service";
import * as venuesService from "../venues/venues.service";
import * as membershipsRepository from "./memberships.repository";

/**
 * MEM-02: a membership not paid within its time limit expires, and the customer is told.
 * Kept apart from memberships.service, which queues it.
 */
export function expire(tenantId: number, membershipId: number) {
  const auth: AuthContext = { actor: "system", tenantId };
  return transaction(async () => {
    const before = await membershipsRepository.findById(
      tenantId,
      membershipId,
      { venueIds: undefined },
      "update",
    );
    const membership = await membershipsRepository.expireIfDue(tenantId, membershipId);
    if (!membership) return;
    await historyService.record(auth, {
      action: "membership.expired",
      subject: membership,
      venueId: membership.venueId,
      changes: historyService.changesOf(before!, membership),
    });
    const venue = await venuesService.get(auth, membership.venueId);
    await notificationsService.notifyCustomer(auth, {
      customerId: membership.customerId,
      template: WHATSAPP_TEMPLATES.membershipExpired,
      values: [venue.name, membership.planName, describeDate(membership.startsOn)],
    });
  });
}
