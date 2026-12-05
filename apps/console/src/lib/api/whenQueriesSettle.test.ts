import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SETTLE_LIMIT_MS, whenQueriesSettle } from "./whenQueriesSettle";

/** The time React takes to draw the data that landed and start the queries it needs next. */
const RENDER_MS = 50;

const later = (ms: number, value = "data") =>
  new Promise<string>((resolve) => setTimeout(() => resolve(value), ms));

describe("whenQueriesSettle", () => {
  let settled: boolean;
  const queryClient = new QueryClient();
  const watch = () => void whenQueriesSettle(queryClient).then(() => (settled = true));

  beforeEach(() => {
    vi.useFakeTimers();
    settled = false;
    queryClient.clear();
  });
  afterEach(() => vi.useRealTimers());

  it("settle_waitsForAQueryStartedAfterTheFirstLands", async () => {
    void queryClient.fetchQuery({ queryKey: ["venues"], queryFn: () => later(400) });
    watch();
    await vi.advanceTimersByTimeAsync(400 + RENDER_MS);
    void queryClient.fetchQuery({ queryKey: ["bookings"], queryFn: () => later(400) });
    await vi.advanceTimersByTimeAsync(399);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(settled).toBe(true);
  });

  it("settle_stopsWaitingForARequestThatHangs", async () => {
    void queryClient.fetchQuery({ queryKey: ["slow"], queryFn: () => later(60_000) });
    watch();
    await vi.advanceTimersByTimeAsync(SETTLE_LIMIT_MS - 1);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toBe(true);
  });
});
