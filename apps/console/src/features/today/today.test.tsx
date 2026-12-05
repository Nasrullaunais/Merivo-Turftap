import type { StaffRole } from "@turftap/contract";
import type { Booking, Membership, Payment, Resource, Venue } from "@turftap/contract/client";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";

const PHONE = "+94771234567";
// 10:20 on Wednesday 2 Dec 2026 in Colombo.
const NOW = "2026-12-02T04:50:00.000Z";

const ok = (data: unknown, status = 200) =>
  Response.json({ status, message: "success", data }, { status });
const page = (content: object[]) => ({
  content,
  page: 0,
  size: 100,
  totalElements: content.length,
  totalPages: 1,
});
const lkr = (rupees: number) => ({ amount: rupees * 100, currency: "LKR" as const });
const times = { createdAt: "2026-11-20T04:00:00.000Z", updatedAt: "2026-11-20T04:00:00.000Z" };
const everyDay = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  opens: "06:00",
  closes: "24:00",
}));

const venue = (fields: Partial<Venue> & Pick<Venue, "id" | "name">): Venue => ({
  description: null,
  address: "45 Galle Road, Colombo 03",
  phone: "+94112345678",
  timeZone: "Asia/Colombo",
  bankAccount: null,
  advancePercent: 100,
  paymentTimeLimitMinutes: 30,
  cancellationCutOffHours: 6,
  payAtVenue: false,
  seriesPaymentDaysBefore: 2,
  hasGym: false,
  repeatCheckIns: false,
  openingHours: everyDay,
  active: true,
  ...times,
  ...fields,
});
const kickOff = venue({ id: 1, name: "Kick Off Arena" });
// A gym that opens only on Thursdays, so it is closed "today".
const peak = venue({
  id: 3,
  name: "Peak Fitness",
  hasGym: true,
  openingHours: [{ weekday: 4, opens: "06:00", closes: "22:00" }],
});

const resource = (fields: Partial<Resource> & Pick<Resource, "id" | "name">): Resource => ({
  venueId: 1,
  type: "FUTSAL_COURT",
  slotMinutes: 60,
  startIntervalMinutes: 30,
  longestOnlineMinutes: 180,
  price: lkr(4_500),
  active: true,
  ...times,
  ...fields,
});
const court1 = resource({ id: 11, name: "Futsal Court 1" });
const court2 = resource({ id: 12, name: "Futsal Court 2" });
const table = resource({ id: 31, venueId: 3, name: "Table Tennis 1", type: "TABLE_TENNIS_TABLE" });

const booking = (fields: Partial<Booking> & Pick<Booking, "id" | "startsAt" | "endsAt">) =>
  ({
    venueId: 1,
    resourceId: 11,
    customerId: fields.id,
    customerName: "Saman Perera",
    customerPhone: "+94770001111",
    repeatSeriesId: null,
    status: "CONFIRMED",
    channel: "CONSOLE",
    price: lkr(4_500),
    amountDue: lkr(0),
    paid: lkr(4_500),
    balance: lkr(0),
    expiresAt: null,
    cancellationCutOffHours: 6,
    cancelReason: null,
    bankAccount: null,
    ...times,
    ...fields,
  }) as Booking;

// Court 1: Saman plays 10:00–11:00 and still owes; Nimali is next at 12:00, not paid yet.
const saman = booking({
  id: 101,
  startsAt: "2026-12-02T04:30:00.000Z",
  endsAt: "2026-12-02T05:30:00.000Z",
  paid: lkr(2_250),
  balance: lkr(2_250),
});
const nimali = booking({
  id: 102,
  customerName: "Nimali Silva",
  startsAt: "2026-12-02T06:30:00.000Z",
  endsAt: "2026-12-02T07:30:00.000Z",
  status: "AWAITING_PAYMENT",
  paid: lkr(0),
  balance: lkr(4_500),
});
// Court 2 is free until Kasun at 11:00; Ruwan owes for 18:00; Tharindu's receipt waits.
const kasun = booking({
  id: 103,
  resourceId: 12,
  customerName: "Kasun Jayawardena",
  startsAt: "2026-12-02T05:30:00.000Z",
  endsAt: "2026-12-02T06:30:00.000Z",
});
const ruwan = booking({
  id: 104,
  resourceId: 12,
  customerName: "Ruwan Fernando",
  startsAt: "2026-12-02T12:30:00.000Z",
  endsAt: "2026-12-02T13:30:00.000Z",
  paid: lkr(0),
  balance: lkr(4_500),
});
const tharindu = booking({
  id: 105,
  resourceId: 12,
  customerName: "Tharindu Bandara",
  startsAt: "2026-12-02T13:30:00.000Z",
  endsAt: "2026-12-02T14:30:00.000Z",
  status: "AWAITING_CHECK",
  paid: lkr(0),
  balance: lkr(4_500),
});
// The gym's table, first booked on Thursday at 07:00.
const dilani = booking({
  id: 106,
  venueId: 3,
  resourceId: 31,
  customerName: "Dilani Perera",
  startsAt: "2026-12-03T01:30:00.000Z",
  endsAt: "2026-12-03T02:30:00.000Z",
});

