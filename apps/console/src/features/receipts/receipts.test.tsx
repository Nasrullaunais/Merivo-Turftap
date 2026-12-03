import type { Booking, Membership, Payment, ReceiptReading } from "@turftap/contract/client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { apiError, mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";

const PHONE = "+94771234567";
// 08:30 on Friday 25 Dec 2026 in Colombo.
const NOW = "2026-12-25T03:00:00.000Z";

const ok = (data: unknown, status = 200) =>
  Response.json({ status, message: "success", data }, { status });
const lkr = (rupees: number) => ({ amount: rupees * 100, currency: "LKR" as const });
const page = (content: object[]) => ({
  content,
  page: 0,
  size: 100,
  totalElements: content.length,
  totalPages: 1,
});
const times = { createdAt: "2026-11-22T04:00:00.000Z", updatedAt: "2026-11-22T04:00:00.000Z" };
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

const bookingFor = (id: number, customerName: string, status: Booking["status"]): Booking => ({
  id,
  venueId: 3,
  resourceId: 12,
  customerId: id,
  customerName,
  customerPhone: "+94770001111",
  repeatSeriesId: null,
  startsAt: "2026-12-25T13:30:00.000Z",
  endsAt: "2026-12-25T14:30:00.000Z",
  status,
  channel: "PORTAL",
  price: lkr(4_500),
  amountDue: lkr(2_250),
  paid: lkr(0),
  balance: lkr(4_500),
  expiresAt: null,
  cancellationCutOffHours: 6,
  cancelReason: null,
  bankAccount: null,
  ...times,
});

const gymMonthly: Membership = {
  id: 41,
  venueId: 3,
  planId: 7,
  planName: "Gym monthly",
  customerId: 41,
  customerName: "Dilani Wickramasinghe",
  customerPhone: "+94770004444",
  startsOn: "2027-01-15",
  endsOn: "2027-02-14",
  status: "AWAITING_CHECK",
  channel: "PORTAL",
  price: lkr(5_000),
  amountDue: lkr(5_000),
  paid: lkr(0),
  balance: lkr(5_000),
  expiresAt: null,
  cancelReason: null,
  bankAccount: null,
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

const transfer = (
  id: number,
  bookingId: number | null,
  createdAt: string,
  receiptReading: ReceiptReading | null = readWell,
): Payment => ({
  id,
  bookingId,
  membershipId: bookingId === null ? gymMonthly.id : null,
  venueId: 3,
  kind: "TRANSFER",
  status: "PENDING_CHECK",
  amount: lkr(2_250),
  note: null,
  rejectReason: null,
  receiptUrl: `http://storage.local/1/receipts/${id}.jpg?sig=abc`,
  receiptReading,
  createdBy: null,
  decidedAt: null,
  decidedBy: null,
  decidedByName: null,
  createdAt,
  updatedAt: createdAt,
});

type Fake = {
  patches: { id: number; body: unknown }[];
  /** Live update streams the console opened, as GET /v1/events. */
  streams: ReturnType<typeof openStream>[];
};

/** A stream the test writes events into, as GET /v1/events would send them. */
function openStream() {
  const encoder = new TextEncoder();
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start: (c) => void (controller = c) });
  return {
    response: new Response(body, { headers: { "Content-Type": "text/event-stream" } }),
    send: (event: object) =>
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)),
  };
}

const OTHER_STAFF = { id: 5, name: "Chamari" };

/** Another staff member decides a receipt elsewhere, and the server says so on the live stream. */
function decideElsewhere(
  fake: Fake,
  payment: Payment,
  status: "ACCEPTED" | "REJECTED",
  decidedByName = OTHER_STAFF.name,
) {
  Object.assign(payment, {
    status,
    rejectReason: status === "REJECTED" ? "The receipt is unclear" : null,
    decidedAt: NOW,
    decidedBy: OTHER_STAFF.id,
    decidedByName,
  });
  for (const stream of fake.streams) stream.send({ type: "payment.changed", id: payment.id });
}

/**
 * Lists payments the way the API does: filtered by status and booking, sorted by `sort` (newest first when
 * none is given), cut to `size`, with the full count. `checkedMeanwhile` payments refuse a check.
 */
