import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import type { StaffRole } from "@turftap/contract";
import { describe, expect, it } from "vitest";

import { signInForTesting } from "../../lib/auth/session";
import { apiError, mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";

const OWNER_PHONE = "+94771234567";
const added = {
  id: 9,
  userId: 19,
  phone: "+94770001111",
  name: null,
  role: "MANAGER",
  allVenues: true,
  venueIds: [] as number[],
  createdAt: "2026-11-22T04:00:00.000Z",
  updatedAt: "2026-11-22T04:00:00.000Z",
};
const NEW_NAME = "Nadeesha Perera";
const addedNow = { ...added, name: NEW_NAME };
const owner = { ...added, id: 1, userId: 1, phone: OWNER_PHONE, name: "Demo Owner", role: "OWNER" };
const page = (content: object[]) => ({
  content,
  page: 0,
  size: 100,
  totalElements: content.length,
  totalPages: 1,
});
const meAs = (role: StaffRole) => ({
  id: 1,
  phone: OWNER_PHONE,
  name: "Demo Owner",
  isPlatformAdmin: false,
  tenants: [myTenant({ id: 1, slug: "demo", name: "Demo Sports", role })],
});
const created = (body: object) =>
  Response.json({ status: 201, message: "success", data: body }, { status: 201 });
const ok = (data: unknown) => Response.json({ status: 200, message: "success", data });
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
  createdAt: "2026-11-22T04:00:00.000Z",
  updatedAt: "2026-11-22T04:00:00.000Z",
});
const oneVenue = page([venue(2, "Colombo Arena")]);
const twoVenues = page([venue(2, "Colombo Arena"), venue(3, "Kandy Arena")]);
const methodsCalled = (fetch: ReturnType<typeof mockApi>) =>
  fetch.mock.calls.map(([request]) => (request as Request).method);

const openAddForm = async () =>
  fireEvent.click(await screen.findByRole("button", { name: "Add staff" }));
const addWindow = () => screen.getByRole("dialog", { name: "Add staff" });

async function answerPhone(phone: string) {
  fireEvent.change(within(addWindow()).getByRole("textbox", { name: /Phone number/ }), {
    target: { value: phone },
  });
  fireEvent.click(within(addWindow()).getByRole("button", { name: "Next" }));
}

async function answerName(name: string) {
  const field = await within(addWindow()).findByRole("textbox", { name: /Name/ });
  fireEvent.change(field, { target: { value: name } });
  fireEvent.click(within(addWindow()).getByRole("button", { name: "Next" }));
}

async function answerPhoneAndName(phone: string) {
  await answerPhone(phone);
  await answerName(NEW_NAME);
}

async function pickRole(role: string) {
  fireEvent.click(await within(addWindow()).findByRole("button", { name: role }));
}

async function addAManager() {
  signInForTesting(OWNER_PHONE);
  mockApi({
    "GET /v1/me": meAs("OWNER"),
    "GET /v1/staff": page([owner]),
    "GET /v1/venues": oneVenue,
    "GET /v1/payments": page([]),
    "POST /v1/staff": () => created(addedNow),
  });
  renderApp("/staff");
  await screen.findByText("Demo Owner");
  await openAddForm();
  await answerPhoneAndName("077 000 1111");
  await pickRole("Manager");
  fireEvent.click(await within(addWindow()).findByRole("button", { name: "Add staff" }));
}

