import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { StaffRole } from "@turftap/contract";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { apiError, mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";

const PHONE = "+94771234567";
// Tuesday 22 Dec, 07:30 in Colombo: Friday 25 Dec is in the next two weeks.
const NOW = "2026-12-22T02:00:00.000Z";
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
  openingHours: [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
    weekday,
    opens: "06:00",
    closes: "22:00",
  })),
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
const repainting = {
  id: 41,
  resourceId: 11,
  startsAt: "2026-12-25T04:30:00.000Z",
  endsAt: "2026-12-25T06:30:00.000Z",
  reason: "Repainting",
  ...times,
};
const kasun = {
  id: 7,
  venueId: 3,
  resourceId: 11,
  customerId: 1,
  customerName: "Kasun Perera",
  customerPhone: "+94771112233",
  repeatSeriesId: null,
  startsAt: "2026-12-25T05:00:00.000Z",
  endsAt: "2026-12-25T06:00:00.000Z",
  status: "CONFIRMED",
  channel: "WALK_IN",
  price: { amount: 450_000, currency: "LKR" },
  amountDue: { amount: 450_000, currency: "LKR" },
  paid: { amount: 450_000, currency: "LKR" },
  balance: { amount: 0, currency: "LKR" },
  expiresAt: null,
  cancellationCutOffHours: 6,
  cancelReason: null,
  bankAccount: null,
  ...times,
};

function resourcePageAs(role: StaffRole, blocks: object[], extra: Record<string, unknown> = {}) {
  let current = blocks;
  const fetch = mockApi({
    "GET /v1/me": meAs(role),
    "GET /v1/resources/11": court,
    "GET /v1/resources": page([court]),
    "GET /v1/venues/3": arena,
    "GET /v1/price-rules": page([]),
    "GET /v1/photos": page([]),
    "GET /v1/closed-dates": page([]),
    "GET /v1/bookings": page([]),
    "GET /v1/blocked-times": () => ok(page(current)),
    "GET /v1/payments": page([]),
    "POST /v1/blocked-times": async (request: Request) => {
      const body = (await request.clone().json()) as object;
      current = [{ ...repainting, ...body }];
      return Response.json({ status: 201, message: "success", data: current[0] }, { status: 201 });
    },
    "DELETE /v1/blocked-times/41": () => {
      current = [];
      return ok(null);
    },
    ...extra,
  });
  signInForTesting(PHONE);
  renderApp("/resources/11");
  return fetch;
}

const requestsOf = (fetch: ReturnType<typeof mockApi>, method: string) =>
  fetch.mock.calls.map(([request]) => request as Request).filter((r) => r.method === method);

/** Opens the block window from the section's dashed line; queries stay inside the window. */
async function openBlock() {
  const section = await screen.findByRole("region", { name: "Blocked Times" });
  fireEvent.click(await within(section).findByRole("button", { name: "Block this resource" }));
  return within(await screen.findByRole("dialog"));
}
type Dialog = Awaited<ReturnType<typeof openBlock>>;
const next = (dialog: Dialog) => fireEvent.click(dialog.getByRole("button", { name: "Next" }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
});
afterEach(() => vi.useRealTimers());

