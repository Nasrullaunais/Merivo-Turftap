import { describe, expect, it } from "bun:test";

import { ttlCache } from "./ttl-cache";

const MINUTE_SECONDS = 60;

describe("D-103 access cache", () => {
  it("get_keepsTheFirstValueUntilItExpires", async () => {
    const cache = ttlCache<string>(MINUTE_SECONDS);
    await cache.get("token", async () => "Owner");

    expect(await cache.get("token", async () => "Front Desk")).toBe("Owner");
  });

  it("get_freshLoadsAgainAndKeepsTheNewValue", async () => {
    const cache = ttlCache<string>(MINUTE_SECONDS);
    await cache.get("token", async () => "Owner");

    expect(await cache.get("token", async () => "Front Desk", { fresh: true })).toBe("Front Desk");
    expect(await cache.get("token", async () => "Manager")).toBe("Front Desk");
  });

  it("get_freshLoadThatFails_forgetsTheOldValue", async () => {
    const cache = ttlCache<string>(MINUTE_SECONDS);
    await cache.get("token", async () => "Owner");
    const removed = async (): Promise<string> => {
      throw new Error("You are not staff at this tenant");
    };

    await expect(cache.get("token", removed, { fresh: true })).rejects.toThrow();
    await expect(cache.get("token", removed)).rejects.toThrow("You are not staff at this tenant");
  });
});