describe("SIG-03 invite staff from the Staff Console", () => {
  it("owner_addsSomeoneByPhoneNameThenRole_andTheirCardLands", async () => {
    signInForTesting(OWNER_PHONE);
    const sent: unknown[] = [];
    let staff: object[] = [owner];
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": () => ok(page(staff)),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
      "POST /v1/staff": async (request: Request) => {
        sent.push(await request.json());
        staff = [owner, addedNow];
        return created(addedNow);
      },
    });
    renderApp("/staff");
    expect(await screen.findByText("Demo Owner")).toBeInTheDocument();
    await openAddForm();
    await answerPhoneAndName("077 000 1111");
    await pickRole("Manager");
    // With one venue there is nothing to pick, so the check comes next.
    expect(await within(addWindow()).findByRole("heading", { name: "Add them?" })).toBeVisible();
    fireEvent.click(within(addWindow()).getByRole("button", { name: "Add staff" }));

    expect(await screen.findByText("Nadeesha Perera is added as Manager.")).toHaveRole("status");
    expect(sent).toEqual([
      { phone: "077 000 1111", name: NEW_NAME, role: "MANAGER", allVenues: true, venueIds: [] },
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    const cards = screen.getByRole("list", { name: "Staff" });
    expect(await within(cards).findByText(NEW_NAME)).toBeInTheDocument();
    expect(within(cards).getByText("077 000 1111")).toBeInTheDocument();
  });

  it("addStaff_asksForANameBeforeTheRole", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    await openAddForm();
    await answerPhone("077 000 1111");
    expect(
      await within(addWindow()).findByRole("heading", { name: "What's their name?" }),
    ).toBeVisible();
    await answerName("   ");

    expect(await within(addWindow()).findByText("Enter their name")).toBeInTheDocument();
    expect(within(addWindow()).queryByRole("button", { name: "Manager" })).not.toBeInTheDocument();
  });

  it("addStaff_enterOnThePhone_leavesTheCursorInTheNameField", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    await openAddForm();
    const phone = within(addWindow()).getByRole("textbox", { name: /Phone number/ });
    fireEvent.change(phone, { target: { value: "077 000 1111" } });
    // As a browser does: unless the key is handled, Enter clicks Next with no pointer.
    if (fireEvent.keyDown(phone, { key: "Enter" })) {
      fireEvent.click(within(addWindow()).getByRole("button", { name: "Next" }));
    }

    const name = await within(addWindow()).findByRole("textbox", { name: /Name/ });
    await waitFor(() => expect(name).toHaveFocus());
  });

  it("afterAdding_sendOnWhatsApp_opensAChatWithThemHoldingTheSignInLink", async () => {
    await addAManager();
    const link = await screen.findByRole("link", { name: "Send on WhatsApp" });
    const message = `Hi Nadeesha Perera! I've added you to Demo Sports on TurfTap as Manager. Sign in at ${window.location.origin} with this phone number.`;
    expect(link).toHaveAttribute(
      "href",
      `https://wa.me/94770001111?text=${encodeURIComponent(message)}`,
    );
    expect(link).toHaveAttribute("target", "_blank");
  });

  it("afterAdding_copyMessage_putsTheSignInMessageOnTheClipboard", async () => {
    let clipboard = "";
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: async (text: string) => void (clipboard = text) },
    });
    await addAManager();
    fireEvent.click(await screen.findByRole("button", { name: "Copy message" }));
    expect(await screen.findByRole("button", { name: "Copied" })).toBeInTheDocument();
    expect(clipboard).toBe(
      `Hi Nadeesha Perera! I've added you to Demo Sports on TurfTap as Manager. Sign in at ${window.location.origin} with this phone number.`,
    );
  });

  it("afterAdding_copyMessage_withTheClipboardShut_selectsTheMessageToCopyByHand", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: () => Promise.reject(new DOMException("Denied", "NotAllowedError")) },
    });
    await addAManager();
    const copy = await screen.findByRole("button", { name: "Copy message" });
    // Focus settles back in the window after the form goes; moving it later would drop the selection.
    await waitFor(() =>
      expect(addWindow()).toContainElement(document.activeElement as HTMLElement),
    );
    fireEvent.click(copy);
    expect(await screen.findByText(/The message is selected/)).toBeInTheDocument();
    expect(window.getSelection()?.toString()).toContain(
      "Hi Nadeesha Perera! I've added you to Demo Sports",
    );
  });

  it("afterAdding_addSomeoneElse_startsAgainFromThePhoneNumber", async () => {
    await addAManager();
    fireEvent.click(await screen.findByRole("button", { name: "Add someone else" }));
    expect(await screen.findByRole("textbox", { name: /Phone number/ })).toHaveValue("");
    expect(screen.queryByRole("link", { name: "Send on WhatsApp" })).not.toBeInTheDocument();
  });

  it("aNumberAlreadyStaff_isCaughtAsItIsTyped", async () => {
    signInForTesting(OWNER_PHONE);
    const fetch = mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    await screen.findByText("Demo Owner");
    await openAddForm();
    await answerPhone("077 123 4567");
    expect(
      await within(addWindow()).findByText("Demo Owner is already staff here, as Owner"),
    ).toBeInTheDocument();
    expect(
      within(addWindow()).getByRole("heading", { name: "What's their phone number?" }),
    ).toBeVisible();
    expect(methodsCalled(fetch)).not.toContain("POST");
  });

  it("addStaff_pressedTwiceQuickly_addsThemOnce", async () => {
    signInForTesting(OWNER_PHONE);
    const fetch = mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
      "POST /v1/staff": () => created(addedNow),
    });
    renderApp("/staff");
    await screen.findByText("Demo Owner");
    await openAddForm();
    await answerPhoneAndName("077 000 1111");
    await pickRole("Manager");
    const add = await within(addWindow()).findByRole("button", { name: "Add staff" });
    fireEvent.click(add);
    fireEvent.click(add);

    expect(await screen.findByText(/is added as Manager/)).toHaveRole("status");
    expect(methodsCalled(fetch).filter((method) => method === "POST")).toHaveLength(1);
  });

  it("theApisRefusal_showsOnTheLastStep", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
      "POST /v1/staff": () => apiError(409, "tt_stf_002", "This person is already staff here"),
    });
    renderApp("/staff");
    await screen.findByText("Demo Owner");
    await openAddForm();
    await answerPhoneAndName("077 000 1111");
    await pickRole("Front Desk");
    fireEvent.click(await within(addWindow()).findByRole("button", { name: "Add staff" }));
    expect(
      await within(addWindow()).findByText("This person is already staff here"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Send on WhatsApp" })).not.toBeInTheDocument();
  });

  it("addStaff_refusesSomethingThatIsNotAPhoneNumber", async () => {
    signInForTesting(OWNER_PHONE);
    const fetch = mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    await screen.findByText("Demo Owner");
    await openAddForm();
    await answerPhone("hello");
    expect(await screen.findByText("Enter a phone number like 077 123 4567")).toBeInTheDocument();
    expect(methodsCalled(fetch)).not.toContain("POST");
  });

  it("owner_tellsSomeoneWhereToSignInAgain", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner, added]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    expect(screen.queryByRole("button", { name: /^Tell Demo Owner/ })).not.toBeInTheDocument();
    fireEvent.click(
      await screen.findByRole("button", { name: "Tell 077 000 1111 where to sign in" }),
    );
    const window_ = await screen.findByRole("dialog", {
      name: "Tell 077 000 1111 where to sign in",
    });
    expect(within(window_).getByRole("link", { name: "Send on WhatsApp" })).toHaveAttribute(
      "href",
      expect.stringContaining("https://wa.me/94770001111?text="),
    );
  });

  it("manager_seesTheStaffButCannotChangeThem", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/staff": page([owner, added]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    expect(await screen.findByText("Demo Owner")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add staff" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Remove/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Role for/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Tell/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^(Rename|Add a name)/ })).not.toBeInTheDocument();
  });
});

