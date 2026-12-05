import type { Booking, Resource, Venue } from "@turftap/contract/client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";

const PHONE = "+94771234567";
// 10:20 on Wednesday 2 Dec 2026 in Colombo; the tests run in a New York browser.
const NOW = "2026-12-02T04:50:00.000Z";
const MIDNIGHT_IN_COLOMBO = Date.parse("2026-12-01T18:30:00.000Z");
const MINUTE_MS = 60_000;

const ok = (data: unknown, status = 200) =>
  Response.json({ status, message: "success", data }, { status });
const page = (content: object[], number = 0, size = 100) => ({
  content: content.slice(number * size, (number + 1) * size),
  page: number,
  size,
  totalElements: content.length,
  totalPages: Math.max(1, Math.ceil(content.length / size)),
});
const lkr = (rupees: number) => ({ amount: rupees * 100, currency: "LKR" as const });
const times = { createdAt: "2026-11-20T04:00:00.000Z", updatedAt: "2026-11-20T04:00:00.000Z" };
/** "11:00" today on the Colombo clock, as the API sends it. */
const at = (time: string) => {
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(MIDNIGHT_IN_COLOMBO + (hours! * 60 + minutes!) * MINUTE_MS).toISOString();
};

const arena = (closes = "24:00"): Venue => ({
  id: 1,
  name: "Kick Off Arena",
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
  openingHours: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({ weekday, opens: "06:00", closes })),
  active: true,
  ...times,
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
const table = resource({
  id: 31,
  name: "Table 1",
  type: "TABLE_TENNIS_TABLE",
  slotMinutes: 30,
  price: lkr(1_000),
});

const booking = (fields: Partial<Booking> & Pick<Booking, "id" | "resourceId">): Booking =>
  ({
    venueId: 1,
    customerId: fields.id,
    customerName: "Saman Perera",
    customerPhone: "+94770001111",
    repeatSeriesId: null,
    status: "CONFIRMED",
    source: "WALK_IN",
    price: lkr(4_500),
    amountDue: lkr(0),
    paid: lkr(4_500),
    balance: lkr(0),
    expiresAt: null,
    cancellationCutOffHours: 6,
    cancelReason: null,
    bankAccount: null,
    startsAt: at("10:00"),
    endsAt: at("11:00"),
    ...times,
    ...fields,
  }) as Booking;
// Court 1: Saman plays 10:00–11:00 and Ruwan 12:00–13:00. Court 2: Kasun 11:00–12:00.
const saman = booking({ id: 101, resourceId: 11 });
const ruwan = booking({
  id: 102,
  resourceId: 11,
  customerName: "Ruwan Fernando",
  startsAt: at("12:00"),
  endsAt: at("13:00"),
});
const kasun = booking({
  id: 103,
  resourceId: 12,
  customerName: "Kasun Jayawardena",
  startsAt: at("11:00"),
  endsAt: at("12:00"),
});
const nimal = { id: 7, phone: "+94770001111", name: "Nimal Perera", ...times };

type Setup = { venue?: Venue; resources?: Resource[] };

/**
 * Today's API, with free times worked out as `GET /v1/availability` does (T49): starts every
 * Start Interval from opening, `slots` of each resource's own length, not past and not taken.
 */
function mockQuickWalkInApi({ venue = arena(), resources = [court1, court2, table] }: Setup = {}) {
  const bookings = [saman, ruwan, kasun];
  const created: unknown[] = [];
  const availability = (request: Request) => {
    const query = new URL(request.url).searchParams;
    const number = (name: string) => (query.has(name) ? Number(query.get(name)) : undefined);
    // Only today has bookings; another day is the same opening hours with nothing taken.
    const midnight = Date.parse(`${query.get("date") ?? "2026-12-02"}T00:00:00+05:30`);
    const [opens, closes] = [venue.openingHours[0]!.opens, venue.openingHours[0]!.closes].map(
      (time) => (Date.parse(at(time)) - MIDNIGHT_IN_COLOMBO) / MINUTE_MS,
    );
    const slots = resources
      .filter(
        (each) =>
          (number("resourceId") ?? each.id) === each.id &&
          (number("venueId") ?? each.venueId) === each.venueId &&
          (query.get("type") ?? each.type) === each.type,
      )
      .flatMap((each) => {
        const length = (number("slots") ?? 1) * each.slotMinutes;
        const starts: number[] = [];
        for (let start = opens!; start + length <= closes!; start += each.startIntervalMinutes)
          starts.push(start);
        return starts.map((start) => {
          const startsAt = midnight + start * MINUTE_MS;
          const endsAt = startsAt + length * MINUTE_MS;
          const taken = bookings.some(
            (held) =>
              held.resourceId === each.id &&
              Date.parse(held.startsAt) < endsAt &&
              Date.parse(held.endsAt) > startsAt,
          );
          return {
            resourceId: each.id,
            startsAt: new Date(startsAt).toISOString(),
            endsAt: new Date(endsAt).toISOString(),
            price: { ...each.price, amount: (each.price.amount * length) / each.slotMinutes },
            free: !taken && startsAt > Date.parse(NOW),
          };
        });
      })
      .filter((slot) => query.get("free") !== "true" || slot.free)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.resourceId - b.resourceId);
    return ok(page(slots, number("page") ?? 0, number("size") ?? 20));
  };

  mockApi({
    "GET /v1/me": {
      id: 1,
      phone: PHONE,
      name: "Desk",
      isPlatformAdmin: false,
      tenants: [myTenant({ id: 1, slug: "demo", name: "Demo Sports", role: "FRONT_DESK" })],
    },
    "GET /v1/events": () => new Response(new ReadableStream(), { status: 200 }),
    "GET /v1/venues": page([venue]),
    "GET /v1/resources": page(resources),
    "GET /v1/closed-dates": page([]),
    "GET /v1/blocked-times": page([]),
    "GET /v1/payments": page([]),
    "GET /v1/memberships": page([]),
    "GET /v1/membership-plans": page([]),
    "GET /v1/bookings": () => ok(page(bookings)),
    "GET /v1/availability": availability,
    "GET /v1/customers": (request: Request) => {
      const phone = new URL(request.url).searchParams.get("phone");
      return ok(page(phone === nimal.phone ? [nimal] : []));
    },
    "POST /v1/bookings": async (request: Request) => {
      const body = (await request.json()) as {
        resourceId: number;
        startsAt: string;
        slots: number;
        walkIn: { customerName: string };
      };
      created.push(body);
      const length = resources.find((each) => each.id === body.resourceId)!.slotMinutes;
      const made = booking({
        id: 200,
        resourceId: body.resourceId,
        customerName: body.walkIn.customerName,
        startsAt: body.startsAt,
        endsAt: new Date(Date.parse(body.startsAt) + body.slots * length * MINUTE_MS).toISOString(),
      });
      bookings.push(made);
      return ok(made, 201);
    },
  });
  signInForTesting(PHONE);
  return created;
}

