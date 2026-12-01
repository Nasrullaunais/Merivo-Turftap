import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { StaffRole } from "@turftap/contract";
import { describe, expect, it } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { apiError, mockApi } from "../../test/mockApi";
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
const created = (data: unknown) =>
  Response.json({ status: 201, message: "success", data }, { status: 201 });
const page = (content: object[]) => ({
  content,
  page: 0,
  size: 100,
  totalElements: content.length,
  totalPages: 1,
});
const times = { createdAt: "2026-11-22T04:00:00.000Z", updatedAt: "2026-11-22T04:00:00.000Z" };
const venue = (id: number, name: string) => ({
  id,
  name,
  description: null,
  address: "12 Galle Road, Colombo",
  phone: "+94112345678",
  timeZone: "Asia/Colombo",
  bankAccount: null,
  advancePercent: 100,
  paymentTimeLimitMinutes: 20,
  cancellationCutOffHours: 6,
  payAtVenue: false,
  seriesPaymentDaysBefore: 2,
  hasGym: true,
  openingHours: [],
  active: true,
  ...times,
});
const arena = venue(3, "City Arena");
const gym = venue(4, "Kandy Fitness");
const poolHall = { ...venue(5, "Cue Club"), hasGym: false };
const monthly = {
  id: 21,
  venueId: 3,
  name: "Gym monthly",
  lengthCount: 1,
  lengthUnit: "MONTHS",
  price: { amount: 500_000, currency: "LKR" },
  active: true,
  ...times,
};
const tenDays = {
  ...monthly,
  id: 22,
  venueId: 4,
  name: "10-day pass",
  lengthCount: 10,
  lengthUnit: "DAYS",
  price: { amount: 200_000, currency: "LKR" },
};

const anyPlan = { ...monthly, id: 23, venueId: 5, name: "Cue monthly" };
const soldOn = (planId: number) => ({
  id: 70 + planId,
  venueId: 3,
  planId,
  planName: "Gym monthly",
  customerId: 9,
  customerName: "Saman Perera",
  customerPhone: "+94770001111",
  startsOn: "2026-11-20",
  endsOn: "2026-12-19",
  status: "ACTIVE",
  channel: "CONSOLE",
  price: monthly.price,
  amountDue: { amount: 0, currency: "LKR" },
  paid: monthly.price,
  balance: { amount: 0, currency: "LKR" },
  expiresAt: null,
  cancelReason: null,
  bankAccount: null,
  ...times,
});

/** The Gym page's calls; `routes` adds or replaces any of them. */
function mockGymApi(role: StaffRole, routes: Record<string, unknown>) {
  signInForTesting(PHONE);
  return mockApi({
    "GET /v1/me": meAs(role),
    "GET /v1/events": () => new Response(new ReadableStream(), { status: 200 }),
    "GET /v1/payments": page([]),
    "GET /v1/check-ins": page([]),
    "GET /v1/memberships": page([]),
    ...routes,
  });
}

const plansRow = () => within(screen.getByRole("region", { name: /^Plans/ }));
const planNames = () =>
  plansRow()
    .getAllByRole("article")
    .map((each) => each.getAttribute("aria-label"));

async function openAddPlan() {
  fireEvent.click(await screen.findByRole("button", { name: "Add a plan" }));
  return within(await screen.findByRole("dialog", { name: "Add a plan" }));
}

