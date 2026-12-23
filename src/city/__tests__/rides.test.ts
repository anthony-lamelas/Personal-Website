import { describe, expect, it } from "vitest";
import { OBSTACLES, RIDES, WALKABLE } from "../layout";
import { resolve } from "../movement";
import { TOWER, coasterMotion, lift, towerMotion, wheelMotion, type Motion } from "../rides";

const dt = 1 / 60;
/** Runs until the ride reaches this state, and says how long that took. */
const until = (m: Motion, state: Motion["state"], each = () => {}) => { let t = 0; while (m.state !== state && t < 120) { m.update(dt); each(); t += dt; } return t; };
const hill = (u: number) => 5.5 - 4 * Math.cos(u * Math.PI * 2);
const all: [string, () => Motion][] = [["wheel", () => wheelMotion(16)], ["tower", towerMotion], ["coaster", () => coasterMotion(130, 0.05, hill)]];

describe("the pier rides", () => {
  it.each(all)("the %s picks you up soon, whenever you ask, and brings you back", (_, make) => {
    for (const early of [0, 1.3, 4, 7.9, 9.1, 13, 21.7]) {
      const m = make();
      for (let t = 0; t < early; t += dt) m.update(dt);
      m.call();
      expect(until(m, "ready")).toBeLessThan(16);
      m.go();
      expect(m.progress).toBe(0);
      const trip = until(m, "back");
      expect(trip).toBeGreaterThan(8);
      expect(trip).toBeLessThan(45);
      expect(m.progress).toBeCloseTo(1, 3);
      m.free();
      m.update(dt);
      expect(m.state).toBe("idle");
    }
  });

  it("stops the wheel with a cabin right at the bottom", () => {
    const m = wheelMotion(16);
    for (let i = 0; i < 500; i++) m.update(dt);
    m.call();
    until(m, "ready");
    expect(Math.sin(m.angle + (m.cabin / 16) * Math.PI * 2)).toBeCloseTo(-1, 5);
    m.go();
    until(m, "back");
    expect(Math.sin(m.angle + (m.cabin / 16) * Math.PI * 2)).toBeCloseTo(-1, 5);
  });

  it("never jerks the wheel or the coaster to a halt", () => {
    const w = wheelMotion(16), c = coasterMotion(130, 0.05, hill);
    for (const [m, at, most] of [[w, () => w.angle, 0.01], [c, () => c.at * 130, 0.5]] as const) {
      m.call();
      until(m, "ready");
      m.go();
      let was = at(), v = 0;
      until(m, "back", () => { const by = (at() - was + 130) % 130; if (m === w || by < 60) { expect(Math.abs(by - v)).toBeLessThan(most); v = by; } was = at(); });
    }
  });

  it("drops the tower smoothly from top to bottom", () => {
    expect(lift(0)).toBe(0);
    expect(lift(TOWER.climb)).toBe(1);
    const from = TOWER.climb + TOWER.hold;
    for (let t = from; t < from + TOWER.drop; t += dt) expect(lift(t + dt)).toBeLessThanOrEqual(lift(t));
    expect(lift(from + TOWER.drop)).toBeCloseTo(0);
  });

  it("leaves you somewhere you can stand", () => {
    for (const { spot } of Object.values(RIDES)) expect(resolve(spot, 0.32, WALKABLE, OBSTACLES)).toEqual(spot);
  });
});
