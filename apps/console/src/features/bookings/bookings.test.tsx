import type { RecordPayment, StaffRole, UpdateRepeatSeries } from "@turftap/contract";
import type { Booking, Payment, ReceiptReading, RepeatSeries } from "@turftap/contract/client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { apiError, mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";

const PHONE = "+94771234567";
// 08:30 on Friday 25 Dec 2026 in Colombo; the tests run in a New York browser.
const NOW = "2026-12-25T03:00:00.000Z";

const ok = (data: unknown, status = 200) =>
  Response.json({ status, message: "success", data }, { status });
const page = (content: object[]) => ({
  content,
  page: 0,
  size: 100,
  totalElements: content.length,
  totalPages: 1,
});
const times = { createdAt: "2026-11-22T04:00:00.000Z", updatedAt: "2026-11-22T04:00:00.000Z" };
const lkr = (rupees: number) => ({ amount: rupees * 100, currency: "LKR" as const });
const arena = {
  id: 3,
  name: "City Arena",
  description: null,
  address: "12 Galle Road, Colombo",
  phone: "+94112345678",
  timeZone: "Asia/Colombo",
  bankAccount: null,
  advancePercent: 50,
  paymentTimeLimitMinutes: 30,
  cancellationCutOffHours: 6,
  payAtVenue: false,
  seriesPaymentDaysBefore: 2,
  hasGym: false,
  openingHours: [5].map((weekday) => ({ weekday, opens: "06:00", closes: "23:00" })),
  active: true,
  ...times,
};
const court = {
  id: 12,
  venueId: 3,
  name: "Court 2",
  type: "FUTSAL_COURT",
  slotMinutes: 60,
  startIntervalMinutes: 30,
  longestOnlineMinutes: 180,
  price: lkr(4_500),
  active: true,
  ...times,
};

/** Nimal booked 19:00–20:00 online and paid the 2,250 Advance by transfer; 2,250 is still to pay. */
// The receipt was sent at 23:55 on 24 Dec and accepted at 00:10 on 25 Dec, on Colombo's clock.
const nimalsHistory = [
  {
    id: 2,
    subjectType: "booking",
    subjectId: 21,
    venueId: 3,
    action: "booking.confirmed",
    changes: { status: ["AWAITING_CHECK", "CONFIRMED"] },
    reason: null,
    actorType: "staff",
    actorName: "Dilani",
    actorPhone: null,
    createdAt: "2026-12-24T18:40:00.000Z",
  },
  {
    id: 1,
    subjectType: "booking",
    subjectId: 21,
    venueId: 3,
    action: "booking.receipt-sent",
    changes: { status: ["AWAITING_PAYMENT", "AWAITING_CHECK"] },
    reason: null,
    actorType: "customer",
    actorName: "Nimal Perera",
    actorPhone: null,
    createdAt: "2026-12-24T18:25:00.000Z",
  },
];

const nimalsBooking: Booking = {
  id: 21,
  venueId: 3,
  resourceId: 12,
  customerId: 7,
  customerName: "Nimal Perera",
  customerPhone: "+94770001111",
  repeatSeriesId: null,
  startsAt: "2026-12-25T13:30:00.000Z",
  endsAt: "2026-12-25T14:30:00.000Z",
  status: "CONFIRMED",
  channel: "PORTAL",
  price: lkr(4_500),
  amountDue: lkr(2_250),
  paid: lkr(2_250),
  balance: lkr(2_250),
  expiresAt: null,
  cancellationCutOffHours: 6,
  cancelReason: null,
  bankAccount: null,
  ...times,
};
const transfer: Payment = {
  id: 31,
  bookingId: 21,
  membershipId: null,
  venueId: 3,
  kind: "TRANSFER",
  status: "ACCEPTED",
  amount: lkr(2_250),
  note: null,
  rejectReason: null,
  receiptUrl: null,
  receiptReading: null,
  createdBy: null,
  decidedAt: times.updatedAt,
  decidedBy: 5,
  decidedByName: "Kamal",
  ...times,
};

