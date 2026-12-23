import { describe, expect, it } from "vitest";
import { LEVELS, Pace } from "../pace";

const run = (p: Pace, frames: number, cost: (level: number) => number) => { for (let i = 0; i < frames; i++) p.tick(cost(p.level)); };

describe("easing off on slower computers", () => {
  it("leaves a quick computer alone", () => { const p = new Pace(); run(p, 2000, () => 1 / 60); expect(p.level).toBe(0); });
  it("stops as soon as frames are quick enough", () => { const p = new Pace(); run(p, 2000, (l) => 0.034 - l * 0.007); expect(p.level).toBe(2); });
  it("goes no further than the last step", () => { const p = new Pace(); run(p, 2000, (l) => 0.09 - l * 0.012); expect(p.level).toBe(LEVELS.length - 1); });
  it("takes back a step that didn't help", () => { const p = new Pace(); run(p, 2000, () => 1 / 30); expect(p.level).toBe(0); });
  it("ignores time spent in the background", () => { const p = new Pace(); run(p, 200, () => 5); expect(p.level).toBe(0); });
});
