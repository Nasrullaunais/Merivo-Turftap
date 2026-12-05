import { beforeAll, describe, expect, it } from "bun:test";

import { addDays, instantAt, todayIn } from "../../lib/time";
import {
  asCustomer,
  asStaff,
  call,
  createTenant,
  historyOf,
  imageBytes,
  resourceInput,
  rolledBack,
  type TestTenant,
  uniquePhone,
  uploadForm,
  venueInput,
} from "../../test/fixtures";
import * as bookingsService from "../bookings/bookings.service";
import * as paymentsService from "./payments.service";
import * as receiptReadingService from "./receipt-reading.service";

const TIME_ZONE = "Asia/Colombo";
const MINUTES_PER_HOUR = 60;
const FIRST_HOUR = 6;
const PRICE = { amount: 300_000, currency: "LKR" as const };
const openAllWeek = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  opens: "06:00",
  closes: "23:00",
}));

describe("HIS-01 payment changes are recorded", () => {
  let tenant: TestTenant;
  let venueId: number;
  let resourceId: number;
  let nextHour = FIRST_HOUR;

  beforeAll(async () => {
    tenant = await createTenant();
    const as = asStaff(tenant);
    venueId = (await call("POST", "/v1/venues", as, venueInput({ openingHours: openAllWeek }))).body
      .data.id;
    resourceId = (await call("POST", "/v1/resources", as, resourceInput(venueId, { price: PRICE })))
      .body.data.id;
  });

  const nextSlot = () =>
    instantAt(addDays(todayIn(TIME_ZONE), 2), nextHour++ * MINUTES_PER_HOUR, TIME_ZONE);

  /** A customer's online booking with a Transfer Receipt waiting for a Receipt Check. */
  async function waitingForCheck() {
    const phone = uniquePhone();
    const as = asCustomer(tenant, phone);
    const customerId = (await call("POST", "/v1/customers", as, { name: "Nimal", phone })).body.data
      .id as number;
    const bookingId = (
      await call("POST", "/v1/bookings", as, { resourceId, startsAt: nextSlot().toISOString() })
    ).body.data.id as number;
    const file = await call("POST", "/v1/files", as, uploadForm(imageBytes(), "RECEIPT"));
    const paymentId = (
      await call("POST", "/v1/payments", as, {
        kind: "TRANSFER",
        bookingId,
        fileId: file.body.data.id,
      })
    ).body.data.id as number;
    return { customerId, bookingId, paymentId };
  }

  it("transferReceipt_recordsThePaymentAndTheBookingAsSentByTheCustomer", async () => {
    const { customerId, bookingId, paymentId } = await waitingForCheck();

    expect(await historyOf("payment", paymentId)).toMatchObject([
      {
        action: "payment.receipt-sent",
        venueId,
        actorType: "customer",
        customerId,
        changes: {
          kind: [null, "TRANSFER"],
          status: [null, "PENDING_CHECK"],
          bookingId: [null, bookingId],
        },
      },
    ]);
    const [, sent] = await historyOf("booking", bookingId);
    expect(sent).toMatchObject({ action: "booking.receipt-sent", actorType: "customer" });
    expect(sent!.changes).toEqual({ status: ["AWAITING_PAYMENT", "AWAITING_CHECK"] });
  });

  it("receiptReading_isRecordedAsDoneByTurfTap", async () => {
    const { paymentId } = await waitingForCheck();
    await receiptReadingService.read(tenant.id, paymentId);
    await receiptReadingService.read(tenant.id, paymentId);

    const entries = await historyOf("payment", paymentId);
    expect(entries.map((entry) => entry.action)).toEqual([
      "payment.receipt-sent",
      "payment.receipt-read",
    ]);
    expect(entries[1]).toMatchObject({
      actorType: "system",
      changes: { receiptReading: [null, { unreadable: false }] },
    });
  });

  it("accept_recordsWhoCheckedTheReceiptAndTheBookingConfirmed", async () => {
    const { bookingId, paymentId } = await waitingForCheck();
    await call("PATCH", `/v1/payments/${paymentId}`, asStaff(tenant, tenant.frontDesk), {
      status: "ACCEPTED",
    });

    const [, accepted] = await historyOf("payment", paymentId);
    expect(accepted).toMatchObject({
      action: "payment.accepted",
      userId: tenant.frontDesk.userId,
      changes: { status: ["PENDING_CHECK", "ACCEPTED"] },
    });
    const confirmed = (await historyOf("booking", bookingId)).at(-1);
    expect(confirmed).toMatchObject({
      action: "booking.confirmed",
      userId: tenant.frontDesk.userId,
      changes: { status: ["AWAITING_CHECK", "CONFIRMED"] },
    });
  });

  it("acceptLess_recordsTheAmountAccepted", async () => {
    const { paymentId } = await waitingForCheck();
    const received = { ...PRICE, amount: PRICE.amount - 100_000 };
    await call("PATCH", `/v1/payments/${paymentId}`, asStaff(tenant, tenant.frontDesk), {
      status: "ACCEPTED",
      amount: received,
    });

    const [, accepted] = await historyOf("payment", paymentId);
    expect(accepted).toMatchObject({
      action: "payment.accepted",
      changes: { status: ["PENDING_CHECK", "ACCEPTED"], amount: [PRICE, received] },
    });
  });

  it("reject_recordsTheReasonOnThePaymentAndTheReopenedBooking", async () => {
    const { bookingId, paymentId } = await waitingForCheck();
    await call("PATCH", `/v1/payments/${paymentId}`, asStaff(tenant, tenant.manager), {
      status: "REJECTED",
      rejectReason: "The amount is wrong",
    });

    const [, rejected] = await historyOf("payment", paymentId);
    expect(rejected).toMatchObject({
      action: "payment.rejected",
      reason: "The amount is wrong",
      changes: {
        status: ["PENDING_CHECK", "REJECTED"],
        rejectReason: [null, "The amount is wrong"],
      },
    });
    const reopened = (await historyOf("booking", bookingId)).at(-1);
    expect(reopened).toMatchObject({
      action: "booking.reopened",
      reason: "The amount is wrong",
      changes: { status: ["AWAITING_CHECK", "AWAITING_PAYMENT"] },
    });
    expect(Object.keys(reopened!.changes).sort()).toEqual(["expiresAt", "status"]);
  });

  it("cashAndRefund_areRecordedWithWhoTookThem", async () => {
    const booking = await bookingsService.create(tenant.frontDesk.auth, {
      resourceId,
      startsAt: nextSlot(),
      slots: 1,
      walkIn: { customerName: "Kamal", customerPhone: uniquePhone(), payment: "PAY_LATER" },
    });
    const cash = await paymentsService.create(tenant.frontDesk.auth, {
      kind: "CASH",
      bookingId: booking.id,
      amount: PRICE,
      note: null,
    });
    await bookingsService.update(tenant.frontDesk.auth, booking.id, {
      status: "CANCELLED",
      cancelReason: "Customer asked",
    });
    const refund = await paymentsService.create(tenant.manager.auth, {
      kind: "REFUND",
      bookingId: booking.id,
      amount: PRICE,
      note: "Back in cash",
    });

    expect(await historyOf("payment", cash.id)).toMatchObject([
      {
        action: "payment.cash-recorded",
        userId: tenant.frontDesk.userId,
        changes: { amount: [null, PRICE] },
      },
    ]);
    expect(await historyOf("payment", refund.id)).toMatchObject([
      {
        action: "payment.refund-recorded",
        userId: tenant.manager.userId,
        changes: { amount: [null, { ...PRICE, amount: -PRICE.amount }] },
      },
    ]);
  });

  it("check_thatRollsBack_recordsNothing", async () => {
    const { paymentId } = await waitingForCheck();
    await rolledBack(() =>
      paymentsService.update(tenant.owner.auth, paymentId, { status: "ACCEPTED" }),
    );
    expect((await historyOf("payment", paymentId)).map((entry) => entry.action)).toEqual([
      "payment.receipt-sent",
    ]);
  });
});