const readWell: ReceiptReading = {
  unreadable: false,
  amount: lkr(2_250),
  paidOn: "2026-12-25",
  bank: "Bank of Ceylon",
  reference: "FT0042",
  amountMatches: true,
  dateRecent: true,
  referenceNew: true,
  duplicateOf: null,
};

/** Nimal plays every Friday at 19:00 for 8 weeks; booking 21 is the first week. */
const nimalsSeries: RepeatSeries = {
  id: 40,
  venueId: 3,
  resourceId: 12,
  customerId: 7,
  customerName: "Nimal Perera",
  customerPhone: "+94770001111",
  firstDate: "2026-12-25",
  startTime: "19:00",
  slots: 1,
  weeks: 8,
  status: "ACTIVE",
  cancelReason: null,
  seriesPaymentDaysBefore: 2,
  advancePercent: 50,
  ...times,
};

/** Slots on Fri 25 Dec: mornings are cheaper, evenings from 20:00 dearer (a Price Rule). */
const MINUTE_MS = 60_000;
const OPENS_MINUTE = 6 * 60;
const CLOSES_MINUTE = 23 * 60;
const COLOMBO_MIDNIGHT = Date.parse("2026-12-25T00:00:00+05:30");
const hourlyPrice = (startMinute: number) =>
  startMinute < 12 * 60 ? 1_500 : startMinute >= 20 * 60 ? 6_000 : 4_500;

type Options = {
  refuse?: () => Response;
  inSeries?: boolean;
  /** Nimal's transfer still waits for a check, so the booking does too. */
  receiptWaits?: boolean;
  /** Someone else accepts the waiting receipt just before this check is sent. */
  checkedMeanwhile?: boolean;
};

type Fake = {
  patches: unknown[];
  receiptPatches: unknown[];
  seriesPatches: UpdateRepeatSeries[];
  posts: unknown[];
  calendarFetches: () => number;
};

/**
 * Works out paid and Balance the way the API does: accepted payments added up, and no Balance
 * once cancelled. `refuse` answers a payment instead of saving it.
 */