async function openWalkIn() {
  renderApp("/");
  const shortcuts = within(await screen.findByRole("navigation", { name: "Shortcuts" }));
  fireEvent.click(shortcuts.getByRole("button", { name: /Walk-in booking/ }));
  return within(await screen.findByRole("dialog", { name: "Walk-in booking" }));
}

const question = (window: ReturnType<typeof within>, name: string) =>
  window.findByRole("heading", { name });
const answers = (window: ReturnType<typeof within>) =>
  within(window.getByRole("list", { name: "Booking so far" }))
    .getAllByRole("button")
    .map((answer) => answer.textContent);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("TOD-02 quick walk-in", () => {
  it("fullBooking_asksTypeLengthTimeCustomerPayment_andTheBookingLandsOnToday", async () => {
    const created = mockQuickWalkInApi();
    const window = await openWalkIn();

    await question(window, "Type");
    fireEvent.click(window.getByRole("button", { name: "Futsal court" }));
    await question(window, "How long");
    fireEvent.click(window.getByRole("button", { name: "1 hour" }));
    await question(window, "When");
    fireEvent.click(await window.findByRole("button", { name: "11:00 Futsal Court 1" }));

    await question(window, "Who");
    expect(answers(window)).toEqual([
      "Change Futsal court",
      "Change 1 hour",
      "Change 11:00 Futsal Court 1",
    ]);
    fireEvent.change(window.getByRole("textbox", { name: "Phone or name" }), {
      target: { value: "077 000 1111" },
    });
    expect(await window.findByText("Nimal Perera")).toBeInTheDocument();
    fireEvent.click(window.getByRole("button", { name: "Next" }));

    await question(window, "Payment");
    expect(window.getByText("Wed 2 Dec, 11:00–12:00")).toBeInTheDocument();
    expect(window.getByText("Price").nextElementSibling).toHaveTextContent("LKR 4,500");
    fireEvent.click(window.getByRole("radio", { name: "Paid in cash" }));
    expect(window.getByText("Balance").nextElementSibling).toHaveTextContent("LKR 0");
    fireEvent.click(window.getByRole("button", { name: "Book" }));

    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(created).toEqual([
      {
        resourceId: 11,
        startsAt: at("11:00"),
        slots: 1,
        walkIn: { customerName: "Nimal Perera", customerPhone: "+94770001111", payment: "CASH" },
      },
    ]);
    const card = within(await screen.findByRole("article", { name: "Futsal Court 1" }));
    expect(await card.findByText("Nimal Perera")).toBeInTheDocument();
  });

  it("freeCard_startsAtTheCustomer_withItsResourceAndSoonestTimePicked", async () => {
    mockQuickWalkInApi();
    renderApp("/");

    const court = within(await screen.findByRole("article", { name: "Futsal Court 2" }));
    fireEvent.click(court.getByRole("button", { name: /Free until 11:00/ }));
    const window = within(await screen.findByRole("dialog", { name: "Walk-in booking" }));

    await question(window, "Who");
    expect(window.getByRole("textbox", { name: "Phone or name" })).toBeInTheDocument();
    // An hour from 10:30 would run into Kasun at 11:00, so Court 2's soonest is 12:00.
    expect(answers(window)).toEqual([
      "Change Futsal court",
      "Change 1 hour",
      "Change 12:00 Futsal Court 2",
    ]);
  });

  it("changingTheLength_refreshesTheTimes", async () => {
    mockQuickWalkInApi({ resources: [court1, court2] });
    const window = await openWalkIn();

    fireEvent.click(await window.findByRole("button", { name: "1 hour" }));
    expect(await window.findByRole("button", { name: "11:00 Futsal Court 1" })).toBeInTheDocument();

    fireEvent.click(window.getByRole("button", { name: "Change 1 hour" }));
    await question(window, "How long");
    fireEvent.click(window.getByRole("button", { name: "2 hours" }));

    await question(window, "When");
    const first = await window.findByRole("button", { name: "12:00 Futsal Court 2" });
    expect(first).toBeInTheDocument();
    // Two hours from 11:00 on Court 1 would run into Ruwan at 12:00.
    expect(window.queryByRole("button", { name: "11:00 Futsal Court 1" })).toBeNull();
    expect(answers(window)).toEqual(["Change 2 hours"]);
  });

  it("nothingFreeForThatLength_saysSo_andOffersAShorterOne", async () => {
    mockQuickWalkInApi({ venue: arena("12:00"), resources: [court1, court2] });
    const window = await openWalkIn();

    fireEvent.click(await window.findByRole("button", { name: "2 hours" }));

    expect(await window.findByText("Nothing free today for 2 hours")).toBeInTheDocument();
    const shorter = within(window.getByRole("group", { name: "Shorter" }));
    fireEvent.click(shorter.getByRole("button", { name: "1 hour" }));

    expect(await window.findByRole("button", { name: "11:00 Futsal Court 1" })).toBeInTheDocument();
    expect(answers(window)).toEqual(["Change 1 hour"]);
  });

  it("anotherDay_isPickedFromTheTimes_andItsMorningIsFree", async () => {
    mockQuickWalkInApi({ resources: [court1, court2] });
    const window = await openWalkIn();

    fireEvent.click(await window.findByRole("button", { name: "1 hour" }));
    await window.findByRole("button", { name: "11:00 Futsal Court 1" });
    // Today it is 10:20, so 06:00 has gone.
    expect(window.queryByRole("button", { name: "06:00 Futsal Court 1" })).toBeNull();
    fireEvent.click(window.getByRole("button", { name: "Another day" }));

    await question(window, "Which day");
    expect(window.getByRole("button", { name: "Today, Wed 2 Dec" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(window.getByRole("button", { name: "Fri 4 Dec" }));

    await question(window, "When");
    expect(await window.findByRole("button", { name: "06:00 Futsal Court 1" })).toBeInTheDocument();
    expect(answers(window)).toEqual(["Change 1 hour", "Change Fri 4 Dec"]);
  });

  it("recentCustomer_answersWhoWithOnePress", async () => {
    mockQuickWalkInApi({ resources: [court1, court2] });
    const window = await openWalkIn();

    fireEvent.click(await window.findByRole("button", { name: "1 hour" }));
    fireEvent.click(await window.findByRole("button", { name: "11:00 Futsal Court 1" }));
    await question(window, "Who");
    const recent = within(await window.findByRole("group", { name: "Recent customers" }));
    fireEvent.click(recent.getByRole("button", { name: "Kasun Jayawardena" }));

    await question(window, "Payment");
    expect(answers(window).at(-1)).toBe("Change Kasun Jayawardena");
  });

  it("oneTypeOnShow_skipsTheTypeQuestion", async () => {
    mockQuickWalkInApi({ resources: [court1, court2] });
    const window = await openWalkIn();

    expect(await question(window, "How long")).toBeInTheDocument();
    expect(window.queryByRole("heading", { name: "Type" })).toBeNull();
    const lengths = ["1 hour", "2 hours", "3 hours"];
    for (const length of lengths)
      expect(window.getByRole("button", { name: length })).toBeInTheDocument();
    expect(window.queryByRole("button", { name: "1½ hours" })).toBeNull();
  });
});
