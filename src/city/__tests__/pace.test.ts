import { describe, expect, it } from "vitest";
import { LEVELS, Pace } from "../pace";

const LAST = LEVELS.length - 1;
const run = (p: Pace, frames: number, cost: (level: number) => number) => { let changes = 0; for (let i = 0; i < frames; i++) { const was = p.level; p.tick(cost(p.level)); if (p.level !== was) changes++; } return changes; };

describe("easing off on slower computers", () => {
  it("leaves a quick computer alone", () => { const p = new Pace(); expect(run(p, 2000, () => 1 / 60)).toBe(0); expect(p.level).toBe(0); });
  it("stops as soon as frames are quick enough", () => { const p = new Pace(); run(p, 2000, (l) => 0.034 - l * 0.007); expect(p.level).toBe(2); });
  it("goes no further than the last step", () => { const p = new Pace(); run(p, 2000, (l) => 0.09 - l * 0.012); expect(p.level).toBe(LAST); });
  it("keeps going when one step alone shows nothing", () => { const p = new Pace(); run(p, 45 * 6, (l) => (l < LAST ? 1 / 30 : 1 / 60)); expect(p.level).toBe(LAST); });
  it("stays down on a computer that is slow whatever it draws", () => { const p = new Pace(); expect(run(p, 5000, (l) => 0.06 - l * 0.004)).toBe(LAST); expect(p.level).toBe(LAST); });
  it("puts everything back when no step helps", () => { const p = new Pace(); expect(run(p, 5000, () => 1 / 30)).toBe(LAST + 1); expect(p.level).toBe(0); });
  it("eases off after all when a screen that runs at 30 can't keep that up", () => {
    const p = new Pace();
    run(p, 2000, () => 1 / 30);
    run(p, 2000, (l) => 0.06 - l * 0.012);
    expect(p.level).toBe(LAST);
  });
  it("doesn't mistake a busier spot part of the way down for a limit", () => {
    const p = new Pace();
    run(p, 500, (l) => 0.05 - l * 0.014);
    expect(p.level).toBe(2);
    run(p, 1000, () => 0.03);
    expect(p.level).toBe(LAST);
  });
  it("comes back up once frames are quick again", () => {
    const p = new Pace();
    run(p, 1000, (l) => 0.05 - l * 0.01);
    expect(p.level).toBe(LAST);
    run(p, 45 * 40, () => 1 / 60);
    expect(p.level).toBe(0);
  });
  it("tries a step up less and less often when it keeps being too much", () => {
    const p = new Pace(), cost = (l: number) => (l < LAST ? 1 / 30 : 1 / 60);
    run(p, 45 * 4, cost);
    // Up and straight back down: after 8 quick counts, then 16, 32 and 64.
    expect(run(p, 45 * 130, cost)).toBe(8);
    expect(p.level).toBe(LAST);
  });
  it("eases off when one frame in three comes late, though the usual one is quick", () => {
    const p = new Pace();
    let i = 0;
    run(p, 45 * 3, (l) => (!l && i++ % 3 === 0 ? 1 / 30 : 1 / 60));
    expect(p.level).toBe(1);
  });
  it("ignores time spent in the background", () => { const p = new Pace(); run(p, 200, () => 5); expect(p.level).toBe(0); });
});
