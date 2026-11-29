import type { StaffRole } from "@turftap/contract";
import type { HistoryEntry } from "@turftap/contract/client";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";

const PHONE = "+94771234567";
// 08:30 on Wednesday 20 Jan 2027 in Colombo; still 19 Jan in the tests' New York.
const NOW = "2027-01-20T03:00:00.000Z";
const PAGE_SIZE = 30;

const ok = (data: unknown) => Response.json({ status: 200, message: "success", data });
const page = (content: object[], at = 0, total = content.length) => ({
  content,
  page: at,
  size: PAGE_SIZE,
  totalElements: total,
  totalPages: Math.ceil(total / PAGE_SIZE),
});
const times = { createdAt: "2027-01-01T04:00:00.000Z", updatedAt: "2027-01-01T04:00:00.000Z" };
const venue = (id: number, name: string) => ({
  id,
  name,
  description: null,
  address: "12 Galle Road, Colombo 03",
  phone: "+94112345678",
  timeZone: "Asia/Colombo",
  bankAccount: null,
  advancePercent: 100,
  paymentTimeLimitMinutes: 30,
  cancellationCutOffHours: 6,
  payAtVenue: false,
  seriesPaymentDaysBefore: 2,
  hasGym: false,
  openingHours: [],
  active: true,
  ...times,
});
const ruwan = {
  id: 7,
  userId: 70,
  phone: "+94770007777",
  name: "Ruwan",
  role: "MANAGER",
  allVenues: true,
  venueIds: [],
  ...times,
};

const entry = (fields: Partial<HistoryEntry> & Pick<HistoryEntry, "id">): HistoryEntry => ({
  subjectType: "booking",
  subjectId: 42,
  venueId: 3,
  action: "booking.created",
  changes: {},
  reason: null,
  actorType: "staff",
  actorName: "Ruwan",
  createdAt: "2027-01-20T02:00:00.000Z",
  ...fields,
});

// 06:00 on 20 Jan in Colombo, which is still the evening of 19 Jan in New York.
const cancelled = entry({
  id: 3,
  action: "booking.cancelled",
  changes: { status: ["CONFIRMED", "CANCELLED"] },
  reason: "Rain",
  createdAt: "2027-01-20T00:30:00.000Z",
});
const renamed = entry({
  id: 2,
  subjectType: "venue",
  subjectId: 3,
  action: "venue.updated",
  changes: { name: ["Arena", "Kick Off Arena"], openingHours: [[], []] },
  createdAt: "2027-01-19T10:00:00.000Z",
});
const staffAdded = entry({
  id: 1,
  subjectType: "staff",
  subjectId: 8,
  venueId: null,
  action: "staff.created",
  changes: { phone: "changed", role: [null, "FRONT_DESK"], userId: [null, 80] },
  actorType: "platform_admin",
  actorName: null,
  createdAt: "2027-01-14T04:00:00.000Z",
});

type Options = {
  role?: StaffRole;
  venues?: object[];
  history?: (query: URLSearchParams) => Response;
};

/** The History list as the API answers it, keeping each query the console sent. */
function mockHistoryApi({
  role = "OWNER",
  venues = [venue(3, "Kick Off Arena")],
  history = () => ok(page([cancelled, renamed, staffAdded])),
}: Options = {}) {
  const queries: URLSearchParams[] = [];
  mockApi({
    "GET /v1/me": {
      id: 1,
      phone: PHONE,
      name: "Demo",
      isPlatformAdmin: false,
      tenants: [myTenant({ id: 1, slug: "demo", name: "Demo Sports", role })],
    },
    "GET /v1/events": () => new Response(new ReadableStream(), { status: 200 }),
    "GET /v1/venues": page(venues),
    "GET /v1/membership-plans": page([]),
    "GET /v1/staff": page([ruwan]),
    "GET /v1/history": (request: Request) => {
      const query = new URL(request.url).searchParams;
      queries.push(query);
      return history(query);
    },
  });
  signInForTesting(PHONE);
  return { lastQuery: () => queries.at(-1)! };
}