const receipt: Payment = {
  id: 501,
  bookingId: 105,
  membershipId: null,
  venueId: 1,
  kind: "TRANSFER",
  status: "PENDING_CHECK",
  amount: lkr(4_500),
  note: null,
  rejectReason: null,
  receiptUrl: null,
  receiptReading: null,
  createdBy: null,
  decidedAt: null,
  decidedBy: null,
  decidedByName: null,
  createdAt: "2026-12-02T04:20:00.000Z",
  updatedAt: "2026-12-02T04:20:00.000Z",
};

const membership = (fields: Partial<Membership> & Pick<Membership, "id">): Membership => ({
  venueId: 3,
  planId: 21,
  planName: "Gym monthly",
  customerId: fields.id,
  customerName: "Amaya Silva",
  customerPhone: "+94770002222",
  startsOn: "2026-11-25",
  endsOn: "2026-12-24",
  status: "ACTIVE",
  channel: "CONSOLE",
  price: lkr(6_000),
  amountDue: lkr(0),
  paid: lkr(0),
  balance: lkr(6_000),
  expiresAt: null,
  cancelReason: null,
  bankAccount: null,
  ...times,
  ...fields,
});
const amaya = membership({ id: 61 });
const paidUp = membership({
  id: 62,
  customerName: "Kasun Jayawardena",
  paid: lkr(6_000),
  balance: lkr(0),
});

// This week so far LKR 60,000 against LKR 40,000 on the same days last week (Thursday's left out).
const week = [
  { measure: "moneyTaken", period: "2026-11-23", amount: lkr(20_000) },
  { measure: "moneyTaken", period: "2026-11-24", amount: lkr(10_000) },
  { measure: "moneyTaken", period: "2026-11-25", amount: lkr(10_000) },
  { measure: "moneyTaken", period: "2026-11-26", amount: lkr(90_000) },
  { measure: "moneyTaken", period: "2026-11-30", amount: lkr(10_000) },
  { measure: "moneyTaken", period: "2026-12-01", amount: lkr(20_000) },
  { measure: "moneyTaken", period: "2026-12-02", amount: lkr(30_000) },
  { measure: "fill", period: "2026-11-30", sellableMinutes: 1080, heldMinutes: 216 },
  { measure: "fill", period: "2026-12-02", sellableMinutes: 1080, heldMinutes: 108 },
  {
    measure: "memberships",
    period: "2026-11-25",
    active: 16,
    endingSoon: 0,
    started: 0,
    renewed: 0,
  },
  {
    measure: "memberships",
    period: "2026-12-02",
    active: 12,
    endingSoon: 1,
    started: 1,
    renewed: 0,
  },
];

// This week so far: 6 held from the Customer Portal (the expired ones don't count), 4 from the desk.
const byChannel = [
  { measure: "bookings", channel: "PORTAL", status: "CONFIRMED", count: 4 },
  { measure: "bookings", channel: "PORTAL", status: "AWAITING_PAYMENT", count: 2 },
  { measure: "bookings", channel: "PORTAL", status: "EXPIRED", count: 3 },
  { measure: "bookings", channel: "CONSOLE", status: "CONFIRMED", count: 3 },
  { measure: "bookings", channel: "CONSOLE", status: "AWAITING_CHECK", count: 1 },
  { measure: "bookings", channel: "CONSOLE", status: "CANCELLED", count: 5 },
];

type Setup = {
  role?: StaffRole;
  venues?: Venue[];
  bookings?: Booking[];
  receipts?: Payment[];
  memberships?: Membership[];
  channelRows?: object[];
};

