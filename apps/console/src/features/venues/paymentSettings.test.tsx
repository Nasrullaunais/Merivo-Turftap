import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { StaffRole } from "@turftap/contract";
import { describe, expect, it } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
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
const arena = {
  id: 3,
  name: "City Arena",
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
  hasGym: false,
  openingHours: [],
  active: true,
  createdAt: "2026-11-22T04:00:00.000Z",
  updatedAt: "2026-11-22T04:00:00.000Z",
};
const bankAccount = {
  bankName: "Bank of Ceylon",
  branch: "Kollupitiya",
  accountName: "City Arena (Pvt) Ltd",
  accountNumber: "0071 2345 678",
};

function venuePageAs(role: StaffRole, venue: object = arena, others: object[] = []) {
  let current = venue;
  const fetch = mockApi({
    "GET /v1/me": meAs(role),
    "GET /v1/venues": page([venue, ...others]),
    "GET /v1/venues/3": () => ok(current),
    "GET /v1/resources": page([]),
    "GET /v1/photos": page([]),
    "GET /v1/closed-dates": page([]),
    "PATCH /v1/venues/3": async (request: Request) => {
      current = { ...current, ...(await request.clone().json()) };
      return ok(current);
    },
  });
  signInForTesting(PHONE);
  renderApp("/venues/3");
  return fetch;
}

const patchesOf = (fetch: ReturnType<typeof mockApi>) =>
  Promise.all(
    fetch.mock.calls
      .map(([request]) => request as Request)
      .filter((request) => request.method === "PATCH")
      .map((request) => request.clone().json()),
  );

const openEditor = async () =>
  fireEvent.click(await screen.findByRole("button", { name: "Change how customers pay" }));
const group = (name: string) => within(screen.getByRole("radiogroup", { name }));
const pick = (groupName: string, option: string | RegExp) =>
  fireEvent.click(group(groupName).getByRole("radio", { name: option }));
const field = (name: string | RegExp) => screen.getByRole("textbox", { name });
const type = (name: string | RegExp, value: string) =>
  fireEvent.change(field(name), { target: { value } });
const save = () => fireEvent.click(screen.getByRole("button", { name: "Save payment settings" }));

const startSetUp = async () =>
  fireEvent.click(await screen.findByRole("button", { name: /^No bank account yet/ }));
const choose = (way: RegExp) => fireEvent.click(screen.getByRole("button", { name: way }));
const next = () => fireEvent.click(screen.getByRole("button", { name: "Next" }));

function fillBankAccount() {
  pick("Bank", bankAccount.bankName);
  type(/^Branch/, bankAccount.branch);
  type("Account name", bankAccount.accountName);
  type("Account number", bankAccount.accountNumber);
}