function mockReceiptApi(payments: Payment[], { checkedMeanwhile = [] as number[] } = {}): Fake {
  const fake: Fake = { patches: [], streams: [] };
  const bookings = new Map(
    [
      bookingFor(21, "Nimal Perera", "AWAITING_CHECK"),
      bookingFor(22, "Kamal Silva", "AWAITING_CHECK"),
      bookingFor(23, "Sunil Fernando", "AWAITING_CHECK"),
      bookingFor(9, "Ruwan Jayasuriya", "CONFIRMED"),
      bookingFor(24, "Saman Kumara", "CANCELLED"),
    ].map((booking) => [booking.id, booking]),
  );

  mockApi({
    "GET /v1/me": {
      id: 1,
      phone: PHONE,
      name: "Staff",
      isPlatformAdmin: false,
      tenants: [myTenant({ id: 1, slug: "demo", name: "Demo Sports", role: "FRONT_DESK" })],
    },
    "GET /v1/events": () => {
      const stream = openStream();
      fake.streams.push(stream);
      return stream.response;
    },
    "GET /v1/history": (request: Request) => {
      const query = new URL(request.url).searchParams;
      const id = Number(query.get("subjectId"));
      const sent = payments.find((payment) => payment.id === id);
      if (query.get("subjectType") !== "payment" || !sent) return ok(page([]));
      return ok(page([receiptSent(sent)]));
    },
    "GET /v1/venues/3": arena,
    "GET /v1/resources/12": court,
    "GET /v1/payments": (request: Request) => {
      const query = new URL(request.url).searchParams;
      const ascending = query.get("sort") === "createdAt,asc";
      const status = query.get("status");
      const bookingId = query.get("bookingId");
      const size = Number(query.get("size") ?? 20);
      const matching = payments
        .filter((payment) => !status || payment.status === status)
        .filter((payment) => !bookingId || payment.bookingId === Number(bookingId))
        .sort((a, b) => (ascending ? 1 : -1) * a.createdAt.localeCompare(b.createdAt));
      return ok({
        content: matching.slice(0, size),
        page: 0,
        size,
        totalElements: matching.length,
        totalPages: Math.ceil(matching.length / size),
      });
    },
    ...Object.fromEntries(
      [...bookings.keys()].map((id) => [`GET /v1/bookings/${id}`, () => ok(bookings.get(id))]),
    ),
    "GET /v1/memberships/41": gymMonthly,
    ...Object.fromEntries(
      payments.map((payment) => [`GET /v1/payments/${payment.id}`, () => ok(payment)]),
    ),
    ...Object.fromEntries(
      payments.map((payment) => [
        `PATCH /v1/payments/${payment.id}`,
        async (request: Request) => {
          const body = (await request.json()) as { status: Payment["status"] };
          fake.patches.push({ id: payment.id, body });
          if (checkedMeanwhile.includes(payment.id)) {
            Object.assign(payment, {
              status: "ACCEPTED",
              decidedBy: OTHER_STAFF.id,
              decidedByName: OTHER_STAFF.name,
            });
            return apiError(
              409,
              "tt_sts_002",
              "This was changed by someone else. Reload and try again.",
            );
          }
          payment.status = body.status;
          return ok(payment);
        },
      ]),
    ),
  });
  signInForTesting(PHONE);
  return fake;
}

const OLDEST = "2026-12-25T02:00:00.000Z";
const MIDDLE = "2026-12-25T02:30:00.000Z";
const NEWEST = "2026-12-25T02:50:00.000Z";

const receiptSent = (payment: Payment) => ({
  id: payment.id * 10,
  subjectType: "payment",
  subjectId: payment.id,
  venueId: payment.venueId,
  action: "payment.receipt-sent",
  changes: { kind: [null, "TRANSFER"], amount: [null, payment.amount] },
  reason: null,
  actorType: "assistant",
  actorName: null,
  actorPhone: null,
  createdAt: payment.createdAt,
});

async function openQueue() {
  renderApp("/receipt-checks");
  const check = await screen.findByRole("article", { name: "Transfer Receipt" });
  return within(check);
}

const waitingRows = () =>
  within(screen.getByRole("region", { name: "Waiting for a check" })).getAllByRole("listitem");

const rowsIn = (group: "Earlier" | "Today") =>
  within(screen.getByRole("list", { name: group }))
    .getAllByRole("listitem")
    .map((row) => row.textContent);

const YESTERDAY = "2026-12-24T10:00:00.000Z";