describe("SIG-04 change or remove staff from the Staff Console", () => {
  const noContent = () => ok(null);

  it("owner_changesSomeonesRole", async () => {
    signInForTesting(OWNER_PHONE);
    const sent: unknown[] = [];
    let person = added;
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": () => ok(page([owner, person])),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
      "PATCH /v1/staff/9": async (request: Request) => {
        sent.push(await request.json());
        person = { ...added, role: "FRONT_DESK" };
        return ok(person);
      },
    });
    renderApp("/staff");
    fireEvent.click(await screen.findByRole("button", { name: /Role for 077 000 1111/ }));
    fireEvent.click(await screen.findByRole("option", { name: /Front Desk/ }));
    await waitFor(() => expect(sent).toEqual([{ role: "FRONT_DESK" }]));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Role for 077 000 1111/ })).toHaveTextContent(
        "Front Desk",
      ),
    );
  });

  it("owner_renamesSomeone_fromTheirCard", async () => {
    signInForTesting(OWNER_PHONE);
    const sent: unknown[] = [];
    let person = addedNow;
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": () => ok(page([owner, person])),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
      "PATCH /v1/staff/9": async (request: Request) => {
        sent.push(await request.json());
        person = { ...addedNow, name: "Nadeesha Silva" };
        return ok(person);
      },
    });
    renderApp("/staff");
    fireEvent.click(await screen.findByRole("button", { name: `Rename ${NEW_NAME}` }));
    const field = screen.getByRole("textbox", { name: `Name for ${NEW_NAME}` });
    fireEvent.change(field, { target: { value: "Nadeesha Silva" } });
    fireEvent.keyDown(field, { key: "Enter" });

    await waitFor(() => expect(sent).toEqual([{ name: "Nadeesha Silva" }]));
    const cards = screen.getByRole("list", { name: "Staff" });
    const heading = await within(cards).findByRole("heading", { name: /Nadeesha Silva/ });
    // Screen readers read a heading with everything in it, so the pencil sits beside it.
    expect(within(heading).queryByRole("button")).not.toBeInTheDocument();
  });

  it("owner_namesSomeoneWhoHasNoNameYet", async () => {
    signInForTesting(OWNER_PHONE);
    const sent: unknown[] = [];
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner, added]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
      "PATCH /v1/staff/9": async (request: Request) => {
        sent.push(await request.json());
        return ok(addedNow);
      },
    });
    renderApp("/staff");
    fireEvent.click(await screen.findByRole("button", { name: "Add a name for 077 000 1111" }));
    const field = screen.getByRole("textbox", { name: "Name for 077 000 1111" });
    fireEvent.change(field, { target: { value: NEW_NAME } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(sent).toEqual([{ name: NEW_NAME }]));
  });

  it("rename_escapeLeavesTheNameAsItWas", async () => {
    signInForTesting(OWNER_PHONE);
    const fetch = mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner, addedNow]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    fireEvent.click(await screen.findByRole("button", { name: `Rename ${NEW_NAME}` }));
    const field = screen.getByRole("textbox", { name: `Name for ${NEW_NAME}` });
    fireEvent.change(field, { target: { value: "Someone" } });
    fireEvent.keyDown(field, { key: "Escape" });

    expect(await screen.findByRole("button", { name: `Rename ${NEW_NAME}` })).toBeInTheDocument();
    expect(methodsCalled(fetch)).not.toContain("PATCH");
  });

  it("aChangedRole_leavesTheCardWhereItWas_soItDoesNotJumpAway", async () => {
    signInForTesting(OWNER_PHONE);
    const desk = { ...added, id: 10, userId: 20, phone: "+94770002222", role: "FRONT_DESK" };
    let person = added;
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": () => ok(page([owner, person, desk])),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
      "PATCH /v1/staff/9": () => {
        person = { ...added, role: "FRONT_DESK", phone: "+94770003333" };
        return ok(person);
      },
    });
    renderApp("/staff");
    const cards = await screen.findByRole("list", { name: "Staff" });
    const names = () =>
      within(cards)
        .getAllByRole("heading", { level: 3 })
        .map((heading) => heading.textContent);
    await waitFor(() => expect(names()).toEqual(["Demo OwnerYou", "077 000 1111", "077 000 2222"]));
    fireEvent.click(screen.getByRole("button", { name: /Role for 077 000 1111/ }));
    fireEvent.click(await screen.findByRole("option", { name: /Front Desk/ }));
    // Sorted afresh, 077 000 3333 would now come after 077 000 2222.
    await waitFor(() => expect(names()).toEqual(["Demo OwnerYou", "077 000 3333", "077 000 2222"]));
  });

  it("owner_removesSomeoneOnlyAfterConfirming", async () => {
    signInForTesting(OWNER_PHONE);
    let staff: object[] = [owner, added];
    const fetch = mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": () => ok(page(staff)),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
      "DELETE /v1/staff/9": () => {
        staff = [owner];
        return noContent();
      },
    });
    const deletes = () => methodsCalled(fetch).filter((method) => method === "DELETE");
    renderApp("/staff");

    fireEvent.click(await screen.findByRole("button", { name: "Remove 077 000 1111" }));
    fireEvent.click(await screen.findByRole("button", { name: "Keep them" }));
    await waitFor(() => expect(screen.queryByRole("button", { name: "Keep them" })).toBeNull());
    expect(deletes()).toHaveLength(0);
    expect(screen.getByText("077 000 1111")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Remove 077 000 1111" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Remove 077 000 1111?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(screen.queryByText("077 000 1111")).not.toBeInTheDocument());
    expect(deletes()).toHaveLength(1);
  });

  it("theOnlyOwner_isShownWhyTheyCantGoOrChange_beforeTrying", async () => {
    signInForTesting(OWNER_PHONE);
    const fetch = mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner, added]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    fireEvent.click(await screen.findByRole("button", { name: /Role for Demo Owner/ }));
    expect(await screen.findByRole("option", { name: /Manager/ })).toHaveAttribute(
      "aria-disabled",
      "true",
    );
    expect(
      screen.getByText("A tenant needs at least one Owner. Make someone else an Owner first."),
    ).toBeInTheDocument();
    const roles = screen.getByRole("listbox", { name: "Role for Demo Owner" });
    await waitFor(() => expect(roles).toContainElement(document.activeElement as HTMLElement));
    fireEvent.keyDown(document.activeElement!, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("listbox")).toBeNull());

    fireEvent.click(screen.getByRole("button", { name: "Remove Demo Owner" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Demo Owner is the only Owner" });
    expect(within(dialog).queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Got it" }));
    expect(methodsCalled(fetch)).not.toContain("PATCH");
    expect(methodsCalled(fetch)).not.toContain("DELETE");
  });

  it("theApisLastOwnerRefusal_isShown", async () => {
    signInForTesting(OWNER_PHONE);
    const otherOwner = { ...added, name: "Other Owner", role: "OWNER" };
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner, otherOwner]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
      "PATCH /v1/staff/9": () =>
        apiError(
          409,
          "tt_stf_003",
          "A tenant needs at least one Owner. Make someone else an Owner first.",
        ),
    });
    renderApp("/staff");
    fireEvent.click(await screen.findByRole("button", { name: /Role for Other Owner/ }));
    fireEvent.click(await screen.findByRole("option", { name: /Manager/ }));
    expect(
      await screen.findByText(
        "A tenant needs at least one Owner. Make someone else an Owner first.",
      ),
    ).toBeInTheDocument();
  });

  it("anOwnerMakingThemselvesManager_confirmsFirst", async () => {
    signInForTesting(OWNER_PHONE);
    const sent: unknown[] = [];
    const otherOwner = { ...added, name: "Other Owner", role: "OWNER" };
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner, otherOwner]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
      "PATCH /v1/staff/1": async (request: Request) => {
        sent.push(await request.json());
        return ok({ ...owner, role: "MANAGER" });
      },
    });
    renderApp("/staff");
    const pickManager = async () => {
      fireEvent.click(await screen.findByRole("button", { name: /Role for Demo Owner/ }));
      fireEvent.click(await screen.findByRole("option", { name: /Manager/ }));
    };
    await pickManager();
    let dialog = await screen.findByRole("alertdialog", { name: "Make yourself Manager?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Stay Owner" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(sent).toEqual([]);

    await pickManager();
    dialog = await screen.findByRole("alertdialog", { name: "Make yourself Manager?" });
    fireEvent.click(within(dialog).getByRole("button", { name: "Make me Manager" }));
    await waitFor(() => expect(sent).toEqual([{ role: "MANAGER" }]));
  });

  it("owner_whoRemovesThemselvesLosesAccessToTheTenant", async () => {
    signInForTesting(OWNER_PHONE);
    let me = meAs("OWNER");
    mockApi({
      "GET /v1/me": () => ok(me),
      "GET /v1/staff": page([owner, { ...added, role: "OWNER" }]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
      "DELETE /v1/staff/1": () => {
        me = { ...me, tenants: [] };
        return noContent();
      },
    });
    renderApp("/staff");
    fireEvent.click(await screen.findByRole("button", { name: "Remove Demo Owner" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Remove yourself?" });
    expect(dialog).toHaveTextContent("You lose access to Demo Sports straight away.");
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    expect(await screen.findByText("You don't have access to any venue yet")).toBeInTheDocument();
  });
});

describe("SIG-05 what each role can see in the Staff Console", () => {
  const staffLink = () =>
    within(screen.getByRole("navigation", { name: "Main" })).queryByRole("link", { name: "Staff" });

  it.each(["OWNER", "MANAGER"] as const)("%s_seesTheStaffLink", async (role) => {
    signInForTesting(OWNER_PHONE);
    mockApi({ "GET /v1/me": meAs(role), "GET /v1/staff": page([owner]) });
    renderApp("/");
    await screen.findByRole("navigation", { name: "Main" });
    expect(staffLink()).toBeInTheDocument();
  });

  it("frontDesk_seesNoStaffLinkAndCannotOpenTheStaffPage", async () => {
    signInForTesting(OWNER_PHONE);
    const fetch = mockApi({ "GET /v1/me": meAs("FRONT_DESK"), "GET /v1/staff": page([owner]) });
    const { router } = renderApp("/staff");
    await screen.findByRole("navigation", { name: "Main" });
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(staffLink()).not.toBeInTheDocument();
    expect(screen.queryByText("Demo Owner")).not.toBeInTheDocument();
    const paths = fetch.mock.calls.map(([request]) => new URL((request as Request).url).pathname);
    expect(paths).not.toContain("/v1/staff");
  });

  it("eachRoleCard_saysWhatThatRoleCanOpen", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    await screen.findByText("Demo Owner");
    await openAddForm();
    await answerPhoneAndName("077 000 1111");
    const frontDesk = await within(addWindow()).findByRole("button", { name: "Front Desk" });
    expect(frontDesk).toHaveAccessibleDescription(/Staff: Can't open/);
    expect(frontDesk).toHaveAccessibleDescription(/Bookings: Can change/);
    expect(
      within(addWindow()).getByRole("button", { name: "Manager" }),
    ).toHaveAccessibleDescription(/Staff: Can only look/);
  });
});

describe("SIG-06 choose which venues staff work at", () => {
  const limited = { ...added, allVenues: false, venueIds: [3] };

  it("owner_limitsANewManagerToOneVenue", async () => {
    signInForTesting(OWNER_PHONE);
    const sent: unknown[] = [];
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner]),
      "GET /v1/venues": twoVenues,
      "GET /v1/payments": page([]),
      "POST /v1/staff": async (request: Request) => {
        sent.push(await request.json());
        return created(limited);
      },
    });
    renderApp("/staff");
    await screen.findByText("Demo Owner");
    await openAddForm();
    await answerPhoneAndName("077 000 1111");
    await pickRole("Manager");
    fireEvent.click(await within(addWindow()).findByRole("checkbox", { name: /Kandy Arena/ }));
    fireEvent.click(within(addWindow()).getByRole("button", { name: "Next" }));
    fireEvent.click(await within(addWindow()).findByRole("button", { name: "Add staff" }));
    await waitFor(() =>
      expect(sent).toEqual([
        { phone: "077 000 1111", name: NEW_NAME, role: "MANAGER", allVenues: false, venueIds: [3] },
      ]),
    );
  });

  it("allVenues_answersTheQuestionInOnePress", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner]),
      "GET /v1/venues": twoVenues,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    await screen.findByText("Demo Owner");
    await openAddForm();
    await answerPhoneAndName("077 000 1111");
    await pickRole("Front Desk");
    fireEvent.click(await within(addWindow()).findByRole("button", { name: /All venues/ }));
    expect(await within(addWindow()).findByRole("heading", { name: "Add them?" })).toBeVisible();
  });

  it("owner_isToldToPickAVenue", async () => {
    signInForTesting(OWNER_PHONE);
    const fetch = mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner]),
      "GET /v1/venues": twoVenues,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    await screen.findByText("Demo Owner");
    await openAddForm();
    await answerPhoneAndName("077 000 1111");
    await pickRole("Manager");
    await within(addWindow()).findByRole("heading", { name: "Where do they work?" });
    fireEvent.click(within(addWindow()).getByRole("button", { name: "Next" }));
    expect(await screen.findByText("Pick at least one venue")).toBeInTheDocument();
    expect(methodsCalled(fetch)).not.toContain("POST");
  });

  it("owner_addingAnOwnerHasNoVenueChoice", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([]),
      "GET /v1/venues": twoVenues,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    await openAddForm();
    await answerPhoneAndName("077 000 1111");
    await pickRole("Owner");
    expect(await within(addWindow()).findByRole("heading", { name: "Add them?" })).toBeVisible();
    expect(within(addWindow()).queryByRole("checkbox")).not.toBeInTheDocument();
  });

  it("list_showsWhereEachPersonWorks", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("MANAGER"),
      "GET /v1/staff": page([owner, limited]),
      "GET /v1/venues": twoVenues,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    const cards = await screen.findByRole("list", { name: "Staff" });
    expect(await within(cards).findByText("Kandy Arena")).toBeInTheDocument();
    expect(within(cards).getByText("All venues")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Change venues/ })).not.toBeInTheDocument();
  });

  it("venuePills_showOnlyThePeopleWhoWorkThere", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner, limited]),
      "GET /v1/venues": twoVenues,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    const cards = await screen.findByRole("list", { name: "Staff" });
    expect(await within(cards).findByText("077 000 1111")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("radio", { name: "Colombo Arena" }));
    await waitFor(() => expect(within(cards).queryByText("077 000 1111")).toBeNull());
    expect(within(cards).getByText("Demo Owner")).toBeInTheDocument();
  });

  it("owner_changesSomeonesVenues", async () => {
    signInForTesting(OWNER_PHONE);
    const sent: unknown[] = [];
    let person: object = added;
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": () => ok(page([owner, person])),
      "GET /v1/venues": twoVenues,
      "GET /v1/payments": page([]),
      "PATCH /v1/staff/9": async (request: Request) => {
        sent.push(await request.json());
        person = limited;
        return ok(person);
      },
    });
    renderApp("/staff");
    const change = await screen.findByRole("button", { name: "Change venues for 077 000 1111" });
    expect(screen.queryByRole("button", { name: "Change venues for Demo Owner" })).toBeNull();
    fireEvent.click(change);
    const picker = await screen.findByRole("dialog", { name: "Change venues for 077 000 1111" });
    fireEvent.click(await within(picker).findByRole("checkbox", { name: /Kandy Arena/ }));
    fireEvent.click(within(picker).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(sent).toEqual([{ allVenues: false, venueIds: [3] }]));
    const card = screen.getByText("077 000 1111").closest("li")!;
    expect(await within(card).findByText("Kandy Arena")).toBeInTheDocument();
  });
});

