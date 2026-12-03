import type { StaffRole } from "@turftap/contract";
import type { Resource, Venue } from "@turftap/contract/client";
import { cleanup, fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";

const PHONE = "+94771234567";
const times = { createdAt: "2026-11-20T04:00:00.000Z", updatedAt: "2026-11-20T04:00:00.000Z" };
const ok = (data: unknown) => Response.json({ status: 200, message: "success", data });
const page = (content: object[]) => ({
  content,
  page: 0,
  size: 100,
  totalElements: content.length,
  totalPages: 1,
});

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
  openingHours: [{ weekday: 1, opens: "06:00", closes: "22:00" }],
  active: true,
  ...times,
  ...fields,
});
const bank = {
  bankName: "Bank of Ceylon",
  branch: null,
  accountName: "Kick Off Arena",
  accountNumber: "0012 3456",
};
const kickOff = venue({ id: 1, name: "Kick Off Arena" });
const court: Resource = {
  id: 11,
  venueId: 1,
  name: "Futsal Court 1",
  type: "FUTSAL_COURT",
  slotMinutes: 60,
  startIntervalMinutes: 30,
  longestOnlineMinutes: 180,
  price: { amount: 450_000, currency: "LKR" },
  active: true,
  ...times,
};
const person = (id: number, role: StaffRole) => ({
  id,
  phone: `+9477000000${id}`,
  name: null,
  role,
  allVenues: true,
  venueIds: [],
  ...times,
});

type Tenant = { venues: Venue[]; resources: Resource[]; staff: number };

/** The API as Today asks it, for a tenant that can change between visits. */
function mockTenant(tenant: Tenant, role: StaffRole = "OWNER") {
  mockApi({
    "GET /v1/me": {
      id: 1,
      phone: PHONE,
      name: "Owner",
      isPlatformAdmin: false,
      tenants: [myTenant({ id: 1, slug: "demo", name: "Demo Sports", role })],
    },
    "GET /v1/events": () => new Response(new ReadableStream(), { status: 200 }),
    "GET /v1/venues": () => ok(page(tenant.venues)),
    "GET /v1/resources": () => ok(page(tenant.resources)),
    "GET /v1/staff": () => ok({ ...page([person(1, "OWNER")]), totalElements: tenant.staff }),
    "GET /v1/closed-dates": page([]),
    "GET /v1/blocked-times": page([]),
    "GET /v1/bookings": page([]),
    "GET /v1/payments": page([]),
    "GET /v1/memberships": page([]),
    "GET /v1/membership-plans": page([]),
    "GET /v1/check-ins": page([]),
    "GET /v1/summaries": page([]),
    "GET /v1/photos": page([]),
  });
  signInForTesting(PHONE);
}

const setUpPanel = () => screen.findByRole("region", { name: "Get set up" });
const step = async (title: string) => {
  const steps = within(await setUpPanel()).getAllByRole("listitem");
  return within(steps.find((item) => item.textContent?.includes(title))!);
};
const isDone = async (title: string) => !!(await step(title)).queryByText("Done");
/** A step with a way in has a link named after it; one waiting for a venue has none. */
const canStart = async (title: string) =>
  !!(await step(title)).queryByRole("link", { name: title });

describe("TOD-05 Get set up", () => {
  it("newTenant_showsEveryStep_andNothingElse", async () => {
    mockTenant({ venues: [], resources: [], staff: 1 });
    renderApp("/");

    const panel = within(await setUpPanel());
    expect(panel.getByText("0 of 3")).toBeInTheDocument();
    expect(await canStart("Add a venue")).toBe(true);
    expect(await canStart("Add resources")).toBe(false);
    expect(await canStart("Choose how customers pay")).toBe(false);
    expect(await canStart("Invite staff")).toBe(true);
    expect((await step("Invite staff")).getByText("Optional")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Needs you" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Now and next" })).toBeNull();
    expect(screen.queryByRole("navigation", { name: "Shortcuts" })).toBeNull();
  });

  it("addAVenue_opensTheAddFormOnTheVenuesPage", async () => {
    mockTenant({ venues: [], resources: [], staff: 1 });
    const { router } = renderApp("/");

    fireEvent.click((await step("Add a venue")).getByRole("link", { name: "Add a venue" }));
    expect(await screen.findByRole("dialog", { name: "Add a venue" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/venues");
  });

  it("venueWithoutBankDetails_keepsThatStepOpen_andOpensItsPaymentSettings", async () => {
    mockTenant({ venues: [kickOff], resources: [court], staff: 1 });
    const { router } = renderApp("/");

    expect(within(await setUpPanel()).getByText("2 of 3")).toBeInTheDocument();
    expect(await isDone("Add a venue")).toBe(true);
    expect(await isDone("Add resources")).toBe(true);
    expect(await isDone("Choose how customers pay")).toBe(false);
    // With something to book, the rest of Today is there under the panel.
    expect(await screen.findByRole("heading", { name: "Now and next" })).toBeInTheDocument();

    const pay = await step("Choose how customers pay");
    fireEvent.click(pay.getByRole("link", { name: "Choose how customers pay" }));
    await waitFor(() => expect(router.state.location.pathname).toBe("/venues/1"));
    expect(router.state.location.search).toEqual({ show: "payment" });
  });

  it("payAtVenue_countsAsDone", async () => {
    mockTenant({ venues: [{ ...kickOff, payAtVenue: true }], resources: [], staff: 1 });
    renderApp("/");

    expect(await isDone("Choose how customers pay")).toBe(true);
    expect(await isDone("Add resources")).toBe(false);
    expect(await canStart("Add resources")).toBe(true);
  });

  it("everyRequiredStepDone_foldsThePanelAway_andItNeverComesBack", async () => {
    const tenant: Tenant = { venues: [kickOff], resources: [court], staff: 1 };
    mockTenant(tenant);
    renderApp("/");
    expect(await isDone("Choose how customers pay")).toBe(false);
    cleanup();

    // The Owner adds bank details and comes back to Today; staff stays optional.
    tenant.venues = [{ ...kickOff, bankAccount: bank }];
    mockTenant(tenant);
    renderApp("/");
    expect(await isDone("Choose how customers pay")).toBe(true);
    expect(within(await setUpPanel()).getByText("3 of 3")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole("region", { name: "Get set up" })).toBeNull());
    cleanup();

    // A second venue without bank details later doesn't bring it back.
    tenant.venues = [{ ...kickOff, bankAccount: bank }, venue({ id: 2, name: "Peak Fitness" })];
    mockTenant(tenant);
    renderApp("/");
    expect(await screen.findByRole("heading", { name: "Now and next" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Get set up" })).toBeNull();
  });

  it("tenantAlreadySetUp_neverShowsThePanel", async () => {
    mockTenant({ venues: [{ ...kickOff, bankAccount: bank }], resources: [court], staff: 1 });
    renderApp("/");

    expect(await screen.findByRole("heading", { name: "Now and next" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Get set up" })).toBeNull();
  });

  it.each(["MANAGER", "FRONT_DESK"] as const)(
    "%s_neverSeesIt_andANewTenantShowsOneEmptyState",
    async (role) => {
      mockTenant({ venues: [], resources: [], staff: 1 }, role);
      renderApp("/");

      expect(await screen.findByText("No resources to show yet.")).toBeInTheDocument();
      expect(screen.queryByRole("region", { name: "Get set up" })).toBeNull();
      expect(screen.queryByRole("heading", { name: "Needs you" })).toBeNull();
    },
  );
});