/** A phone or an upright tablet: too narrow for the list and a receipt side by side. */
const onNarrowScreen = () =>
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("PAY-03 to PAY-07 receipt checks", () => {
  it("queue_listsOldestFirst_andOpensTheOldest", async () => {
    mockReceiptApi([transfer(31, 21, MIDDLE), transfer(32, 22, NEWEST), transfer(33, 23, OLDEST)]);
    const check = await openQueue();

    expect(await check.findByRole("heading", { name: "Sunil Fernando" })).toBeInTheDocument();
    await waitFor(() =>
      expect(waitingRows().map((row) => row.textContent)).toEqual([
        expect.stringContaining("Sunil Fernando"),
        expect.stringContaining("Nimal Perera"),
        expect.stringContaining("Kamal Silva"),
      ]),
    );
    expect(waitingRows()[0]).toHaveTextContent("Waiting 1 h");
  });

  it("sidebar_showsHowManyWait_andDropsAfterAnAccept", async () => {
    const fake = mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 22, NEWEST)]);
    const check = await openQueue();
    const nav = screen.getByRole("link", { name: /Receipt checks/ });
    await waitFor(() => expect(within(nav).getByLabelText("2 waiting")).toBeInTheDocument());

    fireEvent.click(check.getByRole("button", { name: "Accept" }));

    await waitFor(() => expect(within(nav).getByLabelText("1 waiting")).toBeInTheDocument());
    expect(fake.patches).toEqual([{ id: 31, body: { status: "ACCEPTED" } }]);
    expect(
      await screen.findByRole("heading", { name: "Kamal Silva", level: 2 }),
    ).toBeInTheDocument();
  });

  it("check_showsAmountsAndWhatTheAiRead", async () => {
    mockReceiptApi([transfer(31, 21, OLDEST)]);
    const check = await openQueue();

    expect(check.getByRole("img", { name: "Transfer Receipt" })).toHaveAttribute(
      "src",
      "http://storage.local/1/receipts/31.jpg?sig=abc",
    );
    expect(check.getByText("Amount due").nextElementSibling).toHaveTextContent("LKR 2,250");
    expect(check.getByText("Amount read").nextElementSibling).toHaveTextContent("LKR 2,250");
    expect(check.getByText("Fri, 25 Dec 2026")).toBeInTheDocument();
    expect(check.getByText("Bank of Ceylon")).toBeInTheDocument();
    expect(check.getByText("FT0042")).toBeInTheDocument();
    expect(check.getByText("Matches the amount due")).toBeInTheDocument();
    expect(check.getByText("New reference")).toBeInTheDocument();
    expect(await check.findByText("Court 2")).toBeInTheDocument();
  });

  it("membershipReceipt_showsThePlanAndItsDatesInsteadOfAResource", async () => {
    const fake = mockReceiptApi([transfer(31, 21, MIDDLE), transfer(34, null, OLDEST)]);
    const check = await openQueue();

    expect(
      await check.findByRole("heading", { name: "Dilani Wickramasinghe" }),
    ).toBeInTheDocument();
    expect(check.getByText("Gym monthly")).toBeInTheDocument();
    expect(check.getByText("15 Jan – 14 Feb 2027")).toBeInTheDocument();
    await waitFor(() => expect(waitingRows()[0]).toHaveTextContent("Gym monthly"));
    expect(waitingRows()[1]).not.toHaveTextContent("Gym monthly");

    fireEvent.click(check.getByRole("button", { name: "Accept" }));
    await waitFor(() => expect(fake.patches).toEqual([{ id: 34, body: { status: "ACCEPTED" } }]));
    expect(
      await screen.findByRole("heading", { name: "Nimal Perera", level: 2 }),
    ).toBeInTheDocument();
  });

  it("check_foldsOpenTheReceiptsHistory", async () => {
    mockReceiptApi([transfer(31, 21, OLDEST)]);
    const check = await openQueue();

    fireEvent.click(await check.findByRole("button", { name: /^History/ }));

    const history = within(await check.findByRole("group", { name: "History" }));
    const sent = within(history.getByRole("listitem"));
    expect(sent.getByText("Receipt sent")).toBeInTheDocument();
    expect(sent.getByText("by Assistant")).toBeInTheDocument();
    expect(sent.getByText("Bank transfer")).toBeInTheDocument();
  });

  it("check_unreadable_saysSo", async () => {
    const unreadable: ReceiptReading = {
      ...readWell,
      unreadable: true,
      amount: null,
      paidOn: null,
      bank: null,
      reference: null,
      amountMatches: null,
      dateRecent: null,
      referenceNew: null,
    };
    mockReceiptApi([transfer(31, 21, OLDEST, unreadable)]);
    const check = await openQueue();

    expect(check.getByText("Couldn't read this receipt")).toBeInTheDocument();
    expect(check.queryByText("Matches the amount due")).toBeNull();
  });

  it("check_reusedReceipt_warnsAndOpensTheEarlierBooking", async () => {
    const reused: ReceiptReading = {
      ...readWell,
      referenceNew: false,
      duplicateOf: { paymentId: 7, bookingId: 9, membershipId: null },
    };
    mockReceiptApi([transfer(31, 21, OLDEST, reused)]);
    const check = await openQueue();

    expect(check.getByText("This receipt was used before")).toBeInTheDocument();
    expect(check.getByText("Reference used before")).toBeInTheDocument();
    fireEvent.click(check.getByRole("button", { name: "Open the earlier booking" }));

    const earlier = within(await screen.findByRole("dialog", { name: "Earlier booking" }));
    expect(await earlier.findByText("Ruwan Jayasuriya", { exact: false })).toBeInTheDocument();
    expect(earlier.getByText("Confirmed")).toBeInTheDocument();
  });

  it("reject_needsAReason_thenTheNextReceiptComesUp", async () => {
    const fake = mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 22, NEWEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });

    fireEvent.click(check.getByRole("button", { name: "Reject" }));
    fireEvent.click(check.getByRole("button", { name: "Reject receipt" }));
    expect(await check.findByText("Pick a reason.")).toBeInTheDocument();
    expect(fake.patches).toEqual([]);

    fireEvent.click(check.getByRole("radio", { name: "The amount is wrong" }));
    fireEvent.click(check.getByRole("button", { name: "Reject receipt" }));

    expect(
      await screen.findByRole("heading", { name: "Kamal Silva", level: 2 }),
    ).toBeInTheDocument();
    expect(fake.patches).toEqual([
      { id: 31, body: { status: "REJECTED", rejectReason: "The amount is wrong" } },
    ]);
  });

  it("reject_swapsTheDecisionButtonsForTheReason_andBackBringsThemBack", async () => {
    mockReceiptApi([transfer(31, 21, OLDEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });

    fireEvent.click(check.getByRole("button", { name: "Reject" }));
    expect(check.queryByRole("button", { name: "Reject" })).not.toBeInTheDocument();
    expect(check.queryByRole("button", { name: "Accept" })).not.toBeInTheDocument();

    fireEvent.click(check.getByRole("button", { name: "Back" }));
    expect(check.getByRole("button", { name: "Accept" })).toBeInTheDocument();
    expect(check.queryByRole("button", { name: "Reject receipt" })).not.toBeInTheDocument();
  });

  it("reject_saysTheCustomerGetsTheReason_untilThePickedOneShowsAsTheirMessage", async () => {
    mockReceiptApi([transfer(31, 21, OLDEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });

    fireEvent.click(check.getByRole("button", { name: "Reject" }));
    expect(check.getByText("The customer gets the reason on WhatsApp.")).toBeInTheDocument();

    fireEvent.click(check.getByRole("radio", { name: "The receipt is unclear" }));
    const message = within(check.getByText("WhatsApp to Nimal").closest("figure")!);
    expect(message.getByText("The receipt is unclear")).toBeInTheDocument();
    expect(check.queryByText("The customer gets the reason on WhatsApp.")).not.toBeInTheDocument();
  });

  it("reject_withAnotherReason_sendsWhatWasTyped", async () => {
    const fake = mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 22, NEWEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });

    fireEvent.click(check.getByRole("button", { name: "Reject" }));
    fireEvent.click(check.getByRole("radio", { name: "Other reason" }));
    fireEvent.click(check.getByRole("button", { name: "Reject receipt" }));
    await waitFor(() =>
      expect(check.getByRole("textbox", { name: "Reason" })).toHaveAttribute(
        "aria-invalid",
        "true",
      ),
    );
    expect(fake.patches).toEqual([]);

    fireEvent.change(check.getByRole("textbox", { name: "Reason" }), {
      target: { value: "The transfer went to another venue" },
    });
    fireEvent.click(check.getByRole("button", { name: "Reject receipt" }));

    await screen.findByRole("heading", { name: "Kamal Silva", level: 2 });
    expect(fake.patches).toEqual([
      { id: 31, body: { status: "REJECTED", rejectReason: "The transfer went to another venue" } },
    ]);
  });

  it("accept_checkedMeanwhile_keepsTheReceiptMarked_insteadOfMovingOn", async () => {
    mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 22, NEWEST)], {
      checkedMeanwhile: [31],
    });
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });

    fireEvent.click(check.getByRole("button", { name: "Accept" }));

    expect(await check.findByText("Already accepted by Chamari")).toBeInTheDocument();
    expect(check.getByRole("heading", { name: "Nimal Perera", level: 2 })).toBeInTheDocument();
    expect(check.queryByRole("button", { name: "Accept" })).toBeNull();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("decidedElsewhere_keepsTheOpenReceipt_marked_withNextReceiptInsteadOfDecisions", async () => {
    const nimals = transfer(31, 21, OLDEST);
    const fake = mockReceiptApi([nimals, transfer(32, 22, NEWEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });
    await waitFor(() => expect(fake.streams).toHaveLength(1));

    decideElsewhere(fake, nimals, "ACCEPTED");

    expect(await check.findByText("Already accepted by Chamari")).toBeInTheDocument();
    await waitFor(() => expect(waitingRows()).toHaveLength(1));
    expect(check.getByRole("heading", { name: "Nimal Perera", level: 2 })).toBeInTheDocument();
    expect(check.queryByRole("button", { name: "Accept" })).toBeNull();
    expect(check.queryByRole("button", { name: "Reject" })).toBeNull();
    fireEvent.keyDown(window, { key: "a" });
    expect(fake.patches).toEqual([]);

    fireEvent.click(check.getByRole("button", { name: "Next receipt" }));

    expect(
      await screen.findByRole("heading", { name: "Kamal Silva", level: 2 }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Already accepted by Chamari")).toBeNull();
  });

  it("decidedElsewhere_pickingAnotherFromTheList_opensIt", async () => {
    const nimals = transfer(31, 21, OLDEST);
    const fake = mockReceiptApi([nimals, transfer(32, 22, MIDDLE), transfer(33, 23, NEWEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });
    await waitFor(() => expect(fake.streams).toHaveLength(1));
    decideElsewhere(fake, nimals, "ACCEPTED");
    await check.findByText("Already accepted by Chamari");

    fireEvent.click(screen.getByRole("button", { name: "Sunil Fernando" }));

    expect(
      await screen.findByRole("heading", { name: "Sunil Fernando", level: 2 }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Already accepted by Chamari")).toBeNull();
  });

  it("narrowScreen_decidedElsewhere_backReturnsToTheList", async () => {
    onNarrowScreen();
    const nimals = transfer(31, 21, OLDEST);
    const fake = mockReceiptApi([nimals, transfer(32, 22, NEWEST)]);
    renderApp("/receipt-checks");
    fireEvent.click(await screen.findByRole("button", { name: "Nimal Perera" }));
    const check = within(await screen.findByRole("article", { name: "Transfer Receipt" }));
    await waitFor(() => expect(fake.streams.length).toBeGreaterThan(0));
    decideElsewhere(fake, nimals, "ACCEPTED");
    await check.findByText("Already accepted by Chamari");

    fireEvent.click(screen.getByRole("link", { name: "Back to the list" }));

    await waitFor(() => expect(waitingRows()).toHaveLength(1));
    expect(screen.queryByRole("article", { name: "Transfer Receipt" })).toBeNull();
  });

  it("decidedElsewhere_lastOne_nextReceiptSaysAllCaughtUp", async () => {
    const nimals = transfer(31, 21, OLDEST);
    const fake = mockReceiptApi([nimals]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });
    await waitFor(() => expect(fake.streams).toHaveLength(1));

    decideElsewhere(fake, nimals, "REJECTED");

    expect(await check.findByText("Already rejected by Chamari")).toBeInTheDocument();
    expect(check.getByText("The receipt is unclear")).toBeInTheDocument();
    fireEvent.click(check.getByRole("button", { name: "Next receipt" }));

    expect(await screen.findByRole("heading", { name: "All caught up" })).toBeInTheDocument();
  });

  it("narrowScreen_decidedElsewhere_staysOpen_namingStaffByPhone", async () => {
    onNarrowScreen();
    const kamals = transfer(32, 22, NEWEST);
    const fake = mockReceiptApi([transfer(31, 21, OLDEST), kamals]);
    renderApp("/receipt-checks");
    fireEvent.click(await screen.findByRole("button", { name: "Kamal Silva" }));
    const check = within(await screen.findByRole("article", { name: "Transfer Receipt" }));
    await check.findByRole("heading", { name: "Kamal Silva" });
    await waitFor(() => expect(fake.streams.length).toBeGreaterThan(0));

    decideElsewhere(fake, kamals, "REJECTED", "077 123 4567");

    expect(await check.findByText("Already rejected by 077 123 4567")).toBeInTheDocument();
    expect(check.getByRole("heading", { name: "Kamal Silva", level: 2 })).toBeInTheDocument();
    fireEvent.click(check.getByRole("button", { name: "Next receipt" }));

    expect(
      await screen.findByRole("heading", { name: "Nimal Perera", level: 2 }),
    ).toBeInTheDocument();
  });

  it("accept_thenPressingAgainAtOnce_doesNotDecideTheNextReceipt", async () => {
    const fake = mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 22, NEWEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });

    fireEvent.click(check.getByRole("button", { name: "Accept" }));
    await screen.findByRole("heading", { name: "Kamal Silva", level: 2 });
    const next = within(screen.getByRole("article", { name: "Transfer Receipt" }));
    fireEvent.click(next.getByRole("button", { name: "Accept" }));
    fireEvent.keyDown(window, { key: "a" });

    expect(next.getByRole("button", { name: "Accept" })).toBeDisabled();
    await waitFor(() => expect(next.getByRole("button", { name: "Accept" })).toBeEnabled(), {
      timeout: 2_000,
    });
    // By now a wrongly sent accept would have reached the API.
    expect(fake.patches).toEqual([{ id: 31, body: { status: "ACCEPTED" } }]);
    fireEvent.click(next.getByRole("button", { name: "Accept" }));
    await waitFor(() =>
      expect(fake.patches).toEqual([
        { id: 31, body: { status: "ACCEPTED" } },
        { id: 32, body: { status: "ACCEPTED" } },
      ]),
    );
  });

  it("queue_splitsEarlierDaysFromToday_earlierFirst", async () => {
    mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 22, YESTERDAY)]);
    const check = await openQueue();

    expect(await check.findByRole("heading", { name: "Kamal Silva" })).toBeInTheDocument();
    await waitFor(() =>
      expect(rowsIn("Earlier")).toEqual([expect.stringContaining("Kamal Silva")]),
    );
    expect(rowsIn("Today")).toEqual([expect.stringContaining("Nimal Perera")]);
    expect(waitingRows()[0]).toHaveTextContent("Waiting 17 h");
  });

  it("queueRow_namesWhatItPaysFor_andWhatTheAiFound", async () => {
    const reused: ReceiptReading = { ...readWell, referenceNew: false };
    mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 22, NEWEST, reused)]);
    await openQueue();

    await waitFor(() =>
      expect(waitingRows()[0]).toHaveTextContent("Court 2 · Fri 25 Dec, 19:00–20:00"),
    );
    expect(waitingRows()[0]).toHaveTextContent("LKR 2,250");
    expect(waitingRows()[0]).toHaveTextContent("Checks pass");
    expect(waitingRows()[1]).toHaveTextContent("Used before");
  });

  it("narrowScreen_showsOnlyTheList_thenOneReceipt_andBackReturns", async () => {
    onNarrowScreen();
    mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 22, NEWEST)]);
    renderApp("/receipt-checks");

    await waitFor(() => expect(waitingRows()).toHaveLength(2));
    expect(screen.queryByRole("article", { name: "Transfer Receipt" })).toBeNull();

    fireEvent.click(await screen.findByRole("button", { name: "Kamal Silva" }));
    const check = within(await screen.findByRole("article", { name: "Transfer Receipt" }));
    expect(await check.findByRole("heading", { name: "Kamal Silva" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Waiting for a check" })).toBeNull();

    fireEvent.click(screen.getByRole("link", { name: "Back to the list" }));
    await waitFor(() => expect(waitingRows()).toHaveLength(2));
    expect(screen.queryByRole("article", { name: "Transfer Receipt" })).toBeNull();
  });

  it("narrowScreen_phonesBackGesture_returnsToTheList", async () => {
    onNarrowScreen();
    mockReceiptApi([transfer(31, 21, OLDEST)]);
    const { router } = renderApp("/receipt-checks");

    fireEvent.click(await screen.findByRole("button", { name: "Nimal Perera" }));
    await screen.findByRole("article", { name: "Transfer Receipt" });

    router.history.back();
    await waitFor(() => expect(waitingRows()).toHaveLength(1));
    expect(screen.queryByRole("article", { name: "Transfer Receipt" })).toBeNull();
  });

  it("narrowScreen_accept_returnsToTheList_andSaysWhatWasDecided", async () => {
    onNarrowScreen();
    const fake = mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 22, NEWEST)]);
    renderApp("/receipt-checks");

    fireEvent.click(await screen.findByRole("button", { name: "Nimal Perera" }));
    const check = within(await screen.findByRole("article", { name: "Transfer Receipt" }));
    fireEvent.click(check.getByRole("button", { name: "Accept" }));

    await waitFor(() => expect(fake.patches).toEqual([{ id: 31, body: { status: "ACCEPTED" } }]));
    expect(await screen.findByText("Accepted")).toBeInTheDocument();
    await waitFor(() => expect(waitingRows()).toHaveLength(1));
    expect(waitingRows()[0]).toHaveTextContent("Kamal Silva");
    expect(screen.queryByRole("article", { name: "Transfer Receipt" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Back to the list" })).toBeNull();
  });

  it("queue_empty_saysNothingWaits", async () => {
    mockReceiptApi([]);
    renderApp("/receipt-checks");

    expect(await screen.findByText("No receipts waiting.")).toBeInTheDocument();
    expect(screen.queryByLabelText(/waiting$/)).toBeNull();
  });

  it("check_showsTheStateOnlyWhenItIsNotTheUsualWait", async () => {
    mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 24, NEWEST)]);
    const check = await openQueue();
    await check.findByText("Court 2");
    expect(check.queryByText("Waiting for receipt check")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Saman Kumara" }));

    await screen.findByRole("heading", { name: "Saman Kumara", level: 2 });
    const cancelled = within(screen.getByRole("article", { name: "Transfer Receipt" }));
    expect(cancelled.getByText("Cancelled")).toBeInTheDocument();
  });

  it("check_saysWhatTheAiFoundInOneLine", async () => {
    const short: ReceiptReading = { ...readWell, amount: lkr(2_000), amountMatches: false };
    mockReceiptApi([transfer(31, 21, OLDEST, short)]);
    const check = await openQueue();

    expect(check.getByText("The amount doesn't match")).toBeInTheDocument();
    expect(check.getByText("LKR 250 short")).toBeInTheDocument();
    expect(check.getByText("Amount read").nextElementSibling).toHaveTextContent("LKR 2,000");
  });

  it("reject_picksTheReasonTheAiFound_andShowsWhatTheCustomerGets", async () => {
    const short: ReceiptReading = { ...readWell, amount: lkr(2_000), amountMatches: false };
    const fake = mockReceiptApi([transfer(31, 21, OLDEST, short), transfer(32, 22, NEWEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });

    fireEvent.click(check.getByRole("button", { name: "Reject" }));

    expect(check.getByRole("radio", { name: "The amount is wrong" })).toBeChecked();
    const message = within(check.getByText("WhatsApp to Nimal").closest("figure")!);
    expect(message.getByText("The amount is wrong")).toBeInTheDocument();
    fireEvent.click(check.getByRole("button", { name: "Reject receipt" }));

    await screen.findByRole("heading", { name: "Kamal Silva", level: 2 });
    expect(fake.patches).toEqual([
      { id: 31, body: { status: "REJECTED", rejectReason: "The amount is wrong" } },
    ]);
  });

  it("reject_reusedReceipt_picksAlreadyUsed", async () => {
    const reused: ReceiptReading = { ...readWell, referenceNew: false };
    mockReceiptApi([transfer(31, 21, OLDEST, reused)]);
    const check = await openQueue();

    fireEvent.click(check.getByRole("button", { name: "Reject" }));

    expect(check.getByRole("radio", { name: "This receipt was already used" })).toBeChecked();
  });

  it("keys_aAccepts_rRejects_escapeGoesBack", async () => {
    const fake = mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 22, NEWEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });

    fireEvent.keyDown(window, { key: "r" });
    expect(check.getByRole("button", { name: "Reject receipt" })).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(check.queryByRole("button", { name: "Reject receipt" })).toBeNull();

    fireEvent.keyDown(window, { key: "a" });

    await screen.findByRole("heading", { name: "Kamal Silva", level: 2 });
    expect(fake.patches).toEqual([{ id: 31, body: { status: "ACCEPTED" } }]);
  });

  it("accept_movesOnDownTheList_notBackToTheOldest", async () => {
    const fake = mockReceiptApi([
      transfer(31, 21, OLDEST),
      transfer(32, 22, MIDDLE),
      transfer(33, 23, NEWEST),
    ]);
    await openQueue();
    fireEvent.click(await screen.findByRole("button", { name: "Kamal Silva" }));
    await screen.findByRole("heading", { name: "Kamal Silva", level: 2 });
    const check = within(screen.getByRole("article", { name: "Transfer Receipt" }));

    fireEvent.click(check.getByRole("button", { name: "Accept" }));

    expect(
      await screen.findByRole("heading", { name: "Sunil Fernando", level: 2 }),
    ).toBeInTheDocument();
    expect(fake.patches).toEqual([{ id: 32, body: { status: "ACCEPTED" } }]);
  });

  it("stepper_walksTheListBothWays", async () => {
    mockReceiptApi([transfer(31, 21, OLDEST), transfer(32, 22, NEWEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });
    expect(check.getByText("1 of 2")).toBeInTheDocument();
    expect(check.getByRole("button", { name: "Previous receipt" })).toBeDisabled();

    fireEvent.click(check.getByRole("button", { name: "Next receipt" }));
    expect(
      await screen.findByRole("heading", { name: "Kamal Silva", level: 2 }),
    ).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(
      await screen.findByRole("heading", { name: "Nimal Perera", level: 2 }),
    ).toBeInTheDocument();
  });

  it("lanes_checksPass_showsOnlyThoseThatPass_andOpensTheFirst", async () => {
    const short: ReceiptReading = { ...readWell, amountMatches: false };
    mockReceiptApi([transfer(31, 21, OLDEST, short), transfer(32, 22, NEWEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });
    const lanes = within(screen.getByRole("group", { name: "Receipts by what the AI found" }));

    fireEvent.click(lanes.getByRole("button", { name: /Checks pass/ }));

    await waitFor(() => expect(waitingRows()).toHaveLength(1));
    expect(waitingRows()[0]).toHaveTextContent("Kamal Silva");
    expect(
      await screen.findByRole("heading", { name: "Kamal Silva", level: 2 }),
    ).toBeInTheDocument();
  });

  it("queue_allChecked_saysWhatThisVisitDid", async () => {
    mockReceiptApi([transfer(31, 21, OLDEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });

    fireEvent.click(check.getByRole("button", { name: "Accept" }));

    expect(await screen.findByRole("heading", { name: "All caught up" })).toBeInTheDocument();
    expect(screen.getByText("You checked 1 receipt")).toBeInTheDocument();
    expect(screen.getByText("1 accepted")).toBeInTheDocument();
  });
});

describe("PAY-04 accept the amount really received (D-98 to D-100)", () => {
  const short: ReceiptReading = { ...readWell, amount: lkr(2_000), amountMatches: false };
  const unreadable: ReceiptReading = {
    ...readWell,
    unreadable: true,
    amount: null,
    paidOn: null,
    bank: null,
    reference: null,
    amountMatches: null,
    dateRecent: null,
    referenceNew: null,
  };

  it("acceptShort_startsWithWhatTheAiRead_andSendsIt", async () => {
    const fake = mockReceiptApi([transfer(31, 21, OLDEST, short)]);
    const check = await openQueue();
    const asked = within(await check.findByRole("radiogroup", { name: "How much was received?" }));

    expect(asked.getByRole("radio", { name: /^LKR.2,000 as read$/ })).toBeChecked();
    expect(check.getByText("LKR 2,500 left to pay at the venue")).toBeInTheDocument();
    fireEvent.click(check.getByRole("button", { name: "Accept" }));

    await waitFor(() =>
      expect(fake.patches).toEqual([{ id: 31, body: { status: "ACCEPTED", amount: lkr(2_000) } }]),
    );
  });

  it("acceptShort_pickTheAmountDue_sendsThat", async () => {
    const fake = mockReceiptApi([transfer(31, 21, OLDEST, short)]);
    const check = await openQueue();
    const asked = within(await check.findByRole("radiogroup", { name: "How much was received?" }));

    fireEvent.click(asked.getByRole("radio", { name: /^LKR.2,250 due$/ }));
    fireEvent.click(check.getByRole("button", { name: "Accept" }));

    await waitFor(() =>
      expect(fake.patches).toEqual([{ id: 31, body: { status: "ACCEPTED", amount: lkr(2_250) } }]),
    );
  });

  it("acceptUnreadable_startsWithTheAmountDue", async () => {
    mockReceiptApi([transfer(31, 21, OLDEST, unreadable)]);
    const check = await openQueue();
    const asked = within(await check.findByRole("radiogroup", { name: "How much was received?" }));

    expect(asked.getByRole("radio", { name: /^LKR.2,250 due$/ })).toBeChecked();
    expect(asked.queryByRole("radio", { name: /as read/ })).toBeNull();
  });

  it("acceptMatching_asksNothing", async () => {
    const fake = mockReceiptApi([transfer(31, 21, OLDEST)]);
    const check = await openQueue();
    await check.findByRole("heading", { name: "Nimal Perera" });

    expect(check.queryByRole("radiogroup", { name: "How much was received?" })).toBeNull();
    fireEvent.click(check.getByRole("button", { name: "Accept" }));

    await waitFor(() => expect(fake.patches).toEqual([{ id: 31, body: { status: "ACCEPTED" } }]));
  });

  it("acceptOtherAmount_overThePrice_cantBeAccepted_untilItFits", async () => {
    const fake = mockReceiptApi([transfer(31, 21, OLDEST, short)]);
    const check = await openQueue();
    const asked = within(await check.findByRole("radiogroup", { name: "How much was received?" }));

    fireEvent.click(asked.getByRole("radio", { name: "Other amount" }));
    const typed = check.getByRole("textbox", { name: "Amount received (LKR)" });
    fireEvent.change(typed, { target: { value: "4600" } });

    expect(await check.findAllByText("At most LKR 4,500, what's left of the price")).not.toEqual(
      [],
    );
    expect(check.getByRole("button", { name: "Accept" })).toBeDisabled();
    fireEvent.change(typed, { target: { value: "4500" } });
    expect(await check.findByText("Fully paid")).toBeInTheDocument();
    fireEvent.click(check.getByRole("button", { name: "Accept" }));

    await waitFor(() =>
      expect(fake.patches).toEqual([{ id: 31, body: { status: "ACCEPTED", amount: lkr(4_500) } }]),
    );
  });
});

describe("PAY-07 the queue fails to load", () => {
  it("loadFails_showsTheErrorAndTryAgain_neverAllCaughtUp", async () => {
    let down = true;
    mockApi({
      "GET /v1/me": {
        id: 1,
        phone: PHONE,
        name: "Staff",
        isPlatformAdmin: false,
        tenants: [myTenant({ id: 1, slug: "demo", name: "Demo Sports", role: "FRONT_DESK" })],
      },
      "GET /v1/payments": (request: Request) => {
        const size = Number(new URL(request.url).searchParams.get("size"));
        if (down && size > 1) return apiError(503, "tt_htt_503", "Service unavailable");
        return ok({ content: [], page: 0, size, totalElements: 25, totalPages: 25 });
      },
    });
    signInForTesting(PHONE);
    renderApp("/receipt-checks");

    expect(
      await screen.findByRole("heading", { name: "Couldn't load the receipts" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "All caught up" })).not.toBeInTheDocument();

    down = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: "All caught up" })).toBeInTheDocument();
  });
});
