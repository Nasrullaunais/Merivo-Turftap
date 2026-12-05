import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { signInForTesting } from "../lib/auth/session";
import { apiError, mockApi } from "../test/mockApi";
import { renderApp } from "../test/renderApp";
import { myTenant } from "../test/tenants";

const me = {
  id: 1,
  phone: "+94771234567",
  name: "Demo Owner",
  isPlatformAdmin: false,
  tenants: [myTenant({ id: 1, slug: "demo", name: "Demo Sports", role: "OWNER" })],
};
const page = { content: [], page: 0, size: 100, totalElements: 0, totalPages: 1 };
const NOT_FOUND = "This page isn't here";
const ok = (data: unknown) => Response.json({ status: 200, message: "success", data });

const sidebar = () => screen.findByRole("navigation", { name: "Main" });

describe("Not found and error pages (console-design.md)", () => {
  it("unknownAddress_showsNotFoundInsideTheConsoleWithAWayToToday", async () => {
    signInForTesting(me.phone);
    mockApi({ "GET /v1/me": me, "GET /v1/venues": page });
    renderApp("/no-such-page");

    expect(await screen.findByRole("heading", { name: NOT_FOUND, level: 1 })).toBeInTheDocument();
    expect(await sidebar()).toBeInTheDocument();
    const main = screen.getByRole("main");
    expect(within(main).getByRole("link", { name: "Go to Today" })).toHaveAttribute("href", "/");
  });

  it("addressWithABadId_showsNotFoundNotTheRawError", async () => {
    signInForTesting(me.phone);
    mockApi({ "GET /v1/me": me, "GET /v1/venues": page });
    renderApp("/venues/abc");

    expect(await screen.findByRole("heading", { name: NOT_FOUND, level: 1 })).toBeInTheDocument();
    expect(screen.queryByText(/invalid_type|expected number/)).not.toBeInTheDocument();
  });

  it("venueTheApiCannotFind_showsNotFoundNotAnEndlessSkeleton", async () => {
    signInForTesting(me.phone);
    mockApi({
      "GET /v1/me": me,
      "GET /v1/venues": page,
      "GET /v1/venues/999": () => apiError(404, "tt_ven_001", "Venue not found"),
    });
    renderApp("/venues/999");

    expect(await screen.findByRole("heading", { name: NOT_FOUND, level: 1 })).toBeInTheDocument();
    expect(await sidebar()).toBeInTheDocument();
  });

  it("resourceTheApiCannotFind_showsNotFound", async () => {
    signInForTesting(me.phone);
    mockApi({
      "GET /v1/me": me,
      "GET /v1/venues": page,
      "GET /v1/resources/999": () => apiError(404, "tt_res_001", "Resource not found"),
    });
    renderApp("/resources/999");

    expect(await screen.findByRole("heading", { name: NOT_FOUND, level: 1 })).toBeInTheDocument();
  });

  it("apiUnreachable_saysSoAndTryAgainOpensTheConsoleWhenItIsBack", async () => {
    signInForTesting(me.phone);
    let down = true;
    mockApi({
      "GET /v1/me": () => {
        if (down) throw new TypeError("Failed to fetch");
        return ok(me);
      },
      "GET /v1/venues": page,
    });
    renderApp("/");

    expect(
      await screen.findByRole("heading", { name: "We couldn't reach TurfTap", level: 1 }),
    ).toBeInTheDocument();
    expect(screen.queryByText("Failed to fetch")).not.toBeInTheDocument();

    down = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await sidebar()).toBeInTheDocument();
  });
});
