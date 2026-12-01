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
const page = (content: object[]) => ({
  content,
  page: 0,
  size: 100,
  totalElements: content.length,
  totalPages: 1,
});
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
  openingHours: [{ weekday: 1, opens: "06:00", closes: "22:00" }],
  active: true,
  createdAt: "2026-11-22T04:00:00.000Z",
  updatedAt: "2026-11-22T04:00:00.000Z",
};

const ok = (data: unknown) => Response.json({ status: 200, message: "success", data });
const venuePages = {
  "GET /v1/resources": page([]),
  "GET /v1/photos": page([]),
  "GET /v1/closed-dates": page([]),
};

const openAddForm = async () =>
  fireEvent.click(await screen.findByRole("button", { name: "Add a venue" }));
const next = () => fireEvent.click(screen.getByRole("button", { name: "Next" }));
const typeInto = (name: string, value: string) =>
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
function fillVenue(fields: { name: string; address: string; phone: string }) {
  typeInto("Name", fields.name);
  next();
  typeInto("Address", fields.address);
  fireEvent.change(screen.getByLabelText(/^Phone number/), { target: { value: fields.phone } });
  next();
}
/** Moves a slider thumb the way arrow keys or a drag would: the value is minutes after midnight. */
const slide = (name: string, minute: number) =>
  fireEvent.change(screen.getByRole("slider", { name: new RegExp(`^${name}`) }), {
    target: { value: String(minute) },
  });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Add venue" }));
const postsOf = (fetch: ReturnType<typeof mockApi>) =>
  fetch.mock.calls
    .map(([request]) => request as Request)
    .filter((request) => request.method === "POST");
async function sentBody(fetch: ReturnType<typeof mockApi>) {
  await waitFor(() => expect(postsOf(fetch)).toHaveLength(1));
  return postsOf(fetch)[0]!.clone().json();
}

