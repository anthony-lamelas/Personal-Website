import { describe, expect, it } from "vitest";
import { AWAY, COME, HOP, airTime, arc } from "../flight";

describe("the speeder", () => {
  it("starts and ends on the ground, and clears the rooftops in between", () => {
    for (const d of [8, 60, 260]) {
      expect(arc(0, d)).toEqual({ along: 0, up: 0 });
      expect(arc(1, d).along).toBeCloseTo(1);
      expect(arc(1, d).up).toBeCloseTo(0);
      expect(arc(0.5, d).up).toBeGreaterThan(5);
    }
  });

  it("gets you anywhere in a few seconds", () => {
    expect(COME + HOP * 2 + airTime(300)).toBeLessThan(5);
    expect(AWAY).toBeLessThan(2);
  });
});
