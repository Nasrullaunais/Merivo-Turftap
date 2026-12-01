import { describe, expect, it } from "vitest";

import { nextName } from "./nextName";

describe("nextName suggests the next resource's name (VEN-04)", () => {
  it("nextName_countsOnFromNumbers", () =>
    expect(nextName(["Court 1", "Court 2"], "Court")).toBe("Court 3"));

  it("nextName_countsOnFromLetters", () =>
    expect(nextName(["Court A", "Court B"], "Court")).toBe("Court C"));

  it("nextName_followsTheHighestNotTheLast", () =>
    expect(nextName(["Table 4", "Table 2"], "Table")).toBe("Table 5"));

  it("nextName_startsAtOneWithNothingToFollow", () =>
    expect(nextName(["Main Hall"], "Court")).toBe("Court 1"));

  it("nextName_keepsTheWayExistingNamesAreWritten", () =>
    expect(nextName(["Main Hall", "court 1"], "Court")).toBe("court 2"));

  it("nextName_neverSuggestsANameAlreadyTaken", () =>
    expect(nextName(["Court Z", "Court 1"], "Court")).toBe("Court 2"));
});