describe("VEN-01 add a venue from the Staff Console", () => {
  it("owner_addsAVenueWithDifferentHoursEachDay", async () => {
    signInForTesting(PHONE);
    const sent: unknown[] = [];
    let venues: object[] = [];
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/venues": () => ok(page(venues)),
      "GET /v1/venues/3": arena,
      ...venuePages,
      "POST /v1/venues": async (request: Request) => {
        sent.push(await request.json());
        venues = [arena];
        return Response.json({ status: 201, message: "success", data: arena }, { status: 201 });
      },
    });
    renderApp("/venues");
    await openAddForm();

    fillVenue({ name: "City Arena", address: "12 Galle Road, Colombo", phone: "011 234 5678" });
    fireEvent.click(screen.getByRole("switch", { name: "Same hours every day" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Open on Sunday" }));
    slide("Saturday closes", 23 * 60 + 30);
    save();

    expect(
      await screen.findByRole("heading", { name: "City Arena", level: 2 }),
    ).toBeInTheDocument();
    expect(sent).toHaveLength(1);
    const body = sent[0] as { openingHours: { weekday: number; closes: string }[] };
    expect(body).toMatchObject({
      name: "City Arena",
      address: "12 Galle Road, Colombo",
      phone: "011 234 5678",
    });
    expect(body.openingHours.map((day) => day.weekday)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(body.openingHours.find((day) => day.weekday === 6)?.closes).toBe("23:30");
    expect(body.openingHours.find((day) => day.weekday === 5)?.closes).toBe("22:00");
  });

  it("owner_movesEveryDayTogetherWhenTheHoursAreTheSame", async () => {
    signInForTesting(PHONE);
    const fetch = mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/venues": page([]),
      "POST /v1/venues": () => apiError(500, "tt_htt_500", "stop here"),
    });
    renderApp("/venues");
    await openAddForm();
    fillVenue({ name: "Night Court", address: "Kandy", phone: "011 234 5678" });
    slide("Opens", 8 * 60);
    expect(screen.getByRole("slider", { name: /^Opens/ })).toHaveAttribute(
      "aria-valuetext",
      "08:00",
    );
    save();
    const body = (await sentBody(fetch)) as { openingHours: { opens: string; closes: string }[] };
    expect(body.openingHours).toHaveLength(7);
    expect(new Set(body.openingHours.map((day) => `${day.opens}-${day.closes}`))).toEqual(
      new Set(["08:00-22:00"]),
    );
  });

  it("owner_copiesThePhoneAndHoursOfAnotherVenue", async () => {
    signInForTesting(PHONE);
    const fetch = mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/venues": page([arena]),
      ...venuePages,
      "POST /v1/venues": () => apiError(500, "tt_htt_500", "stop here"),
    });
    renderApp("/venues");
    await screen.findByText("City Arena");
    await openAddForm();
    typeInto("Name", "City Arena Two");
    next();
    typeInto("Address", "3 Lake Road, Kandy");
    fireEvent.click(screen.getByRole("button", { name: "0112 345 678" }));
    next();
    fireEvent.click(screen.getByRole("button", { name: "Like City Arena" }));
    save();
    expect(await sentBody(fetch)).toEqual({
      name: "City Arena Two",
      address: "3 Lake Road, Kandy",
      phone: "0112 345 678",
      openingHours: arena.openingHours,
    });
  });

  it("owner_isToldTheNameIsTakenBeforeGoingOn", async () => {
    signInForTesting(PHONE);
    const fetch = mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/venues": page([arena]),
      ...venuePages,
    });
    renderApp("/venues");
    await screen.findByText("City Arena");
    await openAddForm();
    typeInto("Name", "city arena ");
    next();
    expect(await screen.findByText("Another venue already has this name")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Address" })).not.toBeInTheDocument();
    expect(postsOf(fetch)).toHaveLength(0);
  });

  it("owner_seesATakenNameAsTheyTypeAndItClearsWhenChanged", async () => {
    signInForTesting(PHONE);
    mockApi({ "GET /v1/me": meAs("OWNER"), "GET /v1/venues": page([arena]), ...venuePages });
    renderApp("/venues");
    await screen.findByText("City Arena");
    await openAddForm();
    typeInto("Name", "City Arena");
    expect(screen.getByText("Another venue already has this name")).toBeInTheDocument();
    typeInto("Name", "City Arena Two");
    expect(screen.queryByText("Another venue already has this name")).not.toBeInTheDocument();
    next();
    expect(await screen.findByRole("textbox", { name: "Address" })).toBeInTheDocument();
  });

  it("owner_withAnUnfinishedPhone_staysOnWhereUntilItIsWhole", async () => {
    signInForTesting(PHONE);
    mockApi({ "GET /v1/me": meAs("OWNER"), "GET /v1/venues": page([arena]), ...venuePages });
    renderApp("/venues");
    await screen.findByText("City Arena");
    await openAddForm();
    typeInto("Name", "Lake Arena");
    next();
    typeInto("Address", "3 Lake Road, Kandy");
    const phone = () => screen.getByLabelText(/^Phone number/);
    fireEvent.change(phone(), { target: { value: "011 23" } });
    next();
    expect(await screen.findByText("Enter a phone number like 011 234 5678")).toBeInTheDocument();
    fireEvent.change(phone(), { target: { value: "011 234 5678" } });
    expect(screen.queryByText("Enter a phone number like 011 234 5678")).not.toBeInTheDocument();
    next();
    expect(await screen.findByText("When is it open?")).toBeInTheDocument();
  });

  it("owner_withNoVenue_isLedToAddTheirFirst", async () => {
    signInForTesting(PHONE);
    mockApi({ "GET /v1/me": meAs("OWNER"), "GET /v1/venues": page([]), ...venuePages });
    renderApp("/venues");
    expect(
      await screen.findByRole("heading", { name: "Set up your first venue" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Add a venue" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Add a venue" }));
    expect(await screen.findByRole("dialog", { name: "Add a venue" })).toBeInTheDocument();
  });

  it("frontDesk_withNoVenue_seesAnEmptyList", async () => {
    signInForTesting(PHONE);
    mockApi({ "GET /v1/me": meAs("FRONT_DESK"), "GET /v1/venues": page([]), ...venuePages });
    renderApp("/venues");
    expect(await screen.findByText("No venues yet.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add a venue" })).not.toBeInTheDocument();
  });

  it("owner_whoseNameWasTakenMeanwhile_isSentBackToTheName", async () => {
    signInForTesting(PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/venues": page([]),
      "POST /v1/venues": () => apiError(409, "tt_ven_002", "Another venue already has this name"),
    });
    renderApp("/venues");
    await openAddForm();
    fillVenue({ name: "City Arena", address: "Somewhere", phone: "011 234 5678" });
    save();
    expect(await screen.findByText("Another venue already has this name")).toBeInTheDocument();
    expect(await screen.findByRole("textbox", { name: "Name" })).toHaveValue("City Arena");
  });

  it("addVenue_needsAtLeastOneOpenDay", async () => {
    signInForTesting(PHONE);
    mockApi({ "GET /v1/me": meAs("OWNER"), "GET /v1/venues": page([]) });
    renderApp("/venues");
    await openAddForm();
    fillVenue({ name: "Night Court", address: "Kandy", phone: "011 234 5678" });
    for (const day of [
      "Monday",
      "Tuesday",
      "Wednesday",
      "Thursday",
      "Friday",
      "Saturday",
      "Sunday",
    ])
      fireEvent.click(screen.getByRole("checkbox", { name: `Open on ${day}` }));
    expect(screen.getByText("Pick at least one day it opens")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add venue" })).toBeDisabled();
  });

  it.each(["MANAGER", "FRONT_DESK"] as const)("%s_seesTheVenuesButCannotAddOne", async (role) => {
    signInForTesting(PHONE);
    mockApi({ "GET /v1/me": meAs(role), "GET /v1/venues": page([arena]) });
    renderApp("/venues");
    expect(await screen.findByText("City Arena")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Add a venue" })).not.toBeInTheDocument();
  });

  it("venueList_showsLoadingRowsUntilTheVenuesArrive", async () => {
    signInForTesting(PHONE);
    let answer: (reply: Response) => void = () => {};
    mockApi({
      "GET /v1/me": meAs("FRONT_DESK"),
      "GET /v1/venues": () =>
        new Promise<Response>((resolve) => (answer = resolve)) as unknown as Response,
    });
    renderApp("/venues");
    expect(await screen.findByRole("status", { name: "Loading venues" })).toBeInTheDocument();
    answer(Response.json({ status: 200, message: "success", data: page([arena]) }));
    expect(await screen.findByText("City Arena")).toBeInTheDocument();
    expect(screen.queryByRole("status", { name: "Loading venues" })).not.toBeInTheDocument();
  });

  it("everyStaffRole_seesTheVenuesLink", async () => {
    signInForTesting(PHONE);
    mockApi({ "GET /v1/me": meAs("FRONT_DESK"), "GET /v1/venues": page([]) });
    renderApp("/");
    const nav = await screen.findByRole("navigation", { name: "Main" });
    fireEvent.click(within(nav).getByRole("link", { name: "Venues" }));
    await waitFor(() =>
      expect(screen.getByRole("heading", { name: "Venues" })).toBeInTheDocument(),
    );
  });
});