function mockBookingApi(
  role: StaffRole,
  { refuse, inSeries = false, receiptWaits = false, checkedMeanwhile = false }: Options = {},
): Fake {
  let booking: Booking = {
    ...nimalsBooking,
    repeatSeriesId: inSeries ? nimalsSeries.id : null,
    ...(receiptWaits && { status: "AWAITING_CHECK", paid: lkr(0), balance: lkr(4_500) }),
  };
  let series = { ...nimalsSeries };
  const receipt: Payment = {
    ...transfer,
    status: receiptWaits ? "PENDING_CHECK" : "ACCEPTED",
    receiptUrl: "http://storage.local/1/receipts/31.jpg?sig=abc",
    receiptReading: readWell,
  };
  const payments = [receipt];
  let calendarFetches = 0;
  const fake: Fake = {
    patches: [],
    receiptPatches: [],
    seriesPatches: [],
    posts: [],
    calendarFetches: () => calendarFetches,
  };
  const settle = () => {
    const paid = payments
      .filter((payment) => payment.status === "ACCEPTED")
      .reduce((sum, payment) => sum + payment.amount.amount, 0);
    const owed = booking.status === "CANCELLED" ? 0 : booking.price.amount - paid;
    booking = {
      ...booking,
      paid: { ...booking.paid, amount: paid },
      balance: { ...booking.balance, amount: owed },
    };
  };

  mockApi({
    "GET /v1/me": {
      id: 1,
      phone: PHONE,
      name: "Staff",
      isPlatformAdmin: false,
      tenants: [myTenant({ id: 1, slug: "demo", name: "Demo Sports", role })],
    },
    "GET /v1/venues": page([arena]),
    "GET /v1/resources": page([court]),
    "GET /v1/blocked-times": page([]),
    "GET /v1/closed-dates": page([]),
    "GET /v1/events": () => new Response(new ReadableStream(), { status: 200 }),
    "GET /v1/history": (request: Request) => {
      const query = new URL(request.url).searchParams;
      const isNimals = query.get("subjectType") === "booking" && query.get("subjectId") === "21";
      return ok(page(isNimals ? nimalsHistory : []));
    },
    "GET /v1/bookings": () => {
      calendarFetches++;
      return ok(page(booking.status === "CANCELLED" ? [] : [booking]));
    },
    "GET /v1/bookings/21": () => ok(booking),
    "GET /v1/venues/3": () => ok(arena),
    // As the API does: starts every 30 minutes; the booking being moved doesn't stand in its own way.
    "GET /v1/availability": (request: Request) => {
      const query = new URL(request.url).searchParams;
      const length = Number(query.get("slots") ?? 1) * court.slotMinutes;
      const ignoresNimal = query.get("movingBookingId") === String(booking.id);
      const slots = [];
      for (let start = OPENS_MINUTE; start + length <= CLOSES_MINUTE; start += 30) {
        const startsAt = COLOMBO_MIDNIGHT + start * MINUTE_MS;
        const endsAt = startsAt + length * MINUTE_MS;
        const taken =
          !ignoresNimal &&
          Date.parse(booking.startsAt) < endsAt &&
          Date.parse(booking.endsAt) > startsAt;
        slots.push({
          resourceId: court.id,
          startsAt: new Date(startsAt).toISOString(),
          endsAt: new Date(endsAt).toISOString(),
          price: lkr((hourlyPrice(start) * length) / court.slotMinutes),
          free: !taken && startsAt > Date.now(),
        });
      }
      const free = slots.filter((slot) => query.get("free") !== "true" || slot.free);
      return ok(page(query.get("date") === "2026-12-25" ? free : []));
    },
    "PATCH /v1/bookings/21": async (request: Request) => {
      const body = (await request.json()) as {
        cancelReason?: string;
        resourceId?: number;
        startsAt?: string;
      };
      fake.patches.push(body);
      if (body.startsAt) {
        const start = (Date.parse(body.startsAt) - COLOMBO_MIDNIGHT) / MINUTE_MS;
        const endsAt = new Date(Date.parse(body.startsAt) + court.slotMinutes * MINUTE_MS);
        booking = {
          ...booking,
          startsAt: body.startsAt,
          endsAt: endsAt.toISOString(),
          price: lkr(hourlyPrice(start)),
        };
      } else booking = { ...booking, status: "CANCELLED", cancelReason: body.cancelReason ?? null };
      settle();
      return ok(booking);
    },
    "GET /v1/repeat-series/40": () => ok(series),
    // As the API does: the series's bookings that haven't started are cancelled with it.
    "PATCH /v1/repeat-series/40": async (request: Request) => {
      const body = (await request.json()) as UpdateRepeatSeries;
      fake.seriesPatches.push(body);
      series = { ...series, status: "CANCELLED", cancelReason: body.cancelReason ?? null };
      const reason = body.cancelReason ?? null;
      booking = { ...booking, status: "CANCELLED", cancelReason: reason };
      settle();
      return ok(series);
    },
    "GET /v1/payments": () => ok(page(payments)),
    "GET /v1/payments/31": () => ok(receipt),
    // As the API does: an accepted receipt confirms the booking, a rejected one leaves it waiting.
    "PATCH /v1/payments/31": async (request: Request) => {
      const body = (await request.json()) as { status: Payment["status"]; rejectReason?: string };
      fake.receiptPatches.push(body);
      const decided = checkedMeanwhile ? "ACCEPTED" : body.status;
      receipt.status = decided;
      receipt.rejectReason = checkedMeanwhile ? null : (body.rejectReason ?? null);
      if (decided === "ACCEPTED") booking = { ...booking, status: "CONFIRMED" };
      else booking = { ...booking, status: "AWAITING_PAYMENT" };
      settle();
      if (checkedMeanwhile)
        return apiError(
          409,
          "tt_sts_002",
          "This was changed by someone else. Reload and try again.",
        );
      return ok(receipt);
    },
    "POST /v1/payments": async (request: Request) => {
      const body = (await request.json()) as RecordPayment;
      fake.posts.push(body);
      if (refuse) return refuse();
      const sign = body.kind === "REFUND" ? -1 : 1;
      const payment: Payment = {
        ...transfer,
        id: 30 + payments.length + 1,
        kind: body.kind,
        amount: { ...body.amount, amount: sign * body.amount.amount },
        note: body.note,
        createdAt: NOW,
      };
      payments.push(payment);
      settle();
      return ok(payment, 201);
    },
  });
  signInForTesting(PHONE);
  return fake;
}

