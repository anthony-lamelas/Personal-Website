import { Scene } from "three";
import { describe, expect, it } from "vitest";
import { CityLights } from "../lighting";
import { markAt, shadowAt } from "../sundial";

const HOURS = Array.from({ length: 13 }, (_, i) => i + 6);

describe("the sundial", () => {
  it("has each hour where the city's own light throws the shadow", () => {
    const l = new CityLights(new Scene(), 12);
    for (const h of HOURS) { l.apply(h); const s = shadowAt(h); expect(s.x * l.from.x + s.z * l.from.z, `${h}`).toBeCloseTo(-Math.hypot(l.from.x, l.from.z)); }
  });

  it("goes round one way, with room between the hours", () => {
    const turns = HOURS.map((h) => { const s = shadowAt(h); return Math.atan2(s.z, s.x); });
    const steps = turns.slice(1).map((a, i) => Math.atan2(Math.sin(a - turns[i]), Math.cos(a - turns[i])));
    // The city's sun sits still for a while around six in the morning.
    for (const s of steps.slice(1)) expect(Math.abs(s)).toBeGreaterThan(0.08);
    expect(new Set(steps.map(Math.sign)).size).toBe(1);
  });

  it("lights the right mark all night", () => {
    expect([18, 19.5, 21, 0, 3.9, 5.99, 6, 12.4].map(markAt)).toEqual([6, 7, 9, 12, 15, 17, 6, 12]);
  });
});
