import { defineJob } from "../../lib/jobs";
import * as bookingExpiryService from "./booking-expiry.service";
import * as bookingReminderService from "./booking-reminder.service";

type BookingJobData = { tenantId: number; bookingId: number };
/** `startsAt` is the start the reminder was queued for; jobs queued before T71 have none. */
type ReminderJobData = BookingJobData & { startsAt?: string };

export const expireBookingJob = defineJob<BookingJobData>(
  "expire-booking",
  ({ tenantId, bookingId }) => bookingExpiryService.expire(tenantId, bookingId),
);

export const bookingReminderJob = defineJob<ReminderJobData>(
  "booking-reminder",
  ({ tenantId, bookingId, startsAt }) =>
    bookingReminderService.remind(tenantId, bookingId, startsAt),
);