describe("VEN-03 venue payment settings", () => {
  it("owner_setsTheBankAccountAndAnAdvance_oneQuestionAtATime", async () => {
    const fetch = venuePageAs("OWNER");
    await startSetUp();
    expect(
      await screen.findByRole("heading", { name: "How do customers pay?" }),
    ).toBeInTheDocument();
    choose(/^Bank transfer/);
    expect(
      await screen.findByRole("heading", { name: "Which account do they pay into?" }),
    ).toBeInTheDocument();
    fillBankAccount();
    next();
    expect(
      await screen.findByRole("heading", { name: "What do they pay, and by when?" }),
    ).toBeInTheDocument();
    pick("Paid when booking online", "25%");
    pick("Time to send a receipt", "Other");
    type("Payment Time Limit (minutes)", "45");
    pick("Customers can cancel up to", "12 hours before");
    pick("Ask for each Repeat Series Advance", "3 days before");
    save();
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Payment settings saved. They apply to new bookings.",
    );
    expect(await patchesOf(fetch)).toEqual([
      {
        payAtVenue: false,
        bankAccount,
        advancePercent: 25,
        paymentTimeLimitMinutes: 45,
        cancellationCutOffHours: 12,
        seriesPaymentDaysBefore: 3,
      },
    ]);
    expect(
      screen.getByText("Customers pay a 25% Advance when they book online."),
    ).toBeInTheDocument();
  });

  it("owner_typesABankThatIsNotInTheList", async () => {
    const fetch = venuePageAs("OWNER");
    await openEditor();
    choose(/^Bank transfer/);
    fillBankAccount();
    pick("Bank", "Other bank");
    type("Other bank", "Nations Trust Bank");
    next();
    await screen.findByRole("heading", { name: "What do they pay, and by when?" });
    save();
    await waitFor(async () =>
      expect(await patchesOf(fetch)).toEqual([
        expect.objectContaining({
          bankAccount: { ...bankAccount, bankName: "Nations Trust Bank" },
        }),
      ]),
    );
  });

  it("owner_turnsOnPayAtVenueWithoutBankDetailsOrAnAdvance", async () => {
    const fetch = venuePageAs("OWNER");
    await openEditor();
    choose(/^Pay at Venue/);
    expect(
      await screen.findByRole("heading", { name: "Until when can they cancel?" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("radiogroup", { name: "Bank" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("radiogroup", { name: "Paid when booking online" }),
    ).not.toBeInTheDocument();
    pick("Customers can cancel up to", "12 hours before");
    save();
    expect(
      await screen.findByText(
        "Customers pay everything at the venue. Online bookings are confirmed straight away.",
      ),
    ).toBeInTheDocument();
    expect(await patchesOf(fetch)).toEqual([{ payAtVenue: true, cancellationCutOffHours: 12 }]);
  });

  it("owner_turningPayAtVenueOffShowsTheSavedBankDetailsAgain", async () => {
    venuePageAs("OWNER", { ...arena, bankAccount, payAtVenue: true });
    await openEditor();
    expect(group("How customers pay").getByRole("radio", { name: /^Pay at Venue/ })).toBeChecked();
    expect(screen.queryByRole("textbox", { name: "Account number" })).not.toBeInTheDocument();
    pick("How customers pay", /^Bank transfer/);
    expect(field("Account number")).toHaveValue(bankAccount.accountNumber);
    expect(group("Bank").getByRole("radio", { name: bankAccount.bankName })).toBeChecked();
  });

  it("owner_choosingTheFullAmountSendsOneHundredPercent", async () => {
    const fetch = venuePageAs("OWNER", { ...arena, bankAccount, advancePercent: 30 });
    await openEditor();
    expect(field("Advance (%)")).toHaveValue("30");
    pick("Paid when booking online", "Full amount");
    type(/^Branch/, "");
    save();
    await waitFor(async () =>
      expect(await patchesOf(fetch)).toEqual([
        expect.objectContaining({
          bankAccount: { ...bankAccount, branch: null },
          advancePercent: 100,
        }),
      ]),
    );
  });

  it("owner_isToldWhenTheAdvanceIsNotBelowOneHundred", async () => {
    const fetch = venuePageAs("OWNER", { ...arena, bankAccount });
    await openEditor();
    pick("Paid when booking online", "Other");
    type("Advance (%)", "100");
    save();
    expect(await screen.findByText("Enter a whole number from 1 to 99")).toBeInTheDocument();
    expect(await patchesOf(fetch)).toEqual([]);
  });

  it("owner_isToldWhenTheAccountNumberHasLetters", async () => {
    const fetch = venuePageAs("OWNER");
    await openEditor();
    choose(/^Bank transfer/);
    fillBankAccount();
    type("Account number", "ABC-123");
    next();
    expect(
      await screen.findByText("Use digits, with spaces or dashes if you like"),
    ).toBeInTheDocument();
    expect(field("Account number")).toHaveFocus();
    expect(screen.queryByRole("radiogroup", { name: "Paid when booking online" })).toBeNull();
    expect(await patchesOf(fetch)).toEqual([]);
  });

  it("owner_pressingNextWithNothingFilled_showsWhatIsMissing", async () => {
    venuePageAs("OWNER");
    await openEditor();
    choose(/^Bank transfer/);
    next();
    for (const missing of ["Pick the bank", "Add the account name", "Add the account number"])
      expect(await screen.findByText(missing)).toBeInTheDocument();
    pick("Bank", "Sampath Bank");
    expect(screen.queryByText("Pick the bank")).not.toBeInTheDocument();
  });

  it("owner_goesBackToAnAnsweredQuestionFromTheLineOnTop", async () => {
    const fetch = venuePageAs("OWNER");
    await openEditor();
    choose(/^Bank transfer/);
    fireEvent.click(await screen.findByRole("button", { name: /Bank transfer$/ }));
    choose(/^Pay at Venue/);
    await screen.findByRole("heading", { name: "Until when can they cancel?" });
    save();
    await waitFor(async () =>
      expect(await patchesOf(fetch)).toEqual([{ payAtVenue: true, cancellationCutOffHours: 6 }]),
    );
  });

  it("manager_cannotSetUpPaymentsFromTheEmptyCard", async () => {
    venuePageAs("MANAGER");
    expect(await screen.findByText("No bank account yet")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^No bank account yet/ })).not.toBeInTheDocument();
  });

  it("owner_copiesAnotherVenuesSettingsButKeepsThisCutOff", async () => {
    const riders = {
      ...arena,
      id: 4,
      name: "Riders Arena",
      bankAccount,
      advancePercent: 50,
      paymentTimeLimitMinutes: 60,
      cancellationCutOffHours: 24,
      seriesPaymentDaysBefore: 5,
    };
    const fetch = venuePageAs("OWNER", arena, [riders]);
    await openEditor();
    fireEvent.click(await screen.findByRole("button", { name: "Like Riders Arena" }));
    save();
    await waitFor(async () =>
      expect(await patchesOf(fetch)).toEqual([
        {
          payAtVenue: false,
          bankAccount,
          advancePercent: 50,
          paymentTimeLimitMinutes: 60,
          cancellationCutOffHours: 6,
          seriesPaymentDaysBefore: 5,
        },
      ]),
    );
  });

  it("owner_cancelLeavesTheSettingsAsTheyWere", async () => {
    const fetch = venuePageAs("OWNER", { ...arena, bankAccount });
    await openEditor();
    pick("Paid when booking online", "50%");
    expect(screen.getByText("Not saved yet")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(
      await screen.findByText("Customers pay the full amount when they book online."),
    ).toBeInTheDocument();
    expect(await patchesOf(fetch)).toEqual([]);
  });

  it("frontDesk_seesTheSettingsToTellCustomersButCannotChangeThem", async () => {
    venuePageAs("FRONT_DESK", { ...arena, bankAccount, advancePercent: 30 });
    expect(await screen.findByText(bankAccount.accountNumber)).toBeInTheDocument();
    for (const shown of [bankAccount.bankName, bankAccount.branch, bankAccount.accountName])
      expect(screen.getByText(shown)).toBeInTheDocument();
    expect(
      screen.getByText("Customers pay a 30% Advance when they book online."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("They have 20 minutes to send a Transfer Receipt."),
    ).toBeInTheDocument();
    expect(screen.getByText("They can cancel up to 6 hours before the start.")).toBeInTheDocument();
    expect(
      screen.getByText("The Advance for each Repeat Series booking is asked for 2 days before it."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Change how customers pay" }),
    ).not.toBeInTheDocument();
  });

  it("frontDesk_atAPayAtVenueVenueSeesNoBankDetails", async () => {
    venuePageAs("FRONT_DESK", { ...arena, bankAccount, payAtVenue: true });
    expect(
      await screen.findByText(
        "Customers pay everything at the venue. Online bookings are confirmed straight away.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("They can cancel up to 6 hours before the start.")).toBeInTheDocument();
    expect(screen.queryByText(/Bank of Ceylon/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Transfer Receipt/)).not.toBeInTheDocument();
  });

  it("manager_seesWhenThereIsNoBankAccountYet", async () => {
    venuePageAs("MANAGER");
    expect(await screen.findByText("No bank account yet")).toBeInTheDocument();
    expect(screen.getByText("The Owner adds it here.")).toBeInTheDocument();
    expect(
      screen.getByText("Customers pay the full amount when they book online."),
    ).toBeInTheDocument();
  });
});
