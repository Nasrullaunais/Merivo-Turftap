import { QueryClientProvider, useQuery } from "@tanstack/react-query";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { listBookingsOptions } from "@turftap/contract/client/react-query";
import { createQueryClient } from "@turftap/ui";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiError, mockApi } from "../../test/mockApi";
import { renderApp } from "../../test/renderApp";
import { myTenant } from "../../test/tenants";
import { signInForTesting } from "../auth/session";
import { setActiveTenantId } from "../tenant/activeTenant";
import { useLiveUpdates } from "./useLiveUpdates";

const PHONE = "+94771234567";
const TENANT_ID = 1;
const RECONNECT_DELAY_MS = 5_000;

const page = (ids: number[]) => ({
  content: ids.map((id) => ({ id })),
  page: 0,
  size: 20,
  totalElements: ids.length,
  totalPages: 1,
});

/** A stream the test writes events into, as GET /v1/events would send them. */
function openStream() {
  const encoder = new TextEncoder();
  let controller!: ReadableStreamDefaultController<Uint8Array>;
  const body = new ReadableStream<Uint8Array>({ start: (c) => void (controller = c) });
  return {
    response: new Response(body, { headers: { "Content-Type": "text/event-stream" } }),
    send: (event: object) =>
      controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`)),
    drop: () => controller.close(),
  };
}

function BookingIds() {
  useLiveUpdates(TENANT_ID, () => {});
  const bookings = useQuery({ ...listBookingsOptions(), select: (reply) => reply.data.content });
  return <p>Bookings: {bookings.data?.map((booking) => booking.id).join(", ")}</p>;
}

/** Bookings the API lists, a new one each time it is asked, and every stream the console opens. */
function renderWithApi() {
  signInForTesting(PHONE);
  setActiveTenantId(TENANT_ID);
  const streams: ReturnType<typeof openStream>[] = [];
  const ids: number[] = [];
  const fetch = mockApi({
    "GET /v1/bookings": () => {
      ids.push(ids.length + 1);
      return Response.json({ status: 200, message: "success", data: page(ids) });
    },
    "GET /v1/events": () => {
      const stream = openStream();
      streams.push(stream);
      return stream.response;
    },
  });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <BookingIds />
    </QueryClientProvider>,
  );
  return { fetch, streams };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("BKG-05, PAY-07 live updates in the Staff Console", () => {
  it("liveUpdates_refetchesTheBookingListWhenABookingChanges", async () => {
    const { fetch, streams } = renderWithApi();
    await screen.findByText("Bookings: 1");
    await vi.waitFor(() => expect(streams).toHaveLength(1));

    streams[0]!.send({ type: "booking.changed", id: 2 });

    await screen.findByText("Bookings: 1, 2");
    const opened = fetch.mock.calls
      .map(([request]) => request as Request)
      .find((request) => request.url.endsWith("/v1/events"))!;
    expect(opened.headers.get("Authorization")).toBe(`Bearer fake:${PHONE}`);
    expect(opened.headers.get("X-Tenant-Id")).toBe(String(TENANT_ID));
  });

  it("liveUpdates_reconnectsAndRefetchesAfterTheStreamDrops", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { streams } = renderWithApi();
    await screen.findByText("Bookings: 1");
    await vi.waitFor(() => expect(streams).toHaveLength(1));

    streams[0]!.drop();
    await vi.advanceTimersByTimeAsync(RECONNECT_DELAY_MS);

    await vi.waitFor(() => expect(streams).toHaveLength(2));
    await screen.findByText("Bookings: 1, 2");
    streams[1]!.send({ type: "payment.changed", id: 7 });
    await screen.findByText("Bookings: 1, 2, 3");
  });
});

describe("SIG-04 live updates end when access is gone", () => {
  const demoSports = myTenant({ id: TENANT_ID, slug: "demo", name: "Demo Sports", role: "OWNER" });
  const kickOff = myTenant({ id: 2, slug: "kickoff", name: "Kick Off Arena", role: "FRONT_DESK" });
  const NOT_STAFF = "You are not staff at this tenant";
  const meWith = (tenants: object[]) => ({
    id: 5,
    phone: PHONE,
    name: null,
    isPlatformAdmin: false,
    tenants,
  });

  /** Opens the console in Demo Sports; the Owner removes them, and the stream is closed. */
  async function removedWhileOpen(stillAt: object[]) {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    signInForTesting(PHONE);
    setActiveTenantId(TENANT_ID);
    let removed = false;
    const streams: ReturnType<typeof openStream>[] = [];
    const fetch = mockApi({
      "GET /v1/me": () =>
        Response.json({
          status: 200,
          message: "success",
          data: meWith(removed ? stillAt : [demoSports, ...stillAt]),
        }),
      "GET /v1/events": () => {
        const stream = openStream();
        streams.push(stream);
        return stream.response;
      },
    });
    const answer = fetch.getMockImplementation()!;
    // Once they are removed, the API refuses every call in Demo Sports.
    fetch.mockImplementation(async (input, init) =>
      removed && (input as Request).headers.get("X-Tenant-Id") === String(TENANT_ID)
        ? apiError(403, "tt_plt_002", NOT_STAFF)
        : answer(input, init),
    );
    renderApp("/");
    await vi.waitFor(() => expect(streams).toHaveLength(1));

    removed = true;
    streams[0]!.drop();
    await vi.advanceTimersByTimeAsync(RECONNECT_DELAY_MS);
    return fetch;
  }

  const eventCalls = (fetch: ReturnType<typeof mockApi>) =>
    fetch.mock.calls.filter(([request]) => (request as Request).url.endsWith("/v1/events")).length;

  it("refusedReconnect_namesTheTenantAndStopsTrying", async () => {
    const fetch = await removedWhileOpen([]);

    expect(
      await screen.findByRole("heading", { name: "You no longer have access to Demo Sports" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Check again" })).toBeInTheDocument();
    expect(screen.queryByText(NOT_STAFF)).not.toBeInTheDocument();
    await vi.advanceTimersByTimeAsync(RECONNECT_DELAY_MS * 3);
    expect(eventCalls(fetch)).toBe(2);
  });

  it("refusedReconnect_offersTheTenantsTheyStillWorkAt", async () => {
    await removedWhileOpen([kickOff]);

    await screen.findByRole("heading", { name: "You no longer have access to Demo Sports" });
    const tenants = screen.getByRole("list", { name: "Your tenants" });
    fireEvent.click(within(tenants).getByRole("button", { name: /Kick Off Arena/ }));

    expect(
      await screen.findByRole("button", { name: "Kick Off Arena · Front Desk" }),
    ).toBeInTheDocument();
  });
});