describe("Staff page filters", () => {
  it("aRoleTile_showsOnlyThatRole_andPressingAgainShowsEveryone", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner, added]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    const cards = await screen.findByRole("list", { name: "Staff" });
    await within(cards).findByText("Demo Owner");
    const managers = within(screen.getByRole("list", { name: "Staff by role" })).getByRole(
      "button",
      { name: "Managers" },
    );
    fireEvent.click(managers);
    await waitFor(() => expect(within(cards).queryByText("Demo Owner")).toBeNull());
    expect(screen.getByText("1 of 2 people")).toBeInTheDocument();
    fireEvent.click(managers);
    expect(await within(cards).findByText("Demo Owner")).toBeInTheDocument();
  });

  it("aFaceInTheHeader_bringsBackThatPersonsCard_evenWhenARoleHidesIt", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner, added]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    const cards = await screen.findByRole("list", { name: "Staff" });
    await within(cards).findByText("Demo Owner");
    const roles = screen.getByRole("list", { name: "Staff by role" });
    fireEvent.click(within(roles).getByRole("button", { name: "Managers" }));
    await waitFor(() => expect(within(cards).queryByText("Demo Owner")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Show Demo Owner, Owner" }));
    expect(await within(cards).findByText("Demo Owner")).toBeInTheDocument();
    expect(within(roles).getByRole("button", { name: "Managers" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("aLoneOwner_isOfferedToInviteStaffBesideTheirOwnCard", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    const cards = await screen.findByRole("list", { name: "Staff" });
    fireEvent.click(await within(cards).findByRole("button", { name: "Invite staff" }));
    expect(await screen.findByRole("dialog", { name: "Add staff" })).toBeInTheDocument();
  });

  it("nothingMatching_offersToShowEveryone", async () => {
    signInForTesting(OWNER_PHONE);
    mockApi({
      "GET /v1/me": meAs("OWNER"),
      "GET /v1/staff": page([owner, added]),
      "GET /v1/venues": oneVenue,
      "GET /v1/payments": page([]),
    });
    renderApp("/staff");
    await screen.findByText("Demo Owner");
    fireEvent.change(screen.getByRole("searchbox", { name: "Search" }), {
      target: { value: "nobody" },
    });
    expect(await screen.findByText("No one matches.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Show everyone" }));
    expect(await screen.findByText("Demo Owner")).toBeInTheDocument();
    expect(screen.getByRole("searchbox", { name: "Search" })).toHaveValue("");
  });
});