const timeline = async () => within(await screen.findByRole("group", { name: "History" }));
const pick = async (filter: RegExp, option: string) => {
  fireEvent.click(screen.getByRole("button", { name: filter }));
  fireEvent.click(await screen.findByRole("option", { name: option }));
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("HIS-03 the tenant's History", () => {
  it("list_showsEachChangeNewestFirstUnderItsDayOnTheVenuesClock", async () => {
    mockHistoryApi();
    renderApp("/history");

    const list = await timeline();
    const days = list.getAllByRole("region").map((day) => day.getAttribute("aria-label"));
    expect(days).toEqual([
      "Wednesday, 20 January 2027",
      "Tuesday, 19 January 2027",
      "Thursday, 14 January 2027",
    ]);
    const today = within(list.getByRole("region", { name: "Wednesday, 20 January 2027" }));
    expect(today.getByText("Today")).toBeInTheDocument();
    expect(today.getByText("Booking cancelled")).toBeInTheDocument();
    expect(today.getByText("06:00")).toBeInTheDocument();
    expect(today.getByText("by Ruwan")).toBeInTheDocument();
    expect(today.getByText("Rain")).toBeInTheDocument();
    expect(screen.getByText("3 changes")).toBeInTheDocument();
  });

  it("list_showsWhatChangedButNotIdsOrPersonalValues", async () => {
    mockHistoryApi();
    renderApp("/history");

    const list = await timeline();
    const venueChange = within(list.getByText("Venue changed").closest("li")!);
    expect(venueChange.getByText("Arena")).toBeInTheDocument();
    expect(venueChange.getByText("Kick Off Arena")).toBeInTheDocument();
    expect(venueChange.getByText("Opening hours")).toBeInTheDocument();

    const added = within(list.getByText("Staff member added").closest("li")!);
    expect(added.getByText("by TurfTap support")).toBeInTheDocument();
    expect(added.getByText("Front Desk")).toBeInTheDocument();
    expect(added.getByText("Changed, not shown")).toBeInTheDocument();
    expect(added.queryByText("80")).toBeNull();
    expect(list.queryByText("Cancelled")).toBeNull();
  });

  it("filters_askTheApiForThePersonKindOfChangeAndPeriod", async () => {
    const api = mockHistoryApi();
    renderApp("/history");
    await timeline();

    await pick(/Person$/, "Ruwan");
    await waitFor(() => expect(api.lastQuery().get("userId")).toBe("70"));

    await pick(/Kind of change$/, "Bookings");
    await pick(/What happened$/, "Booking cancelled");
    await waitFor(() => expect(api.lastQuery().get("action")).toBe("booking.cancelled"));
    expect(api.lastQuery().get("subjectType")).toBe("booking");

    fireEvent.click(screen.getByRole("radio", { name: "Today" }));
    // Midnight starting 20 Jan in Colombo, not in the browser's New York.
    await waitFor(() => expect(api.lastQuery().get("from")).toBe("2027-01-19T18:30:00.000Z"));
  });

  it("clear_putsEveryFilterBack", async () => {
    mockHistoryApi({
      history: (query) => ok(page(query.has("userId") ? [cancelled] : [cancelled, renamed])),
    });
    renderApp("/history");
    await timeline();
    await pick(/Person$/, "Ruwan");
    expect(await screen.findByText("1 change")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(await screen.findByText("2 changes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Person$/ })).toHaveTextContent("Everyone");
  });

  it("showOlder_addsTheNextPageBelow", async () => {
    const older = entry({
      id: 99,
      action: "booking.expired",
      actorType: "system",
      actorName: null,
    });
    mockHistoryApi({
      history: (query) =>
        query.get("page") === "1"
          ? ok(page([older], 1, PAGE_SIZE + 1))
          : ok(page([cancelled], 0, PAGE_SIZE + 1)),
    });
    renderApp("/history");
    await timeline();

    fireEvent.click(screen.getByRole("button", { name: "Show older" }));

    const list = await timeline();
    expect(await list.findByText("Booking expired")).toBeInTheDocument();
    expect(list.getByText("by TurfTap")).toBeInTheDocument();
    expect(list.getByText("Booking cancelled")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("button", { name: "Show older" })).toBeNull());
  });

  it("noMatch_saysSo", async () => {
    mockHistoryApi({
      history: (query) => ok(page(query.has("userId") ? [] : [cancelled])),
    });
    renderApp("/history");
    await timeline();

    await pick(/Person$/, "Ruwan");

    expect(await screen.findByText("No changes match.")).toBeInTheDocument();
  });

  it("venueFilter_andVenueNames_showOnlyWithMoreThanOneVenue", async () => {
    mockHistoryApi({ venues: [venue(3, "Kick Off Arena"), venue(4, "Kandy Courts")] });
    renderApp("/history");

    const list = await timeline();
    expect(screen.getByRole("button", { name: /Venue$/ })).toBeInTheDocument();
    const booking = within(list.getByText("Booking cancelled").closest("li")!);
    expect(booking.getByText("Kick Off Arena")).toBeInTheDocument();
  });

  it("sidebar_offersHistoryToOwnersAndManagersOnly", async () => {
    for (const [role, shown] of [
      ["OWNER", true],
      ["MANAGER", true],
      ["FRONT_DESK", false],
    ] as const) {
      mockHistoryApi({ role });
      renderApp("/calendar");
      const nav = within(await screen.findByRole("navigation", { name: "Main" }));
      expect(!!nav.queryByRole("link", { name: "History" })).toBe(shown);
      cleanup();
    }
  });
});
