import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { StaffRole } from "@turftap/contract";
import { describe, expect, it } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { paintHours } from "../../test/hoursGrid";
import { mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";

const PHONE = "+94771234567";
const meAs = (role: StaffRole) => ({
  id: 1,
  phone: PHONE,
  name: "Demo Owner",
  isPlatformAdmin: false,
  tenants: [myTenant({ id: 1, slug: "demo", name: "Demo Sports", role })],
});
const ok = (data: unknown) => Response.json({ status: 200, message: "success", data });
const page = (content: object[]) => ({
  content,
  page: 0,
  size: 100,
  totalElements: content.length,
  totalPages: 1,
});
const times = { createdAt: "2026-11-22T04:00:00.000Z", updatedAt: "2026-11-22T04:00:00.000Z" };
const everyDay = [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
  weekday,
  opens: "06:00",
  closes: "22:00",
}));
/** Has hours but no resources and no way to pay yet: two steps before bookings. */
const arena = {
  id: 3,
  name: "City Arena",
  description: null,
  address: "12 Galle Road, Colombo",
  phone: "+94112345678",
  timeZone: "Asia/Colombo",
  bankAccount: null,
  advancePercent: 100,
  paymentTimeLimitMinutes: 30,
  cancellationCutOffHours: 6,
  payAtVenue: false,
  seriesPaymentDaysBefore: 2,
  hasGym: false,
  openingHours: everyDay,
  active: true,
  ...times,
};
const court = {
  id: 11,
  venueId: 3,
  name: "Court 1",
  type: "FUTSAL_COURT",
  slotMinutes: 60,
  startIntervalMinutes: 30,
  longestOnlineMinutes: 180,
  price: { amount: 450_000, currency: "LKR" },
  active: true,
  ...times,
};

function venueAs(role: StaffRole, venue: object = arena, resources: object[] = []) {
  let current = venue;
  const fetch = mockApi({
    "GET /v1/me": meAs(role),
    "GET /v1/venues": () => ok(page([current])),
    "GET /v1/venues/3": () => ok(current),
    "GET /v1/resources": page(resources),
    "GET /v1/photos": page([]),
    "GET /v1/closed-dates": page([]),
    "PATCH /v1/venues/3": async (request: Request) => {
      current = { ...current, ...(await request.clone().json()) };
      return ok(current);
    },
  });
  signInForTesting(PHONE);
  return fetch;
}
const patchesOf = (fetch: ReturnType<typeof mockApi>) =>
  Promise.all(
    fetch.mock.calls
      .map(([request]) => request as Request)
      .filter((request) => request.method === "PATCH")
      .map((request) => request.clone().json()),
  );
const tile = (name: RegExp) =>
  within(screen.getByRole("list", { name: "At a glance" })).getByRole("button", { name });