describe("MEM-01 Membership Plans on the Gym page", () => {
  it("plan_showsItsLengthPriceAndHowManyHoldIt", async () => {
    mockGymApi("MANAGER", {
      "GET /v1/venues": page([arena]),
      "GET /v1/membership-plans": page([monthly]),
      "GET /v1/memberships": page([soldOn(21)]),
    });
    renderApp("/gym");

    const card = within(await screen.findByRole("article", { name: "Gym monthly" }));
    expect(card.getByText("1")).toBeInTheDocument();
    expect(card.getByText("month")).toBeInTheDocument();
    expect(card.getByText("LKR 5,000")).toBeInTheDocument();
    expect(await card.findByText("1 active")).toBeInTheDocument();
  });

  it("twoGyms_eachGymsPlansSitUnderItsName_andPickingAGymShowsOnlyItsPlans", async () => {
    mockGymApi("MANAGER", {
      "GET /v1/venues": page([arena, gym]),
      "GET /v1/membership-plans": page([monthly, tenDays]),
    });
    renderApp("/gym");

    const kandy = within(await screen.findByRole("list", { name: "Kandy Fitness" }));
    expect(kandy.getByRole("article", { name: "10-day pass" })).toBeInTheDocument();
    expect(kandy.queryByRole("article", { name: "Gym monthly" })).toBeNull();
    fireEvent.click(
      within(screen.getByRole("radiogroup", { name: "Venue" })).getByText("Kandy Fitness"),
    );

    await waitFor(() => expect(planNames()).toEqual(["10-day pass"]));
    expect(screen.queryByRole("list", { name: "City Arena" })).toBeNull();
  });

  it("twoGyms_addingUnderAGymStartsAtThatGym", async () => {
    mockGymApi("OWNER", {
      "GET /v1/venues": page([arena, gym]),
      "GET /v1/membership-plans": page([monthly, tenDays]),
    });
    renderApp("/gym");

    const kandy = within(await screen.findByRole("list", { name: "Kandy Fitness" }));
    fireEvent.click(kandy.getByRole("button", { name: "Add a plan" }));

    const dialog = within(await screen.findByRole("dialog", { name: "Add a plan" }));
    expect(dialog.getByRole("radio", { name: "Kandy Fitness" })).toBeChecked();
  });

  it("venuesWithoutAGym_areLeftOut", async () => {
    mockGymApi("MANAGER", {
      "GET /v1/venues": page([gym, poolHall]),
      "GET /v1/membership-plans": page([tenDays, anyPlan]),
    });
    renderApp("/gym");

    expect(await screen.findByRole("article", { name: "10-day pass" })).toBeInTheDocument();
    expect(planNames()).toEqual(["10-day pass"]);
    expect(screen.queryByRole("radiogroup", { name: "Venue" })).toBeNull();
  });

  it("noVenueWithAGym_saysWhereToTurnOneOn", async () => {
    mockGymApi("OWNER", {
      "GET /v1/venues": page([poolHall]),
      "GET /v1/membership-plans": page([]),
    });
    renderApp("/gym");

    expect(await screen.findByText("No venue has a gym yet.")).toBeInTheDocument();
    const content = within(screen.getByRole("main"));
    expect(content.getByRole("link", { name: "Venues" })).toHaveAttribute("href", "/venues");
  });

  it("addPlan_aReadyLengthSuggestsTheName_atThePickedGym", async () => {
    const sent: unknown[] = [];
    let plans: object[] = [monthly];
    const quarterly = {
      ...tenDays,
      id: 24,
      name: "3 months",
      lengthCount: 3,
      lengthUnit: "MONTHS",
    };
    mockGymApi("MANAGER", {
      "GET /v1/venues": page([arena, gym]),
      "GET /v1/membership-plans": () => ok(page(plans)),
      "POST /v1/membership-plans": async (request: Request) => {
        sent.push(await request.json());
        plans = [monthly, quarterly];
        return created(quarterly);
      },
    });
    renderApp("/gym");
    await screen.findByRole("article", { name: "Gym monthly" });
    fireEvent.click(
      within(screen.getByRole("radiogroup", { name: "Venue" })).getByText("Kandy Fitness"),
    );

    const dialog = await openAddPlan();
    expect(dialog.getByRole("radio", { name: "Kandy Fitness" })).toBeChecked();
    expect(dialog.getByLabelText(/^Name/)).toHaveValue("Monthly");
    fireEvent.click(dialog.getByRole("radio", { name: "3 months" }));
    expect(dialog.getByLabelText(/^Name/)).toHaveValue("3 months");
    fireEvent.change(dialog.getByLabelText(/^Price/), { target: { value: "15000" } });
    fireEvent.click(dialog.getByRole("button", { name: "Add plan" }));

    expect(await screen.findByRole("article", { name: "3 months" })).toBeInTheDocument();
    expect(sent).toEqual([
      {
        venueId: 4,
        name: "3 months",
        lengthCount: 3,
        lengthUnit: "MONTHS",
        price: { amount: 1_500_000, currency: "LKR" },
      },
    ]);
  });

  it("addPlan_otherLength_namesItself_andRefusesMoreMonthsThanAPlanMayLast", async () => {
    const fetch = mockGymApi("MANAGER", {
      "GET /v1/venues": page([arena]),
      "GET /v1/membership-plans": page([]),
    });
    renderApp("/gym");
    const dialog = await openAddPlan();
    expect(dialog.queryByRole("radiogroup", { name: "Venue" })).toBeNull();

    fireEvent.click(dialog.getByRole("radio", { name: "Other" }));
    expect(dialog.getByLabelText(/^Name/)).toHaveValue("10-day pass");
    fireEvent.click(dialog.getByRole("radio", { name: "Months" }));
    fireEvent.change(dialog.getByRole("spinbutton", { name: /^Length/ }), {
      target: { value: "30" },
    });
    fireEvent.change(dialog.getByLabelText(/^Name/), { target: { value: "Forever" } });
    fireEvent.change(dialog.getByLabelText(/^Price/), { target: { value: "9000" } });
    fireEvent.click(dialog.getByRole("button", { name: "Add plan" }));

    expect(
      await dialog.findByText("Must be a whole number from 1 to 24 months"),
    ).toBeInTheDocument();
    const posts = fetch.mock.calls.filter(([request]) => (request as Request).method === "POST");
    expect(posts).toHaveLength(0);
  });

  it("addPlan_isToldTheNameIsTaken", async () => {
    mockGymApi("MANAGER", {
      "GET /v1/venues": page([arena]),
      "GET /v1/membership-plans": page([monthly]),
      "POST /v1/membership-plans": () =>
        apiError(409, "tt_mem_002", "Another Membership Plan at this venue already has this name"),
    });
    renderApp("/gym");
    await screen.findByRole("article", { name: "Gym monthly" });
    const dialog = await openAddPlan();
    fireEvent.change(dialog.getByLabelText(/^Name/), { target: { value: "gym monthly" } });
    fireEvent.change(dialog.getByLabelText(/^Price/), { target: { value: "5000" } });
    fireEvent.click(dialog.getByRole("button", { name: "Add plan" }));

    expect(
      await screen.findByText("Another Membership Plan at this venue already has this name"),
    ).toBeInTheDocument();
  });

  it("turnOff_onlyAfterConfirming_andThePlanLeavesTheRow", async () => {
    let plans: object[] = [monthly];
    const fetch = mockGymApi("MANAGER", {
      "GET /v1/venues": page([arena]),
      "GET /v1/membership-plans": () => ok(page(plans)),
      "DELETE /v1/membership-plans/21": () => {
        plans = [{ ...monthly, active: false }];
        return ok(null);
      },
    });
    const deletes = () =>
      fetch.mock.calls.filter(([request]) => (request as Request).method === "DELETE");
    renderApp("/gym");

    fireEvent.click(await screen.findByRole("button", { name: "Turn off Gym monthly" }));
    fireEvent.click(await screen.findByRole("button", { name: "Keep it" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Keep it" })).toBeNull());
    expect(deletes()).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Turn off Gym monthly" }));
    const confirm = await screen.findByRole("alertdialog", { name: "Turn off Gym monthly?" });
    fireEvent.click(within(confirm).getByRole("button", { name: "Turn off" }));

    await waitFor(() => expect(screen.queryByRole("article", { name: "Gym monthly" })).toBeNull());
    expect(deletes()).toHaveLength(1);
    expect(screen.getByRole("button", { name: "1 turned off" })).toBeInTheDocument();
  });

  it("turnedOffToggle_bringsBackThePlansNoLongerOnSale", async () => {
    mockGymApi("MANAGER", {
      "GET /v1/venues": page([arena, gym]),
      "GET /v1/membership-plans": page([monthly, { ...tenDays, active: false }]),
    });
    renderApp("/gym");
    await screen.findByRole("article", { name: "Gym monthly" });
    expect(planNames()).toEqual(["Gym monthly"]);

    fireEvent.click(screen.getByRole("button", { name: "1 turned off" }));

    const pass = within(await screen.findByRole("article", { name: "10-day pass" }));
    expect(pass.getByText("Turned off")).toBeInTheDocument();
    expect(pass.queryByRole("button", { name: "Sell 10-day pass" })).toBeNull();
  });

  it("frontDesk_sellsFromAPlanButCannotAddOrTurnOff", async () => {
    mockGymApi("FRONT_DESK", {
      "GET /v1/venues": page([arena]),
      "GET /v1/membership-plans": page([monthly]),
    });
    renderApp("/gym");

    const card = within(await screen.findByRole("article", { name: "Gym monthly" }));
    expect(card.getByRole("button", { name: "Sell Gym monthly" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add a plan" })).toBeNull();
    expect(card.queryByRole("button", { name: "Turn off Gym monthly" })).toBeNull();
  });
});
