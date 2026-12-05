import { fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { court, tenant, venue } from "../test/fixtures";
import { byQuery, failure, mockApi } from "../test/mockApi";
import { page, renderPortal } from "../test/renderPortal";

afterEach(() => vi.unstubAllGlobals());

describe("M16, M28 not found and error pages", () => {
  it("addressWithABadId_showsTheNotFoundPageNotTheRawError", async () => {
    mockApi({ "GET /v1/tenant": tenant });
    renderPortal("/venues/abc");

    expect(await screen.findByRole("heading", { name: "Nothing here" })).toBeInTheDocument();
    expect(screen.queryByText(/invalid_type|expected number/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See all venues" })).toBeInTheDocument();
  });

  it("venueThatFailsToLoad_showsTheErrorPage_andTryAgainOpensIt", async () => {
    let down = true;
    mockApi({
      "GET /v1/tenant": tenant,
      "GET /v1/venues/1": byQuery(() =>
        down ? failure(500, "tt_htt_500", "Something broke on our side") : venue,
      ),
      "GET /v1/resources": page([court]),
      "GET /v1/photos": page([]),
    });
    renderPortal("/venues/1");

    expect(
      await screen.findByRole("heading", { name: "Something went wrong" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Nothing here" })).not.toBeInTheDocument();

    down = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByRole("heading", { name: venue.name })).toBeInTheDocument();
  });

  it("venueTheApiCannotFind_stillShowsNotFound", async () => {
    mockApi({
      "GET /v1/tenant": tenant,
      "GET /v1/venues/9": failure(404, "tt_ven_001", "Venue not found"),
      "GET /v1/resources": page([]),
    });
    renderPortal("/venues/9");

    expect(
      await screen.findByRole("heading", { name: "We couldn't find this" }),
    ).toBeInTheDocument();
  });
});
