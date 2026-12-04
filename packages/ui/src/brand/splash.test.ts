import { describe, expect, it } from "vitest";

import { brandSplashPlugin } from "./splash";

const page = brandSplashPlugin({ label: "Loading TurfTap" }).transformIndexHtml(
  '<html><head><title>TurfTap</title></head><body><div id="root"></div></body></html>',
);

/** The frames of one @keyframes rule, by their percentage. */
function frames(name: string) {
  const rule = new RegExp(`@keyframes ${name}\\{((?:[\\d.]+%\\{[^}]*\\})+)\\}`).exec(page)?.[1];
  return new Map([...(rule ?? "").matchAll(/([\d.]+)%\{([^}]*)\}/g)].map((m) => [m[1]!, m[2]!]));
}

describe("The start-up splash", () => {
  it("splash_showsBeforeTheAppWithItsLabel", () => {
    expect(page).toMatch(/<body><div id="tt-splash" role="status" aria-label="Loading TurfTap">/);
    expect(page).toContain('<div id="root"></div>');
  });

  it("loop_startsAndEndsOnTheStillLogo", () => {
    const still = "transform:translate(0px,0px) scale(1,1)";
    expect(frames("tt-splash-ball").get("0")).toBe(still);
    expect(frames("tt-splash-ball").get("100")).toBe(still);
    expect(frames("tt-splash-reveal").get("0")).toBe("stroke-dashoffset:0");
    // -2 on a "1 1" dash shows the whole trail, the same as 0.
    expect(frames("tt-splash-reveal").get("100")).toBe("stroke-dashoffset:-2");
  });

  it("loop_hidesTheTrailOnlyWhileTheBallIsAway", () => {
    const offsets = [...frames("tt-splash-reveal").values()].map((f) => Number(f.split(":")[1]));
    expect(offsets.length).toBeGreaterThan(10);
    expect(Math.min(...offsets)).toBe(-2);
    expect(offsets.some((o) => o === -1)).toBe(true);
  });

  it("loop_keepsTheBallMovingAllTheWay", () => {
    const steps = [...frames("tt-splash-ball").values()];
    const stalls = steps.filter((step, i) => i > 0 && step === steps[i - 1]);
    expect(stalls).toEqual([]);
  });

  it("loop_neverShrinksTheBallOutOfSight", () => {
    const sizes = [...frames("tt-splash-ball").values()].flatMap((step) =>
      /scale\(([\d.]+),([\d.]+)\)/.exec(step)!.slice(1).map(Number),
    );
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(0.5);
  });
});
