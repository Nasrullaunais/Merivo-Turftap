import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { StaffRole } from "@turftap/contract";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { apiError, mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";

const PHONE = "+94771234567";
// A Tuesday morning in Colombo.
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
const weekend = {
  id: 21,
  resourceId: 11,
  weekdays: [6, 7],
  startTime: "18:00",
  endTime: "22:00",
  price: { amount: 600_000, currency: "LKR" },
  ...times,
};

/** The resource page's other parts, which these tests don't look at. */
const pageParts = {
  "GET /v1/venues/3": arena,
  "GET /v1/resources": page([court]),
  "GET /v1/blocked-times": page([]),
  "GET /v1/photos": page([]),
  "GET /v1/closed-dates": page([]),
  "GET /v1/payments": page([]),
};

const bodiesOf = (fetch: ReturnType<typeof mockApi>, method: string) =>
  Promise.all(
    fetch.mock.calls
      .map(([request]) => request as Request)
      .filter((request) => request.method === method)
      .map((request) => request.clone().json()),
  );

/** Unfolds the add flow and returns it: queries inside it stay quick on a full page. */
async function openAddFlow() {
  const button = await screen.findByRole("button", { name: "Add a Price Rule" });
  fireEvent.click(button);
  return within(document.getElementById(button.getAttribute("aria-controls")!)!);
}
type Flow = Awaited<ReturnType<typeof openAddFlow>>;
const next = (flow: Flow) => fireEvent.click(flow.getByRole("button", { name: "Next" }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
});
afterEach(() => vi.useRealTimers());

describe("VEN-05 set prices", () => {
  it("frontDesk_readsTheDefaultPriceTheWeekAndEachRule", async () => {
    signInForTesting(PHONE);
    mockApi({
      ...pageParts,
      "GET /v1/me": meAs("FRONT_DESK"),
      "GET /v1/resources/11": court,
      "GET /v1/price-rules": page([weekend]),
    });
    renderApp("/resources/11");
    expect(await screen.findByRole("heading", { name: "Court 1" })).toBeInTheDocument();
    const week = await screen.findByRole("figure", { name: "Prices across the week" });
    expect(
      within(week).getByText("Saturday: 06:00–18:00 LKR 4,500, 18:00–22:00 LKR 6,000"),
    ).toBeInTheDocument();
    expect(within(week).getByText("Tuesday (Today): 06:00–22:00 LKR 4,500")).toBeInTheDocument();
    const rule = (await screen.findByRole("heading", { name: "Sat, Sun 18:00–22:00" })).closest(
      "li",
    )!;
    expect(within(rule).getByText("LKR 6,000")).toBeInTheDocument();
    expect(within(rule).getByText("1,500 more than the default")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add a Price Rule" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Raise the default price" })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Delete/ })).not.toBeInTheDocument();
  });

  it("manager_raisesTheDefaultPriceByOneStepAndSaves", async () => {
    signInForTesting(PHONE);
    let resource = court;
    const fetch = mockApi({
      ...pageParts,
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/resources/11": () => ok(resource),
      "PATCH /v1/resources/11": () => {
        resource = { ...court, price: { amount: 500_000, currency: "LKR" } };
        return ok(resource);
      },
      "GET /v1/price-rules": page([]),
    });
    renderApp("/resources/11");
    const field = await screen.findByLabelText(/^Default price per slot/);
    expect(field).toHaveValue("4500");
    fireEvent.click(screen.getByRole("button", { name: "Raise the default price" }));
    expect(field).toHaveValue("5000");
    expect(screen.getByText("Not saved yet")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save price" }));

    expect(await screen.findByText("Saved")).toBeInTheDocument();
    expect(await bodiesOf(fetch, "PATCH")).toEqual([
      { price: { amount: 500_000, currency: "LKR" } },
    ]);
  });

  it("defaultPrice_typedIsShownOnTheWeekBeforeSaving_andCancelPutsItBack", async () => {
    signInForTesting(PHONE);
    const fetch = mockApi({
      ...pageParts,
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/resources/11": court,
      "GET /v1/price-rules": page([]),
    });
    renderApp("/resources/11");
    const field = await screen.findByLabelText(/^Default price per slot/);
    fireEvent.change(field, { target: { value: "5200" } });
    const week = screen.getByRole("figure", { name: "Prices across the week" });
    expect(within(week).getByText("Monday: 06:00–22:00 LKR 5,200")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(field).toHaveValue("4500");
    expect(within(week).getByText("Monday: 06:00–22:00 LKR 4,500")).toBeInTheDocument();
    expect(await bodiesOf(fetch, "PATCH")).toEqual([]);
  });

  it("manager_addsAWeekendEveningPriceRuleOneQuestionAtATime", async () => {
    signInForTesting(PHONE);
    let rules: object[] = [];
    const fetch = mockApi({
      ...pageParts,
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/resources/11": court,
      "GET /v1/price-rules": () => ok(page(rules)),
      "POST /v1/price-rules": () => {
        rules = [weekend];
        return Response.json({ status: 201, message: "success", data: weekend }, { status: 201 });
      },
    });
    renderApp("/resources/11");
    await screen.findByText("No Price Rules yet.");
    const flow = await openAddFlow();
    fireEvent.click(await flow.findByRole("button", { name: "Weekend" }));
    next(flow);
    expect(await flow.findByRole("heading", { name: "What hours?" })).toBeInTheDocument();
    expect(flow.getByRole("button", { name: /^Evening/ })).toHaveAttribute("aria-pressed", "true");
    next(flow);
    fireEvent.click(
      // Money is written with a no-break space after the currency.
      await flow.findByRole("radio", { name: /^LKR\s6,000, 1,500 more than the default$/ }),
    );
    fireEvent.click(flow.getByRole("button", { name: "Add Price Rule" }));

    expect(await screen.findByRole("heading", { name: "Sat, Sun 18:00–22:00" })).toBeVisible();
    expect(await bodiesOf(fetch, "POST")).toEqual([
      {
        resourceId: 11,
        weekdays: [6, 7],
        startTime: "18:00",
        endTime: "22:00",
        price: { amount: 600_000, currency: "LKR" },
      },
    ]);
  });

  it("addPriceRule_asksForADayAndAPriceBeforeSaving", async () => {
    signInForTesting(PHONE);
    const fetch = mockApi({
      ...pageParts,
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/resources/11": court,
      "GET /v1/price-rules": page([]),
    });
    renderApp("/resources/11");
    const flow = await openAddFlow();
    await flow.findByRole("heading", { name: "Which days?" });
    next(flow);
    expect(await screen.findByText("Choose at least one day")).toBeInTheDocument();
    fireEvent.click(flow.getByRole("checkbox", { name: "Mon" }));
    next(flow);
    await flow.findByRole("heading", { name: "What hours?" });
    next(flow);
    await flow.findByRole("heading", { name: "How much per slot?" });
    fireEvent.click(flow.getByRole("button", { name: "Add Price Rule" }));
    expect(await screen.findByText("Enter whole rupees above 0, such as 4500")).toBeVisible();
    expect(await bodiesOf(fetch, "POST")).toEqual([]);
  });

  it("addPriceRule_namesTheRuleItOverlapsAndWontMoveOn", async () => {
    signInForTesting(PHONE);
    mockApi({
      ...pageParts,
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/resources/11": court,
      "GET /v1/price-rules": page([weekend]),
    });
    renderApp("/resources/11");
    const flow = await openAddFlow();
    fireEvent.click(await flow.findByRole("checkbox", { name: "Sat" }));
    next(flow);
    // The usual evening is taken on Saturday, so a free window is offered first.
    expect(await flow.findByRole("button", { name: /^Daytime/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(flow.getByRole("button", { name: /^Evening/ }));
    expect(await screen.findByText("Overlaps Sat, Sun 18:00–22:00")).toBeInTheDocument();
    next(flow);
    expect(flow.queryByRole("heading", { name: "How much per slot?" })).toBeNull();
  });

  it("addPriceRule_offersTheFreeHoursWhenEveryUsualWindowIsTaken", async () => {
    signInForTesting(PHONE);
    const afternoons = { ...weekend, startTime: "08:00" };
    mockApi({
      ...pageParts,
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/resources/11": court,
      "GET /v1/price-rules": page([afternoons]),
    });
    renderApp("/resources/11");
    const flow = await openAddFlow();
    fireEvent.click(await flow.findByRole("button", { name: "Weekend" }));
    next(flow);
    const free = await flow.findByRole("button", { name: /^Free hours/ });
    expect(free).toHaveAttribute("aria-pressed", "true");
    expect(free).toHaveTextContent("06:00–08:00");
    expect(flow.getByRole("button", { name: /^Evening, already has a Price Rule/ })).toBeVisible();
    next(flow);
    expect(await flow.findByRole("heading", { name: "How much per slot?" })).toBeInTheDocument();
  });

  it("addPriceRule_saysWhenTheDaysHaveNoHourLeftAndWontMoveOn", async () => {
    signInForTesting(PHONE);
    const allWeekend = { ...weekend, startTime: "06:00" };
    mockApi({
      ...pageParts,
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/resources/11": court,
      "GET /v1/price-rules": page([allWeekend]),
    });
    renderApp("/resources/11");
    const flow = await openAddFlow();
    fireEvent.click(await flow.findByRole("button", { name: "Weekend" }));
    expect(
      await flow.findByText("Price Rules already cover every hour on Sat, Sun"),
    ).toBeInTheDocument();
    next(flow);
    expect(flow.queryByRole("heading", { name: "What hours?" })).toBeNull();
    fireEvent.click(flow.getByRole("button", { name: "Weekdays" }));
    next(flow);
    expect(await flow.findByRole("heading", { name: "What hours?" })).toBeInTheDocument();
  });

  it("addPriceRule_hoursMoveOnlyByTheStartInterval", async () => {
    signInForTesting(PHONE);
    mockApi({
      ...pageParts,
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/resources/11": { ...court, startIntervalMinutes: 60 },
      "GET /v1/price-rules": page([]),
    });
    renderApp("/resources/11");
    const flow = await openAddFlow();
    fireEvent.click(await flow.findByRole("checkbox", { name: "Mon" }));
    next(flow);
    const from = await flow.findByRole("slider", { name: /^From/ });
    expect(from).toHaveAttribute("aria-valuetext", "18:00");
    fireEvent.keyDown(from, { key: "ArrowLeft" });
    await waitFor(() => expect(from).toHaveAttribute("aria-valuetext", "17:00"));
  });

  it("manager_isToldWhenTheAPIRefusesARule", async () => {
    signInForTesting(PHONE);
    mockApi({
      ...pageParts,
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/resources/11": court,
      "GET /v1/price-rules": page([]),
      "POST /v1/price-rules": () =>
        apiError(409, "tt_ven_006", "This overlaps the Price Rule for Sat, Sun 18:00–22:00"),
    });
    renderApp("/resources/11");
    const flow = await openAddFlow();
    fireEvent.click(await flow.findByRole("checkbox", { name: "Sat" }));
    next(flow);
    await flow.findByRole("heading", { name: "What hours?" });
    next(flow);
    fireEvent.click(await flow.findByRole("radio", { name: /^LKR\s6,000/ }));
    fireEvent.click(flow.getByRole("button", { name: "Add Price Rule" }));
    expect(
      await screen.findByText("This overlaps the Price Rule for Sat, Sun 18:00–22:00"),
    ).toBeInTheDocument();
  });

  it("manager_deletesAPriceRuleOnlyAfterSayingSo", async () => {
    signInForTesting(PHONE);
    let rules: object[] = [weekend];
    mockApi({
      ...pageParts,
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/resources/11": court,
      "GET /v1/price-rules": () => ok(page(rules)),
      "DELETE /v1/price-rules/21": () => {
        rules = [];
        return ok(null);
      },
    });
    renderApp("/resources/11");
    const trash = await screen.findByRole("button", {
      name: "Delete the Price Rule for Sat, Sun 18:00–22:00",
    });
    fireEvent.click(trash);
    const ask = within(await screen.findByRole("alertdialog"));
    expect(ask.getByText(/instead of LKR\s6,000/)).toBeInTheDocument();
    fireEvent.click(ask.getByRole("button", { name: "Keep it" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(screen.getByRole("heading", { name: "Sat, Sun 18:00–22:00" })).toBeInTheDocument();

    fireEvent.click(trash);
    fireEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("heading", { name: "Sat, Sun 18:00–22:00" })).toBeNull(),
    );
  });
});