/** The API as Today asks it: lists filtered the way the real endpoints filter them. */
function mockTodayApi({
  role = "OWNER",
  venues = [kickOff, peak],
  bookings = [saman, nimali, kasun, ruwan, tharindu, dilani],
  receipts = [receipt],
  memberships = [amaya, paidUp],
  channelRows = byChannel,
}: Setup = {}) {
  // Copies, so the cash one test takes doesn't carry over to the next.
  bookings = structuredClone(bookings);
  memberships = structuredClone(memberships);
  const fake = { summaries: 0, cash: [] as unknown[] };
  const bookingById = (request: Request) => {
    const id = Number(new URL(request.url).pathname.split("/").at(-1));
    return ok(bookings.find((each) => each.id === id));
  };
  mockApi({
    "GET /v1/me": {
      id: 1,
      phone: PHONE,
      name: "Staff",
      isPlatformAdmin: false,
      tenants: [myTenant({ id: 1, slug: "demo", name: "Demo Sports", role })],
    },
    "GET /v1/events": () => new Response(new ReadableStream(), { status: 200 }),
    "GET /v1/venues": page(venues),
    "GET /v1/resources": page([court1, court2, table]),
    "GET /v1/closed-dates": page([]),
    "GET /v1/blocked-times": page([]),
    "GET /v1/history": page([]),
    "GET /v1/membership-plans": page([]),
    "GET /v1/check-ins": { ...page([]), totalElements: 7 },
    "GET /v1/bookings": (request: Request) => {
      const query = new URL(request.url).searchParams;
      const from = Date.parse(query.get("from")!);
      const to = Date.parse(query.get("to")!);
      return ok(
        page(
          bookings.filter(
            (each) =>
              String(each.venueId) === query.get("venueId") &&
              Date.parse(each.endsAt) > from &&
              Date.parse(each.startsAt) < to,
          ),
        ),
      );
    },
    "GET /v1/bookings/101": bookingById,
    "GET /v1/bookings/105": bookingById,
    "GET /v1/payments": (request: Request) => {
      const query = new URL(request.url).searchParams;
      return ok(page(query.get("status") === "PENDING_CHECK" ? receipts : []));
    },
    "POST /v1/payments": async (request: Request) => {
      const body = (await request.json()) as { bookingId?: number; membershipId?: number };
      fake.cash.push(body);
      const paid = bookings.find((each) => each.id === body.bookingId);
      if (paid) Object.assign(paid, { paid: paid.price, balance: lkr(0) });
      const member = memberships.find((each) => each.id === body.membershipId);
      if (member) Object.assign(member, { paid: member.price, balance: lkr(0) });
      return ok({ ...receipt, id: 900, kind: "CASH", status: "ACCEPTED" }, 201);
    },
    "GET /v1/memberships": (request: Request) => {
      const status = new URL(request.url).searchParams.get("status");
      return ok(page(memberships.filter((each) => !status || each.status === status)));
    },
    "GET /v1/memberships/61": () => ok(memberships.find((each) => each.id === 61)),
    "GET /v1/summaries": (request: Request) => {
      fake.summaries++;
      const query = new URL(request.url).searchParams;
      if (query.get("measures") !== "bookings") return ok(page(week));
      // Any other period or grouping would count something else, so it gets nothing here.
      const thisWeekSoFar = query.get("from") === "2026-11-30" && query.get("to") === "2026-12-02";
      const grouped = query.get("groupBy")?.split(",").sort().join(",") === "channel,status";
      return ok(page(thisWeekSoFar && grouped ? channelRows : []));
    },
  });
  signInForTesting(PHONE);
  return fake;
}