describe("VEN-01 to VEN-04 a venue's page leads to what it still needs", () => {
  it("venuePage_countsTheStepsLeftBeforeBookings", async () => {
    venueAs("MANAGER");
    renderApp("/venues/3");
    expect(await screen.findByText("2 steps before bookings")).toBeInTheDocument();
    expect(tile(/^Resources/)).toHaveAccessibleName(/Set up$/);
    expect(tile(/^Payments/)).toHaveAccessibleName(/Set up$/);
    expect(tile(/^Opening hours/)).not.toHaveAccessibleName(/Set up$/);
  });

  it("venuePage_withEverythingSet_isReadyForBookings", async () => {
    venueAs("MANAGER", { ...arena, payAtVenue: true }, [court]);
    renderApp("/venues/3");
    expect(await screen.findByText("Ready for bookings")).toBeInTheDocument();
  });

  it("owner_pressingTheResourcesTile_opensAddAResource", async () => {
    venueAs("OWNER");
    renderApp("/venues/3");
    await screen.findByText("2 steps before bookings");
    fireEvent.click(tile(/^Resources/));
    const dialog = await screen.findByRole("dialog", { name: "Add a resource" });
    expect(within(dialog).getByText("What is it?")).toBeInTheDocument();
  });

  it("owner_pressingThePaymentsTile_opensThePaymentSettings", async () => {
    venueAs("OWNER");
    renderApp("/venues/3");
    await screen.findByText("2 steps before bookings");
    expect(screen.queryByRole("button", { name: "Save payment settings" })).not.toBeInTheDocument();
    fireEvent.click(tile(/^Payments/));
    expect(
      await screen.findByRole("heading", { name: "How do customers pay?" }),
    ).toBeInTheDocument();
  });

  it("frontDesk_pressingThePaymentsTile_onlyShowsThem", async () => {
    venueAs("FRONT_DESK");
    renderApp("/venues/3");
    await screen.findByText("2 steps before bookings");
    fireEvent.click(tile(/^Payments/));
    expect(
      screen.queryByRole("heading", { name: "How do customers pay?" }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("venuePage_aGymWithoutResources_needsNoResources", async () => {
    venueAs("MANAGER", { ...arena, hasGym: true, payAtVenue: true });
    renderApp("/venues/3");
    expect(await screen.findByText("Ready for memberships")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open check-ins" })).toHaveAttribute(
      "href",
      "/check-ins",
    );
    expect(tile(/^Resources/)).not.toHaveAccessibleName(/Set up$/);
  });

  it("venuePage_aGymsOpenCheckIns_opensTheDeskAtThatGym", async () => {
    const otherGym = { ...arena, id: 5, name: "Kandy Fitness", hasGym: true, payAtVenue: true };
    const cityGym = { ...arena, hasGym: true, payAtVenue: true };
    signInForTesting(PHONE);
    mockApi({
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/venues": page([otherGym, cityGym]),
      "GET /v1/venues/3": cityGym,
      "GET /v1/resources": page([]),
      "GET /v1/photos": page([]),
      "GET /v1/closed-dates": page([]),
      "GET /v1/check-ins": page([]),
      "GET /v1/memberships": page([]),
      "GET /v1/membership-plans": page([]),
    });
    localStorage.setItem("tt.checkInVenue", String(otherGym.id));
    renderApp("/venues/3");

    fireEvent.click(await screen.findByRole("link", { name: "Open check-ins" }));

    const desk = await screen.findByRole("radiogroup", { name: "Venue" });
    expect(within(desk).getByRole("radio", { name: "City Arena" })).toBeChecked();
  });

  it("venuePage_aGymWithResources_isReadyForBookings", async () => {
    venueAs("MANAGER", { ...arena, hasGym: true, payAtVenue: true }, [court]);
    renderApp("/venues/3");
    expect(await screen.findByText("Ready for bookings")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open the calendar" })).toBeInTheDocument();
  });

  it("owner_aTurnedOffVenue_asksForNothing", async () => {
    venueAs("OWNER", { ...arena, active: false });
    renderApp("/venues/3");
    const hero = await screen.findByRole("region", { name: "City Arena" });
    expect(await within(hero).findByText("Turned off")).toBeInTheDocument();
    expect(within(hero).queryByText("2 steps before bookings")).not.toBeInTheDocument();
    expect(within(hero).queryByRole("button", { name: "Add a resource" })).not.toBeInTheDocument();
    expect(tile(/^Payments/)).not.toHaveAccessibleName(/Set up$/);
  });

  it("owner_theHeadersMainButton_isTheNextStep", async () => {
    venueAs("OWNER", { ...arena, openingHours: [] }, [court]);
    renderApp("/venues/3");
    const hero = await screen.findByRole("region", { name: "City Arena" });
    fireEvent.click(await within(hero).findByRole("button", { name: "Set opening hours" }));
    expect(await screen.findByText("Not saved yet")).toBeInTheDocument();
    expect(screen.getByText("Monday: 06:00–22:00")).toBeInTheDocument();
  });

  it("frontDesk_seesNoNextStepButton", async () => {
    venueAs("FRONT_DESK");
    renderApp("/venues/3");
    const hero = await screen.findByRole("region", { name: "City Arena" });
    await within(hero).findByText("2 steps before bookings");
    expect(within(hero).queryByRole("button", { name: "Add a resource" })).not.toBeInTheDocument();
    // Nothing can be booked yet, so there is no calendar to open either.
    expect(within(hero).queryByRole("link", { name: "Open the calendar" })).not.toBeInTheDocument();
  });

  it("owner_cannotRenameTheVenueToAnotherVenuesName", async () => {
    const other = { ...arena, id: 4, name: "Lake Arena" };
    const fetch = mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/venues": page([arena, other]),
      "GET /v1/venues/3": arena,
      "GET /v1/resources": page([]),
      "GET /v1/photos": page([]),
      "GET /v1/closed-dates": page([]),
    });
    signInForTesting(PHONE);
    renderApp("/venues/3");
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit the venue" });
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Name" }), {
      target: { value: "lake arena" },
    });
    expect(within(dialog).getByText("Another venue already has this name")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await patchesOf(fetch)).toEqual([]);
  });

  it("owner_changesTheAddressAndOnlyThatIsSent", async () => {
    const fetch = venueAs("OWNER");
    renderApp("/venues/3");
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog", { name: "Edit the venue" });
    fireEvent.change(within(dialog).getByRole("textbox", { name: "Address" }), {
      target: { value: "40 Duplication Road, Colombo" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await screen.findByText("40 Duplication Road, Colombo")).toBeInTheDocument();
    expect(await patchesOf(fetch)).toEqual([{ address: "40 Duplication Road, Colombo" }]);
  });

  it("manager_cannotEditTheVenue", async () => {
    venueAs("MANAGER");
    renderApp("/venues/3");
    await screen.findByText("2 steps before bookings");
    expect(screen.queryByRole("button", { name: "Edit" })).not.toBeInTheDocument();
  });

  it("owner_changesTheOpeningHoursFromThePencil", async () => {
    const fetch = venueAs("OWNER");
    renderApp("/venues/3");
    fireEvent.click(await screen.findByRole("button", { name: "Change the opening hours" }));
    paintHours(7, 7, "06:00", "22:00");
    expect(screen.getByText("Not saved yet")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(async () =>
      expect(await patchesOf(fetch)).toEqual([{ openingHours: everyDay.slice(0, 6) }]),
    );
  });
});

describe("VEN-01 the venue list shows the next step", () => {
  it("venueCard_notReady_linksToItsNextStep", async () => {
    venueAs("OWNER");
    renderApp("/venues");
    const card = (await screen.findByRole("link", { name: "City Arena" })).closest("article")!;
    expect(await within(card).findByText("2 steps to go")).toBeInTheDocument();
    fireEvent.click(within(card).getByRole("link", { name: "Add a resource" }));
    expect(await screen.findByRole("dialog", { name: "Add a resource" })).toBeInTheDocument();
  });

  it("venueCard_whenTheNextStepIsNotTheirs_skipsToOneThatIs", async () => {
    venueAs("MANAGER", { ...arena, openingHours: [] }, [court]);
    renderApp("/venues");
    const card = (await screen.findByRole("link", { name: "City Arena" })).closest("article")!;
    expect(await within(card).findByText("2 steps to go")).toBeInTheDocument();
    expect(within(card).queryByRole("link", { name: "Set opening hours" })).not.toBeInTheDocument();
    expect(
      within(card).queryByRole("link", { name: "Set how customers pay" }),
    ).not.toBeInTheDocument();
  });

  it("venueCard_ready_linksToItsCalendar", async () => {
    venueAs("MANAGER", { ...arena, payAtVenue: true }, [court]);
    renderApp("/venues");
    const card = (await screen.findByRole("link", { name: "City Arena" })).closest("article")!;
    expect(await within(card).findByRole("link", { name: "Open the calendar" })).toHaveAttribute(
      "href",
      "/calendar?venue=3",
    );
  });
});