async function openNimalsBooking() {
  renderApp("/calendar");
  fireEvent.click(await screen.findByRole("button", { name: /Nimal Perera/ }));
  const dialog = await screen.findByRole("dialog", { name: "Nimal Perera" });
  await within(dialog).findByText("Bank transfer");
  return within(dialog);
}

const amountOf = (details: ReturnType<typeof within>, label: string) =>
  details.getByText(label, { selector: "dt" }).nextElementSibling;

async function cancelWith(details: ReturnType<typeof within>, reason: string) {
  fireEvent.click(details.getByRole("button", { name: "Cancel booking", expanded: false }));
  await giveReason(details, reason);
}

async function giveReason(details: ReturnType<typeof within>, reason: string) {
  fireEvent.change(details.getByRole("textbox", { name: "Reason" }), {
    target: { value: reason },
  });
  const buttons = details.getAllByRole("button", { name: "Cancel booking" });
  fireEvent.click(buttons.at(-1)!);
  await details.findByText("Cancelled");
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("BKG-07, PAY-08, BKG-08 booking details", () => {
  it("details_showWhoWhenWhereFromMoneyAndPayments", async () => {
    mockBookingApi("FRONT_DESK");
    const details = await openNimalsBooking();

    expect(details.getByText("Court 2")).toBeInTheDocument();
    expect(details.getByText("Fri 25 Dec, 19:00–20:00")).toBeInTheDocument();
    expect(details.getByText("Confirmed")).toBeInTheDocument();
    expect(details.getByText("077 000 1111")).toBeInTheDocument();
    expect(details.getByText("Customer Portal")).toBeInTheDocument();
    expect(amountOf(details, "Price")).toHaveTextContent("LKR 4,500");
    expect(amountOf(details, "Paid")).toHaveTextContent("LKR 2,250");
    expect(amountOf(details, "Balance")).toHaveTextContent("LKR 2,250");
    expect(details.queryByRole("button", { name: "Check receipt" })).toBeNull();
  });

  it("cancel_needsAReason_thenShowsCancelled_andTheCalendarRefetches", async () => {
    const fake = mockBookingApi("FRONT_DESK");
    const details = await openNimalsBooking();

    fireEvent.click(details.getByRole("button", { name: "Cancel booking", expanded: false }));
    const buttons = details.getAllByRole("button", { name: "Cancel booking" });
    fireEvent.click(buttons.at(-1)!);
    await waitFor(() =>
      expect(details.getByRole("textbox", { name: "Reason" })).toHaveAttribute(
        "aria-invalid",
        "true",
      ),
    );
    expect(fake.patches).toEqual([]);

    const fetchesBefore = fake.calendarFetches();
    await giveReason(details, "Pitch flooded");

    expect(fake.patches).toEqual([{ status: "CANCELLED", cancelReason: "Pitch flooded" }]);
    expect(details.getByText("Pitch flooded")).toBeInTheDocument();
    expect(amountOf(details, "Balance")).toHaveTextContent("LKR 0");
    await waitFor(() => expect(fake.calendarFetches()).toBeGreaterThan(fetchesBefore));
    await waitFor(() => expect(screen.queryByRole("button", { name: /Nimal Perera/ })).toBeNull());
  });

  it("cash_startsAtTheBalance_andLeavesNothingToPay", async () => {
    const fake = mockBookingApi("FRONT_DESK");
    const details = await openNimalsBooking();

    fireEvent.click(details.getByRole("button", { name: "Record cash", expanded: false }));
    expect(details.getByRole("spinbutton", { name: "Amount (LKR)" })).toHaveValue(2_250);
    const buttons = details.getAllByRole("button", { name: "Record cash" });
    fireEvent.click(buttons.at(-1)!);

    await waitFor(() => expect(amountOf(details, "Balance")).toHaveTextContent("LKR 0"));
    expect(fake.posts).toEqual([{ bookingId: 21, kind: "CASH", amount: lkr(2_250), note: null }]);
    expect(amountOf(details, "Paid")).toHaveTextContent("LKR 4,500");
    expect(details.getByText("Cash")).toBeInTheDocument();
    expect(details.queryByRole("button", { name: "Cash" })).toBeNull();
    expect(details.queryByRole("button", { name: "Record cash" })).toBeNull();
  });

  it("cash_moreThanTheBalance_showsWhyItWasRefused", async () => {
    mockBookingApi("FRONT_DESK", {
      refuse: () =>
        apiError(409, "tt_pay_004", "That is more than the balance left on this booking"),
    });
    const details = await openNimalsBooking();

    fireEvent.click(details.getByRole("button", { name: "Record cash", expanded: false }));
    fireEvent.change(details.getByRole("spinbutton", { name: "Amount (LKR)" }), {
      target: { value: "3000" },
    });
    fireEvent.click(details.getAllByRole("button", { name: "Record cash" }).at(-1)!);

    expect(await details.findByRole("alert")).toHaveTextContent(
      "That is more than the balance left on this booking",
    );
    expect(amountOf(details, "Balance")).toHaveTextContent("LKR 2,250");
  });

  it("refund_managerRecordsAmountAndNote_onTheCancelledBooking", async () => {
    const fake = mockBookingApi("MANAGER");
    const details = await openNimalsBooking();
    expect(details.queryByRole("button", { name: "Record refund" })).toBeNull();

    await cancelWith(details, "Pitch flooded");
    fireEvent.click(await details.findByRole("button", { name: "Record refund", expanded: false }));
    expect(details.getByRole("spinbutton", { name: "Amount (LKR)" })).toHaveValue(2_250);
    fireEvent.change(details.getByRole("textbox", { name: "Note" }), {
      target: { value: "Sent back to BOC account" },
    });
    fireEvent.click(details.getAllByRole("button", { name: "Record refund" }).at(-1)!);

    await waitFor(() => expect(amountOf(details, "Paid")).toHaveTextContent("LKR 0"));
    expect(fake.posts).toEqual([
      { bookingId: 21, kind: "REFUND", amount: lkr(2_250), note: "Sent back to BOC account" },
    ]);
    expect(details.getByText("Sent back to BOC account")).toBeInTheDocument();
    expect(details.getByText("-LKR 2,250")).toBeInTheDocument();
  });

  it("refund_isNotOfferedToFrontDesk", async () => {
    mockBookingApi("FRONT_DESK");
    const details = await openNimalsBooking();

    await cancelWith(details, "Pitch flooded");

    expect(amountOf(details, "Paid")).toHaveTextContent("LKR 2,250");
    expect(details.queryByRole("button", { name: "Record refund" })).toBeNull();
  });
});

describe("BKG-11 move a booking", () => {
  async function openMove(role: StaffRole) {
    const fake = mockBookingApi(role);
    const details = await openNimalsBooking();
    fireEvent.click(details.getByRole("button", { name: "Move", expanded: false }));
    await details.findByRole("heading", { name: "New time" });
    return { fake, details };
  }

  it("move_offersTimesAroundItsOwn_withItsOwnTimeCountedFree_butNotWhereItIsNow", async () => {
    const { details } = await openMove("FRONT_DESK");

    expect(await details.findByRole("button", { name: "18:30 Court 2" })).toBeVisible();
    expect(details.getByRole("button", { name: "21:30 Court 2" })).toBeVisible();
    expect(details.queryByRole("button", { name: "10:00 Court 2" })).toBeNull();
    fireEvent.click(details.getByRole("button", { name: "Earlier times", expanded: false }));
    expect(await details.findByRole("button", { name: "10:00 Court 2" })).toBeInTheDocument();
    expect(details.queryByRole("button", { name: "19:00 Court 2" })).toBeNull();
    expect(details.queryByRole("button", { name: "08:00 Court 2" })).toBeNull();
  });

  it("move_toAPricierTime_saysTheDifferenceJoinsTheBalance_thenMoves", async () => {
    const { fake, details } = await openMove("FRONT_DESK");

    fireEvent.click(await details.findByRole("button", { name: "20:00 Court 2" }));
    expect(await details.findByText("LKR 1,500 more. It joins the balance.")).toBeInTheDocument();
    expect(details.getByText("The customer isn't sent a message about the move.")).toBeVisible();
    fireEvent.click(details.getByRole("button", { name: "Move booking" }));

    await waitFor(() => expect(details.getByText("Fri 25 Dec, 20:00–21:00")).toBeInTheDocument());
    expect(fake.patches).toEqual([{ resourceId: 12, startsAt: "2026-12-25T14:30:00.000Z" }]);
    expect(amountOf(details, "Balance")).toHaveTextContent("LKR 3,750");
  });

  it("move_toACheaperTime_offersTheManagerARefundOfWhatWasPaidTooMuch", async () => {
    const { fake, details } = await openMove("MANAGER");

    fireEvent.click(await details.findByRole("button", { name: "Earlier times", expanded: false }));
    fireEvent.click(await details.findByRole("button", { name: "10:00 Court 2" }));
    expect(await details.findByText("LKR 3,000 less.")).toBeInTheDocument();
    expect(
      details.getByText("LKR 750 will be paid too much. A refund can be recorded after the move."),
    ).toBeInTheDocument();
    fireEvent.click(details.getByRole("button", { name: "Move booking" }));

    expect(await details.findByText("LKR 750 paid too much. Record a refund?")).toBeVisible();
    expect(amountOf(details, "Paid too much")).toHaveTextContent("LKR 750");
    fireEvent.click(details.getAllByRole("button", { name: "Record refund" })[0]!);
    expect(details.getByRole("spinbutton", { name: "Amount (LKR)" })).toHaveValue(750);
    fireEvent.change(details.getByRole("textbox", { name: "Note" }), {
      target: { value: "Sent back to BOC account" },
    });
    fireEvent.click(details.getAllByRole("button", { name: "Record refund" }).at(-1)!);

    await waitFor(() => expect(amountOf(details, "Balance")).toHaveTextContent("LKR 0"));
    expect(fake.posts).toEqual([
      { bookingId: 21, kind: "REFUND", amount: lkr(750), note: "Sent back to BOC account" },
    ]);
  });

  it("move_toACheaperTime_frontDeskIsToldAManagerRefunds", async () => {
    const { details } = await openMove("FRONT_DESK");

    fireEvent.click(await details.findByRole("button", { name: "Earlier times", expanded: false }));
    fireEvent.click(await details.findByRole("button", { name: "10:00 Court 2" }));
    fireEvent.click(await details.findByRole("button", { name: "Move booking" }));

    expect(
      await details.findByText("LKR 750 paid too much. An Owner or Manager can record the refund."),
    ).toBeVisible();
    expect(details.queryByRole("button", { name: "Record refund" })).toBeNull();
  });

  it("move_anotherDay_withNothingFree_offersAnotherDay", async () => {
    const { details } = await openMove("FRONT_DESK");

    fireEvent.click(await details.findByRole("button", { name: "Another day" }));
    fireEvent.click(await details.findByRole("button", { name: "Sat 26 Dec" }));
    expect(await details.findByText("Nothing free on Sat 26 Dec for 1 hour")).toBeInTheDocument();
  });
});

describe("BKG-07 a booking that has ended (D-116)", () => {
  // 20:30 in Colombo: Nimal's 19:00–20:00 booking has ended.
  const AFTER_IT_ENDED = "2026-12-25T15:00:00.000Z";

  it("ended_frontDeskSeesWhyCancelIsGone_andCannotMoveIt", async () => {
    vi.setSystemTime(new Date(AFTER_IT_ENDED));
    mockBookingApi("FRONT_DESK");
    const details = await openNimalsBooking();

    expect(
      details.getByText("This booking has ended, so only the Owner can cancel it."),
    ).toBeVisible();
    expect(details.queryByRole("button", { name: "Cancel booking" })).toBeNull();
    expect(details.queryByRole("button", { name: "Move" })).toBeNull();
  });

  it("ended_theOwnerCanStillCancel", async () => {
    vi.setSystemTime(new Date(AFTER_IT_ENDED));
    mockBookingApi("OWNER");
    const details = await openNimalsBooking();

    await cancelWith(details, "Booked by mistake");
    expect(
      details.queryByText("This booking has ended, so only the Owner can cancel it."),
    ).toBeNull();
  });
});

describe("BKG-09 repeat series in booking details", () => {
  it("cancelTheRest_needsAReason_thenCancelsThisBookingAndTheSeries", async () => {
    const fake = mockBookingApi("MANAGER", { inSeries: true });
    const details = await openNimalsBooking();
    expect(await details.findByText("Every week, 8 weeks from Fri 25 Dec")).toBeInTheDocument();

    fireEvent.click(
      details.getByRole("button", { name: "Cancel the rest of the series", expanded: false }),
    );
    const submit = () =>
      details.getAllByRole("button", { name: "Cancel the rest of the series" }).at(-1)!;
    fireEvent.click(submit());
    await waitFor(() =>
      expect(details.getByRole("textbox", { name: "Reason" })).toHaveAttribute(
        "aria-invalid",
        "true",
      ),
    );
    expect(fake.seriesPatches).toEqual([]);

    fireEvent.change(details.getByRole("textbox", { name: "Reason" }), {
      target: { value: "Team stopped playing" },
    });
    fireEvent.click(submit());

    expect(await details.findByText("Series cancelled")).toBeInTheDocument();
    expect(fake.seriesPatches).toEqual([
      { status: "CANCELLED", cancelReason: "Team stopped playing" },
    ]);
    expect(fake.patches).toEqual([]);
    await waitFor(() => expect(details.getByText("Cancelled")).toBeInTheDocument());
    expect(details.getByText("Team stopped playing", { selector: "p" })).toBeInTheDocument();
    expect(details.queryByRole("button", { name: "Cancel the rest of the series" })).toBeNull();
  });

  it("cancelTheRest_isNotOfferedToFrontDesk", async () => {
    mockBookingApi("FRONT_DESK", { inSeries: true });
    const details = await openNimalsBooking();

    expect(await details.findByText("Every week, 8 weeks from Fri 25 Dec")).toBeInTheDocument();
    expect(details.getByRole("button", { name: "Cancel booking" })).toBeInTheDocument();
    expect(details.queryByRole("button", { name: "Cancel the rest of the series" })).toBeNull();
  });

  it("singleBooking_showsNoSeries", async () => {
    mockBookingApi("MANAGER");
    const details = await openNimalsBooking();

    expect(details.queryByText(/Every week/)).toBeNull();
    expect(details.queryByRole("button", { name: "Cancel the rest of the series" })).toBeNull();
  });
});

describe("PAY-04, PAY-05 a booking's receipts from the calendar", () => {
  async function openItsReceipt(button = "Check receipt") {
    const details = await openNimalsBooking();
    fireEvent.click(details.getByRole("button", { name: button }));
    return receiptWindow();
  }

  async function receiptWindow() {
    const dialog = await screen.findByRole("dialog", { name: "Transfer Receipt" });
    await within(dialog).findByRole("article", { name: "Transfer Receipt" });
    return within(dialog);
  }

  it("acceptedReceipt_opensFromItsPayment_toLookAtOnly", async () => {
    mockBookingApi("FRONT_DESK");
    const receipt = await openItsReceipt("Bank transfer");

    expect(await receipt.findByText("Accepted")).toBeInTheDocument();
    expect(receipt.getByRole("img", { name: "Transfer Receipt" })).toHaveAttribute(
      "src",
      "http://storage.local/1/receipts/31.jpg?sig=abc",
    );
    expect(receipt.getByText("FT0042")).toBeInTheDocument();
    expect(receipt.queryByRole("button", { name: "Accept" })).toBeNull();
    expect(receipt.queryByRole("button", { name: "Reject" })).toBeNull();
  });

  it("waitingReceipt_opensInTheSameWindow_andAcceptConfirmsTheBooking", async () => {
    const fake = mockBookingApi("FRONT_DESK", { receiptWaits: true });
    const check = await openItsReceipt();

    expect(check.getByRole("img", { name: "Transfer Receipt" })).toHaveAttribute(
      "src",
      "http://storage.local/1/receipts/31.jpg?sig=abc",
    );
    expect(check.getByText("Amount read").nextElementSibling).toHaveTextContent("LKR 2,250");
    fireEvent.click(check.getByRole("button", { name: "Accept" }));

    const details = within(await screen.findByRole("dialog", { name: "Nimal Perera" }));
    expect(fake.receiptPatches).toEqual([{ status: "ACCEPTED" }]);
    expect(await details.findByText("Confirmed")).toBeInTheDocument();
    await waitFor(() => expect(amountOf(details, "Paid")).toHaveTextContent("LKR 2,250"));
    expect(details.queryByRole("button", { name: "Check receipt" })).toBeNull();
  });

  it("reject_thenTheBookingShowsAgain_andItsReceiptSaysWhy", async () => {
    const fake = mockBookingApi("FRONT_DESK", { receiptWaits: true });
    const check = await openItsReceipt();

    fireEvent.click(check.getByRole("button", { name: "Reject" }));
    fireEvent.click(check.getByRole("radio", { name: "The amount is wrong" }));
    fireEvent.click(check.getByRole("button", { name: "Reject receipt" }));

    const details = within(await screen.findByRole("dialog", { name: "Nimal Perera" }));
    expect(fake.receiptPatches).toEqual([
      { status: "REJECTED", rejectReason: "The amount is wrong" },
    ]);
    expect(await details.findByText("Rejected")).toBeInTheDocument();

    fireEvent.click(details.getByRole("button", { name: "Bank transfer" }));
    const rejected = await receiptWindow();
    expect(rejected.getByText("Reason for rejecting").parentElement).toHaveTextContent(
      "The amount is wrong",
    );
    expect(rejected.queryByRole("button", { name: "Accept" })).toBeNull();
  });

  it("back_returnsToTheBooking_withoutDeciding", async () => {
    const fake = mockBookingApi("FRONT_DESK", { receiptWaits: true });
    const check = await openItsReceipt();

    fireEvent.click(check.getByRole("button", { name: "Back to booking" }));

    const details = within(await screen.findByRole("dialog", { name: "Nimal Perera" }));
    expect(details.getByText("Waiting for receipt check")).toBeInTheDocument();
    expect(details.getByRole("button", { name: "Check receipt" })).toBeInTheDocument();
    expect(fake.receiptPatches).toEqual([]);
  });

  it("accept_checkedMeanwhile_saysSo_andOffersNoDecision", async () => {
    mockBookingApi("FRONT_DESK", { receiptWaits: true, checkedMeanwhile: true });
    const check = await openItsReceipt();

    fireEvent.click(check.getByRole("button", { name: "Accept" }));

    expect(await check.findByRole("alert")).toHaveTextContent("changed by someone else");
    expect(await check.findByText("Accepted")).toBeInTheDocument();
    await waitFor(() => expect(check.queryByRole("button", { name: "Accept" })).toBeNull());
  });
});

describe("HIS-02 a booking's History", () => {
  it("history_foldsOpenToShowWhoDidWhatNewestFirst", async () => {
    mockBookingApi("FRONT_DESK");
    const details = await openNimalsBooking();
    const fold = details.getByRole("button", { name: /^History/ });
    expect(fold).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(fold).toHaveTextContent("History2"));

    fireEvent.click(fold);

    const list = within(await details.findByRole("group", { name: "History" }));
    const [newest, older, ...rest] = list.getAllByRole("listitem");
    expect(rest).toEqual([]);
    for (const text of ["Booking confirmed", "00:10", "by Dilani"])
      expect(newest).toHaveTextContent(text);
    for (const text of ["Receipt sent", "23:55", "by Nimal Perera"])
      expect(older).toHaveTextContent(text);
    expect(list.getByText("Today")).toBeInTheDocument();
    expect(list.getByText("Yesterday")).toBeInTheDocument();
  });
});