const region = (name: string) => screen.findByRole("region", { name });
const card = (name: string) => screen.findByRole("article", { name });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("TOD-01 Needs you", () => {
  it("needsYou_listsReceiptsBalancesAndMembershipsOwed_butNotUnpaidBookings", async () => {
    mockTodayApi();
    renderApp("/");

    const receipts = within(await region("Receipts to check"));
    expect(await receipts.findByText("Tharindu Bandara")).toBeInTheDocument();
    expect(receipts.getByText("Waiting 30 min")).toBeInTheDocument();
    expect(receipts.getByText("LKR 4,500")).toBeInTheDocument();

    const balances = within(await region("Balances to collect today"));
    const names = balances.getAllByRole("button").map((row) => row.textContent);
    expect(names).toEqual(["Saman Perera", "Ruwan Fernando"]);
    expect(balances.getByText("LKR 2,250")).toBeInTheDocument();
    expect(balances.queryByText("Nimali Silva")).toBeNull();

    const owed = within(await region("Memberships with money owed"));
    expect(owed.getByText("Amaya Silva")).toBeInTheDocument();
    expect(owed.queryByText("Kasun Jayawardena")).toBeNull();
  });

  it("greeting_countsEverythingWaitingInNeedsYou", async () => {
    mockTodayApi();
    renderApp("/");

    const greeting = await screen.findByRole("region", {
      name: /^Good (morning|afternoon|evening)/,
    });
    expect(await within(greeting).findByText("4 things need you")).toBeInTheDocument();
  });

  it("nothingWaiting_showsAllClear", async () => {
    mockTodayApi({ bookings: [kasun], receipts: [], memberships: [paidUp] });
    renderApp("/");

    expect(await screen.findByText("All clear")).toBeInTheDocument();
    expect(screen.queryByText(/need(s)? you$/)).toBeNull();
    expect(screen.queryByRole("region", { name: "Receipts to check" })).toBeNull();
    expect(screen.queryByRole("region", { name: "Balances to collect today" })).toBeNull();
  });

  it("balance_opensTheBookingWithRecordCashReady_andTheRowLeavesOncePaid", async () => {
    const fake = mockTodayApi();
    renderApp("/");

    const balances = within(await region("Balances to collect today"));
    fireEvent.click(balances.getByRole("button", { name: "Saman Perera" }));
    // Checked by text, as the open window hides the page behind it from screen readers.
    const dialog = within(await screen.findByRole("dialog", { name: "Saman Perera" }));
    expect(dialog.getByRole("button", { name: "Record cash", expanded: true })).toBeInTheDocument();
    expect(dialog.getByRole("spinbutton", { name: "Amount (LKR)" })).toHaveValue(2250);
    fireEvent.click(dialog.getAllByRole("button", { name: "Record cash" }).at(-1)!);

    await waitFor(() => expect(balances.queryByText("Saman Perera")).toBeNull());
    expect(balances.getByText("Ruwan Fernando")).toBeInTheDocument();
    expect(fake.cash).toEqual([{ bookingId: 101, kind: "CASH", amount: lkr(2_250), note: null }]);
  });

  it("membership_opensItWithTakeCashReady", async () => {
    mockTodayApi();
    renderApp("/");

    const owed = within(await region("Memberships with money owed"));
    fireEvent.click(owed.getByRole("button", { name: "Amaya Silva" }));
    const dialog = within(await screen.findByRole("dialog", { name: "Amaya Silva" }));
    expect(dialog.getByRole("button", { name: "Take cash", expanded: true })).toBeInTheDocument();
    expect(dialog.getByRole("spinbutton", { name: "Amount (LKR)" })).toHaveValue(6000);
  });
});

describe("TOD-02 shortcuts", () => {
  it("shortcuts_walkInOpensOverToday_andCheckInShowsWithAGym", async () => {
    mockTodayApi();
    renderApp("/");

    const shortcuts = within(await screen.findByRole("navigation", { name: "Shortcuts" }));
    expect(await shortcuts.findByRole("link", { name: /Check in/ })).toHaveAttribute(
      "href",
      "/check-ins",
    );
    fireEvent.click(shortcuts.getByRole("button", { name: /Walk-in booking/ }));
    expect(await screen.findByRole("dialog", { name: "Walk-in booking" })).toBeInTheDocument();
  });

  it("withoutAGym_thereIsNoCheckInShortcut", async () => {
    mockTodayApi({ venues: [kickOff] });
    renderApp("/");
    await card("Futsal Court 1");

    const shortcuts = within(await screen.findByRole("navigation", { name: "Shortcuts" }));
    expect(shortcuts.getByRole("button", { name: /Walk-in booking/ })).toBeInTheDocument();
    expect(shortcuts.queryByRole("link", { name: /Check in/ })).toBeNull();
  });
});

describe("TOD-03 Now and next", () => {
  it("openVenue_showsWhoIsPlayingTimeLeftAndWhoIsNext", async () => {
    mockTodayApi();
    renderApp("/");

    const first = within(await card("Futsal Court 1"));
    expect(first.getByText("Saman Perera")).toBeInTheDocument();
    expect(first.getByText("40 min left")).toBeInTheDocument();
    expect(first.getByText("Balance LKR 2,250")).toBeInTheDocument();
    expect(first.getByText("Nimali Silva")).toBeInTheDocument();
    expect(first.getByText("Waiting for payment")).toBeInTheDocument();

    const second = within(await card("Futsal Court 2"));
    expect(second.getByText("Free until 11:00")).toBeInTheDocument();
    expect(second.getByText("Kasun Jayawardena")).toBeInTheDocument();
    expect(second.getByText("in 40 min")).toBeInTheDocument();
  });

  it("eachCard_drawsItsDaysBookingsOnATimeline", async () => {
    mockTodayApi();
    renderApp("/");

    const first = within(await card("Futsal Court 1"));
    expect(first.getByRole("img", { name: "2 bookings that day" })).toBeInTheDocument();
    const second = within(await card("Futsal Court 2"));
    expect(second.getByRole("img", { name: "3 bookings that day" })).toBeInTheDocument();
    const closed = within(await card("Table Tennis 1"));
    expect(closed.getByRole("img", { name: "1 booking that day" })).toBeInTheDocument();
  });

  it("closedVenue_saysWhenItOpens_andShowsTheNextOpenDaysFirstBooking", async () => {
    mockTodayApi();
    renderApp("/");

    const closed = within(await card("Table Tennis 1"));
    expect(closed.getByText("Opens Thu 06:00")).toBeInTheDocument();
    expect(closed.getByText("Dilani Perera")).toBeInTheDocument();
    expect(closed.getByText("Thu 07:00")).toBeInTheDocument();
  });

  // A free card starting a walk-in is tested with the quick walk-in (walk-ins/quickWalkIn.test.tsx).
});