describe("VEN-07 block a resource", () => {
  it("frontDesk_seesUpcomingBlocksInTheVenuesTime", async () => {
    const fetch = resourcePageAs("FRONT_DESK", [repainting]);
    expect(await screen.findByText("Fri, 25 Dec 2026 · 10:00–12:00")).toBeInTheDocument();
    expect(screen.getByText("Repainting")).toBeInTheDocument();
    const twoWeeks = screen.getByRole("list", { name: "The next two weeks" });
    expect(
      within(twoWeeks).getByRole("button", { name: "Fri 25 Dec, 1 Blocked Time" }),
    ).toBeVisible();
    expect(
      within(twoWeeks).getByRole("img", { name: "Thu 24 Dec, nothing blocked" }),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: /^Unblock/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Block this resource" })).not.toBeInTheDocument();
    const list = requestsOf(fetch, "GET").find((r) => r.url.includes("blocked-times"))!;
    expect(new URL(list.url).searchParams.get("from")).toBe(NOW);
  });

  it("list_showsBothDaysForABlockPastMidnight", async () => {
    resourcePageAs("FRONT_DESK", [{ ...repainting, endsAt: "2026-12-26T02:30:00.000Z" }]);
    expect(
      await screen.findByText("Fri, 25 Dec 2026 10:00 – Sat, 26 Dec 2026 08:00"),
    ).toBeInTheDocument();
  });

  it("list_showsABlockToClosingAt24", async () => {
    resourcePageAs("FRONT_DESK", [{ ...repainting, endsAt: "2026-12-25T18:30:00.000Z" }]);
    expect(await screen.findByText("Fri, 25 Dec 2026 · 10:00–24:00")).toBeInTheDocument();
  });

  it("manager_blocksAMorningByPicking", async () => {
    const fetch = resourcePageAs("MANAGER", []);
    const dialog = await openBlock();
    fireEvent.click(await dialog.findByRole("button", { name: "Fri 25 Dec" }));
    fireEvent.click(await dialog.findByRole("button", { name: /^Morning/ }));
    expect(dialog.getByText("6 hours")).toBeInTheDocument();
    next(dialog);
    fireEvent.click(await dialog.findByRole("button", { name: "Maintenance" }));
    fireEvent.click(dialog.getByRole("button", { name: "Block" }));
    expect(
      await screen.findByRole("button", { name: "Unblock Fri, 25 Dec 2026 · 06:00–12:00" }),
    ).toBeInTheDocument();
    expect(await requestsOf(fetch, "POST")[0]!.clone().json()).toEqual({
      resourceId: 11,
      startsAt: "2026-12-25T00:30:00.000Z",
      endsAt: "2026-12-25T06:30:00.000Z",
      reason: "Maintenance",
    });
  });

  it("manager_blocksSeveralWholeDays", async () => {
    const fetch = resourcePageAs("MANAGER", []);
    const dialog = await openBlock();
    fireEvent.click(await dialog.findByRole("button", { name: "Fri 25 Dec" }));
    fireEvent.click(await dialog.findByRole("radio", { name: "Several days" }));
    fireEvent.click(await dialog.findByRole("button", { name: "Sun 27 Dec" }));
    expect(dialog.getByText("Fri 25 Dec → Sun 27 Dec")).toBeInTheDocument();
    next(dialog);
    fireEvent.click(await dialog.findByRole("button", { name: "Block" }));
    await waitFor(() => expect(requestsOf(fetch, "POST")).toHaveLength(1));
    expect(await requestsOf(fetch, "POST")[0]!.clone().json()).toEqual({
      resourceId: 11,
      startsAt: "2026-12-25T00:30:00.000Z",
      endsAt: "2026-12-27T16:30:00.000Z",
      reason: null,
    });
  });

  it("manager_seesTheBookingInTheWayAndCannotMoveOn", async () => {
    const fetch = resourcePageAs("MANAGER", [], { "GET /v1/bookings": page([kasun]) });
    const dialog = await openBlock();
    fireEvent.click(await dialog.findByRole("button", { name: "Fri 25 Dec" }));
    fireEvent.click(await dialog.findByRole("button", { name: /^Morning/ }));
    expect(await dialog.findByText("A booking holds this time")).toBeInTheDocument();
    expect(dialog.getByText("Kasun Perera")).toBeInTheDocument();
    next(dialog);
    expect(dialog.queryByRole("heading", { name: "Why?" })).toBeNull();
    expect(requestsOf(fetch, "POST")).toHaveLength(0);
  });

  it("manager_seesWhichBlockedTimeIsInTheWay", async () => {
    resourcePageAs("MANAGER", [repainting]);
    const dialog = await openBlock();
    fireEvent.click(await dialog.findByRole("button", { name: /^Fri 25 Dec/ }));
    fireEvent.click(await dialog.findByRole("radio", { name: "Whole day" }));
    const problem = (await dialog.findByText("Overlaps a Blocked Time")).closest("[role=alert]")!;
    expect(within(problem as HTMLElement).getByText("Repainting")).toBeInTheDocument();
    expect(within(problem as HTMLElement).getByText("Fri 25 Dec 10:00–12:00")).toBeInTheDocument();
    next(dialog);
    expect(dialog.queryByRole("heading", { name: "Why?" })).toBeNull();
  });

  it("manager_pressesAFreeDayInTheTwoWeeksToBlockIt", async () => {
    resourcePageAs("MANAGER", []);
    const twoWeeks = await screen.findByRole("list", { name: "The next two weeks" });
    fireEvent.click(within(twoWeeks).getByRole("button", { name: "Block Thu 24 Dec" }));
    const dialog = within(await screen.findByRole("dialog"));
    expect(await dialog.findByRole("heading", { name: "When?" })).toBeInTheDocument();
    expect(dialog.getByRole("button", { name: /Thu 24 Dec/ })).toBeInTheDocument();
  });

  it("manager_isShownWhyTheAPIRefusedTheBlock", async () => {
    const clash = "This overlaps the booking for Nimal Perera at Fri 25 Dec, 10:00";
    resourcePageAs("MANAGER", [], {
      "POST /v1/blocked-times": () => apiError(409, "tt_ven_014", clash),
    });
    const dialog = await openBlock();
    fireEvent.click(await dialog.findByRole("button", { name: "Fri 25 Dec" }));
    next(dialog);
    fireEvent.click(await dialog.findByRole("button", { name: "Block" }));
    expect((await dialog.findByText(clash)).closest("[role=alert]")).not.toBeNull();
  });

  it("manager_unblocksATime", async () => {
    const fetch = resourcePageAs("MANAGER", [repainting]);
    fireEvent.click(
      await screen.findByRole("button", { name: "Unblock Fri, 25 Dec 2026 · 10:00–12:00" }),
    );
    await waitFor(() =>
      expect(screen.queryByText("Fri, 25 Dec 2026 · 10:00–12:00")).not.toBeInTheDocument(),
    );
    expect(requestsOf(fetch, "DELETE")).toHaveLength(1);
  });
});
