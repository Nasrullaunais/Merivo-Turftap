import type { Membership, MembershipPlan } from "@turftap/contract/client";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { apiError, mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";

const PHONE = "+94771234567";
// 08:30 on Wednesday 20 Jan 2027 in Colombo.
const NOW = "2027-01-20T03:00:00.000Z";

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
const times = { createdAt: "2027-01-15T04:00:00.000Z", updatedAt: "2027-01-15T04:00:00.000Z" };
const gym = {
  id: 4,
  name: "Kandy Fitness",
  description: null,
  address: "5 Peradeniya Road, Kandy",
  phone: "+94812345678",
  timeZone: "Asia/Colombo",
  bankAccount: null,
  advancePercent: 100,
  paymentTimeLimitMinutes: 30,
  cancellationCutOffHours: 6,
  payAtVenue: false,
  seriesPaymentDaysBefore: 2,
  hasGym: true,
  openingHours: [],
  active: true,
  ...times,
};
const monthly: MembershipPlan = {
  id: 21,
  venueId: 4,
  name: "Gym monthly",
  lengthCount: 1,
  lengthUnit: "MONTHS",
  price: lkr(5_000),
  active: true,
  ...times,
};
const tenDays: MembershipPlan = {
  ...monthly,
  id: 22,
  name: "10-day pass",
  lengthCount: 10,
  lengthUnit: "DAYS",
  price: lkr(2_000),
};

const membership = (fields: Partial<Membership> & Pick<Membership, "id">): Membership => ({
  venueId: 4,
  planId: 21,
  planName: "Gym monthly",
  customerId: fields.id,
  customerName: "Saman Perera",
  customerPhone: "+94770001111",
  startsOn: "2027-01-15",
  endsOn: "2027-02-14",
  status: "ACTIVE",
  channel: "CONSOLE",
  price: lkr(5_000),
  amountDue: lkr(0),
  paid: lkr(0),
  balance: lkr(5_000),
  expiresAt: null,
  cancelReason: null,
  bankAccount: null,
  ...times,
  ...fields,
});

const saman = membership({ id: 51 });
const nimali = membership({
  id: 52,
  customerName: "Nimali Silva",
  customerPhone: "+94770002222",
  startsOn: "2027-01-21",
  endsOn: "2027-01-30",
  planId: 22,
  planName: "10-day pass",
  status: "AWAITING_CHECK",
  amountDue: lkr(2_000),
  price: lkr(2_000),
  balance: lkr(2_000),
});
// Ends on Saturday, three days from today, with nothing after it yet.
const kasun = membership({
  id: 54,
  customerName: "Kasun Jayawardena",
  customerPhone: "+94770004444",
  startsOn: "2026-12-24",
  endsOn: "2027-01-23",
  paid: lkr(5_000),
  balance: lkr(0),
});
const ruwan = membership({
  id: 53,
  customerName: "Ruwan Fernando",
  customerPhone: "+94770003333",
  startsOn: "2026-12-01",
  endsOn: "2026-12-31",
  status: "ENDED",
  paid: lkr(5_000),
  balance: lkr(0),
});

const samansHistory = [
  {
    id: 1,
    subjectType: "membership",
    subjectId: 51,
    venueId: 4,
    action: "membership.created",
    changes: {
      status: [null, "ACTIVE"],
      planId: [null, 21],
      planName: [null, "Gym monthly"],
      price: [null, lkr(5_000)],
      startsOn: [null, "2027-01-15"],
      endsOn: [null, "2027-02-14"],
    },
    reason: null,
    actorType: "assistant",
    actorName: null,
    actorPhone: null,
    createdAt: "2027-01-15T04:00:00.000Z",
  },
];

type Fake = { sold: unknown[] };

const customerOf = (each: Membership) => ({
  id: each.customerId,
  name: each.customerName,
  phone: each.customerPhone,
  ...times,
});

/** Lists memberships as the API does: by customer, plan and status when asked. */
function mockMembershipApi(
  memberships: Membership[],
  { sell = (): Response | undefined => undefined, checkIns = [] as object[] } = {},
) {
  const fake: Fake = { sold: [] };
  const customers = [saman, kasun, ruwan].map(customerOf);
  mockApi({
    "GET /v1/me": {
      id: 1,
      phone: PHONE,
      name: "Desk",
      isPlatformAdmin: false,
      tenants: [myTenant({ id: 1, slug: "demo", name: "Demo Sports", role: "FRONT_DESK" })],
    },
    "GET /v1/events": () => new Response(new ReadableStream(), { status: 200 }),
    "GET /v1/payments": page([]),
    "GET /v1/bookings": page([]),
    "GET /v1/check-ins": (request: Request) => {
      const on = new URL(request.url).searchParams.get("on");
      return ok(page(on === "2027-01-20" ? checkIns : []));
    },
    "GET /v1/history": (request: Request) => {
      const query = new URL(request.url).searchParams;
      const isSamans = query.get("subjectType") === "membership" && query.get("subjectId") === "51";
      return ok(page(isSamans ? samansHistory : []));
    },
    "GET /v1/venues": page([gym]),
    "GET /v1/membership-plans": page([monthly, tenDays]),
    "GET /v1/customers": (request: Request) => {
      const phone = new URL(request.url).searchParams.get("phone");
      return ok(page(customers.filter((customer) => customer.phone === phone)));
    },
    "GET /v1/memberships": (request: Request) => {
      const query = new URL(request.url).searchParams;
      const is = (field: "customerId" | "planId" | "status", value: unknown) =>
        !query.has(field) || String(value) === query.get(field);
      return ok(
        page(
          memberships.filter(
            (each) =>
              is("customerId", each.customerId) &&
              is("planId", each.planId) &&
              is("status", each.status),
          ),
        ),
      );
    },
    "POST /v1/memberships": async (request: Request) => {
      const body = (await request.json()) as {
        planId: number;
        startsOn: string;
        walkIn: { customerName: string };
      };
      fake.sold.push(body);
      const refused = sell();
      if (refused) return refused;
      const plan = body.planId === tenDays.id ? tenDays : monthly;
      const sold = membership({
        id: 60,
        customerName: body.walkIn.customerName,
        customerPhone: "+94771112222",
        planId: plan.id,
        planName: plan.name,
        startsOn: body.startsOn,
        endsOn: "2027-01-29",
        price: plan.price,
        paid: plan.price,
        balance: lkr(0),
      });
      memberships.push(sold);
      return ok(sold, 201);
    },
  });
  signInForTesting(PHONE);
  return fake;
}

const card = (name: string) => screen.findByRole("article", { name });
const cardNames = () =>
  within(screen.getByRole("list", { name: "Memberships" }))
    .getAllByRole("article")
    .map((each) => each.getAttribute("aria-label"));

async function openGym() {
  renderApp("/gym");
  return screen.findAllByRole("article");
}

async function openSellForm() {
  await openGym();
  fireEvent.click(within(hero()).getByRole("button", { name: "Sell a membership" }));
  return within(await screen.findByRole("dialog", { name: "Sell a membership" }));
}

const hero = () => screen.getByRole("region", { name: "Gym" });
const question = (form: ReturnType<typeof within>, name: string) =>
  form.findByRole("heading", { name, level: 3 });

async function answerWho(form: ReturnType<typeof within>, phone: string, newName?: string) {
  await question(form, "Who");
  fireEvent.change(form.getByRole("textbox", { name: "Phone or name" }), {
    target: { value: phone },
  });
  if (newName)
    fireEvent.change(await form.findByRole("textbox", { name: "Name" }), {
      target: { value: newName },
    });
  else await form.findByRole("button", { name: "Someone else" });
  fireEvent.click(form.getByRole("button", { name: "Next" }));
  await question(form, "Payment");
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(NOW));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("MEM-03 the Gym page", () => {
  it("cards_showPlanDatesDaysLeftAndTheOneNextStep", async () => {
    mockMembershipApi([saman, nimali, ruwan]);
    renderApp("/gym");

    const owing = within(await card("Saman Perera"));
    expect(owing.getByText("Gym monthly")).toBeInTheDocument();
    expect(owing.getByText("15 Jan – 14 Feb 2027")).toBeInTheDocument();
    expect(owing.getByRole("meter")).toHaveAttribute("aria-valuetext", "25 days left");
    expect(owing.getByText("Balance LKR 5,000")).toBeInTheDocument();
    expect(owing.getByRole("button", { name: "Take cash" })).toBeInTheDocument();

    const waiting = within(await card("Nimali Silva"));
    expect(waiting.getByText("Waiting for receipt check")).toBeInTheDocument();
    expect(waiting.queryByRole("meter")).toBeNull();
    expect(waiting.queryByText(/^Balance/)).toBeNull();
    expect(waiting.getByRole("link", { name: "Check receipt" })).toHaveAttribute(
      "href",
      "/receipt-checks",
    );

    const ended = within(await card("Ruwan Fernando"));
    expect(ended.getByText("Ended")).toBeInTheDocument();
    expect(ended.getByText("Paid")).toBeInTheDocument();
    expect(ended.getByRole("button", { name: "Renew" })).toBeInTheDocument();
  });

  it("list_putsReceiptsToCheckFirst_andFinishedOnesLast", async () => {
    mockMembershipApi([ruwan, kasun, saman, nimali]);
    await openGym();

    expect(cardNames()).toEqual([
      "Nimali Silva",
      "Saman Perera",
      "Kasun Jayawardena",
      "Ruwan Fernando",
    ]);
  });

  it("hero_showsWhoIsInToday", async () => {
    mockMembershipApi([saman], {
      checkIns: [
        {
          id: 7,
          venueId: 4,
          membershipId: 51,
          planName: "Gym monthly",
          customerId: 51,
          customerName: "Saman Perera",
          customerPhone: "+94770001111",
          checkedInOn: "2027-01-20",
          checkedInAt: "2027-01-20T02:45:00.000Z",
          createdBy: 1,
        },
      ],
    });
    await openGym();

    const faces = within(await within(hero()).findByRole("list", { name: "Checked in today" }));
    expect(faces.getAllByRole("listitem")).toHaveLength(1);
    expect(faces.getByText("Saman Perera at 08:15")).toBeInTheDocument();
  });

  it("heroNeed_showsOnlyThoseMemberships", async () => {
    mockMembershipApi([saman, nimali, kasun, ruwan]);
    await openGym();
    const needs = within(within(hero()).getByRole("group", { name: "Needs you" }));
    expect(needs.getByRole("button", { name: "1 receipt to check" })).toBeInTheDocument();
    expect(needs.getByRole("button", { name: "1 owes a Balance" })).toBeInTheDocument();

    fireEvent.click(needs.getByRole("button", { name: "1 ending this week" }));

    await waitFor(() => expect(cardNames()).toEqual(["Kasun Jayawardena"]));
    expect(screen.getByRole("button", { name: /^Ending soon/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("heroReceipts_showOnlyThoseWaitingForACheck_notThoseWaitingForPayment", async () => {
    const unpaid = membership({
      id: 58,
      customerName: "Dilani Wickramasinghe",
      status: "AWAITING_PAYMENT",
      paid: lkr(0),
      balance: lkr(5_000),
    });
    mockMembershipApi([saman, nimali, unpaid]);
    await openGym();

    fireEvent.click(within(hero()).getByRole("button", { name: "1 receipt to check" }));

    await waitFor(() => expect(cardNames()).toEqual(["Nimali Silva"]));
    expect(screen.getByRole("button", { name: /^Waiting for receipt check/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: /^Waiting for payment/ }));
    await waitFor(() => expect(cardNames()).toEqual(["Dilani Wickramasinghe"]));
  });

  it("nothingWaiting_heroSaysAllClear", async () => {
    mockMembershipApi([membership({ id: 51, paid: lkr(5_000), balance: lkr(0) })]);
    await openGym();

    expect(within(hero()).getByText("All clear")).toBeInTheDocument();
  });

  it("chips_filterTheList_andEmptyOnesStayHidden", async () => {
    mockMembershipApi([saman, nimali, ruwan]);
    await openGym();
    const chips = within(screen.getByRole("group", { name: "Show memberships" }));
    expect(chips.queryByRole("button", { name: /^Ending soon/ })).toBeNull();

    fireEvent.click(chips.getByRole("button", { name: /^Ended or cancelled/ }));

    await waitFor(() => expect(cardNames()).toEqual(["Ruwan Fernando"]));
    expect(screen.getByText("1 of 3 memberships")).toBeInTheDocument();
  });

  it("search_findsAMembershipByPhoneNumberAsTyped", async () => {
    mockMembershipApi([saman, nimali, ruwan]);
    await openGym();

    fireEvent.change(screen.getByPlaceholderText("Search"), {
      target: { value: "077 000 2222" },
    });

    await waitFor(() => expect(cardNames()).toEqual(["Nimali Silva"]));
    expect(screen.getByText("1 of 3 memberships")).toBeInTheDocument();
  });

  it("deskSale_newCustomerPaysCash_andTheMembershipLandsInTheList", async () => {
    const fake = mockMembershipApi([saman]);
    const form = await openSellForm();

    await question(form, "Which plan");
    fireEvent.click(form.getByRole("button", { name: /10-day pass/ }));
    await answerWho(form, "077 111 2222", "Amali Perera");
    fireEvent.click(form.getByRole("radio", { name: "Paid in cash" }));

    const summary = within(form.getByRole("region", { name: "10-day pass" }));
    expect(summary.getByText("Wed 20 Jan → Fri 29 Jan")).toBeInTheDocument();
    expect(summary.getByText("Balance").nextElementSibling).toHaveTextContent("LKR 0");
    fireEvent.click(form.getByRole("button", { name: "Sell membership" }));

    expect(await card("Amali Perera")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(fake.sold).toEqual([
      {
        planId: 22,
        startsOn: "2027-01-20",
        walkIn: { customerName: "Amali Perera", customerPhone: "077 111 2222", payment: "CASH" },
      },
    ]);
  });

  it("planCard_startsTheSaleWithThatPlan_andALaterStartCanBePicked", async () => {
    const fake = mockMembershipApi([saman]);
    await openGym();

    const plan = within(await screen.findByRole("article", { name: "10-day pass" }));
    fireEvent.click(plan.getByRole("button", { name: "Sell 10-day pass" }));
    const form = within(await screen.findByRole("dialog", { name: "Sell a membership" }));
    await answerWho(form, "077 000 1111");
    fireEvent.click(form.getByRole("button", { name: "Change Starts today" }));
    await question(form, "Starts");
    fireEvent.click(form.getByRole("button", { name: "Mon 25 Jan" }));

    await question(form, "Payment");
    expect(form.getByText("Mon 25 Jan → Wed 3 Feb")).toBeInTheDocument();
    fireEvent.click(form.getByRole("button", { name: "Sell membership" }));
    await waitFor(() => expect(fake.sold).toHaveLength(1));
    expect(fake.sold[0]).toMatchObject({ planId: 22, startsOn: "2027-01-25" });
  });

  it("renew_opensOnPayment_startingTheDayAfterTheCurrentOneEnds", async () => {
    const fake = mockMembershipApi([saman, kasun]);
    await openGym();

    fireEvent.click(within(await card("Kasun Jayawardena")).getByRole("button", { name: "Renew" }));

    const form = within(await screen.findByRole("dialog", { name: "Sell a membership" }));
    await question(form, "Payment");
    expect(await form.findByText("Sun 24 Jan → Tue 23 Feb")).toBeInTheDocument();
    expect(form.getByText("Renewal: the current one ends Sat 23 Jan")).toBeInTheDocument();
    expect(form.getByText("Balance").nextElementSibling).toHaveTextContent("LKR 5,000");
    fireEvent.click(form.getByRole("button", { name: "Sell membership" }));

    await waitFor(() => expect(fake.sold).toHaveLength(1));
    expect(fake.sold[0]).toMatchObject({
      planId: 21,
      startsOn: "2027-01-24",
      walkIn: { customerName: "Kasun Jayawardena", payment: "PAY_LATER" },
    });
  });

  it("deskSale_refused_saysWhyAndKeepsTheForm", async () => {
    mockMembershipApi([saman], {
      sell: () =>
        apiError(
          409,
          "tt_mem_007",
          "This customer already has this plan for some of those days. Cancel that one first",
        ),
    });
    const form = await openSellForm();

    await question(form, "Which plan");
    fireEvent.click(form.getByRole("button", { name: /Gym monthly/ }));
    await answerWho(form, "077 111 2222", "Amali Perera");
    fireEvent.click(form.getByRole("button", { name: "Sell membership" }));

    expect(
      await form.findByText(
        "This customer already has this plan for some of those days. Cancel that one first",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("dialog", { name: "Sell a membership" })).toBeInTheDocument();
  });

  it("noMemberships_offersTheSale", async () => {
    mockMembershipApi([]);
    renderApp("/gym");

    expect(await screen.findByText("No memberships yet.")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Sell a membership" })).toHaveLength(2);
  });
});

describe("HIS-02 a membership's History", () => {
  it("card_opensTheMembershipWithWhatHappenedToIt", async () => {
    mockMembershipApi([saman, nimali]);
    renderApp("/gym");
    const card = within(await screen.findByRole("article", { name: "Saman Perera" }));

    fireEvent.click(card.getByRole("button", { name: "Saman Perera" }));

    const details = within(await screen.findByRole("dialog", { name: "Saman Perera" }));
    expect(details.getByText("15 Jan – 14 Feb 2027")).toBeInTheDocument();
    const balance = within(details.getByText("Balance").closest("div")!);
    expect(balance.getByText("LKR 5,000")).toBeInTheDocument();
    const sold = within(await details.findByRole("listitem"));
    expect(sold.getByText("Membership sold")).toBeInTheDocument();
    expect(sold.getByText("by Assistant")).toBeInTheDocument();
    expect(sold.getByText("Gym monthly")).toBeInTheDocument();
    expect(sold.getByText("Fri 15 Jan")).toBeInTheDocument();
    expect(sold.queryByText("21")).toBeNull();
  });
});