describe("TOD-04 numbers by role", () => {
  it("owner_seesTodaysNumbersAndThisWeekAgainstTheSameDaysLastWeek", async () => {
    mockTodayApi();
    renderApp("/");

    const today = within(await region("Today so far"));
    expect(await today.findByText("10%")).toBeInTheDocument();
    expect(await today.findByText("5")).toBeInTheDocument();
    expect(await today.findByText("7")).toBeInTheDocument();

    const money = within(await card("Money taken"));
    expect(await money.findByText("LKR 60,000")).toBeInTheDocument();
    expect(money.getByText("Up 50% on the same days last week")).toBeInTheDocument();
    const members = within(await card("Active memberships"));
    expect(await members.findByText("12")).toBeInTheDocument();
    expect(members.getByText("Down 25% on the same days last week")).toBeInTheDocument();
    expect(await within(await card("How full")).findByText("15%")).toBeInTheDocument();
  });

  it("frontDesk_seesNoMoneyOrWeekNumbers_andNeverAsksForSummaries", async () => {
    const fake = mockTodayApi({ role: "FRONT_DESK" });
    renderApp("/");

    const today = within(await region("Today so far"));
    expect(await today.findByText("5")).toBeInTheDocument();
    expect(today.queryByText("Full")).toBeNull();
    expect(screen.queryByRole("region", { name: "This week" })).toBeNull();
    expect(screen.queryByText("Money taken")).toBeNull();
    expect(screen.queryByText("Where bookings came from")).toBeNull();
    await card("Futsal Court 1");
    expect(fake.summaries).toBe(0);
  });
});

describe("SUM-05 where bookings came from", () => {
  /** Each Channel's row as its name, count and share of the bar. */
  const rowsOf = (tile: HTMLElement) =>
    within(tile)
      .getAllByRole("listitem")
      .map((row) => ({
        text: row.textContent,
        share: within(row).getByRole("meter").getAttribute("aria-valuenow"),
      }));

  it("owner_seesEachChannelsHeldBookingsThisWeekAndItsShare", async () => {
    mockTodayApi();
    renderApp("/");

    const tile = await card("Where bookings came from");
    await waitFor(() =>
      expect(rowsOf(tile)).toEqual([
        { text: "Customer Portal6", share: "60" },
        { text: "Assistant0", share: "0" },
        { text: "Staff Console4", share: "40" },
      ]),
    );
  });

  it("noBookingsYet_listsEveryChannelAtZero", async () => {
    mockTodayApi({ channelRows: [] });
    renderApp("/");

    const tile = await card("Where bookings came from");
    await waitFor(() =>
      expect(rowsOf(tile)).toEqual([
        { text: "Customer Portal0", share: "0" },
        { text: "Assistant0", share: "0" },
        { text: "Staff Console0", share: "0" },
      ]),
    );
  });

  it("manager_seesItToo", async () => {
    mockTodayApi({ role: "MANAGER" });
    renderApp("/");

    expect(await card("Where bookings came from")).toBeInTheDocument();
  });
});

describe("Today's venue pills", () => {
  it("pickingAVenue_narrowsTodayToIt_andIsRemembered", async () => {
    mockTodayApi();
    renderApp("/");

    fireEvent.click(await screen.findByRole("radio", { name: "Kick Off Arena" }));
    await waitFor(() =>
      expect(screen.queryByRole("article", { name: "Table Tennis 1" })).toBeNull(),
    );
    expect(screen.getByRole("article", { name: "Futsal Court 1" })).toBeInTheDocument();

    cleanup();
    mockTodayApi();
    renderApp("/");
    expect(await screen.findByRole("radio", { name: "Kick Off Arena" })).toBeChecked();
    expect(await card("Futsal Court 1")).toBeInTheDocument();
    expect(screen.queryByRole("article", { name: "Table Tennis 1" })).toBeNull();
  });
});
