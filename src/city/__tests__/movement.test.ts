import { describe, expect, it } from "vitest";
import { resolve, steer, turn, WALK_SPEED } from "../movement";
import { CHATS, STANDING, WALKERS } from "../crowd";
import { DISTRICTS, MARKET, OBSTACLES, PLACES, POOL, SPAWN, WALKABLE, heightAt, placeNear } from "../layout";
import { CRUISE, DECK_Y, HURRY, LENGTH, STOPS, chase, railAt, shorter, stepHeight } from "../rail";

const none = { circles: [], boxes: [] };
const pad = { circles: [{ x: 0, z: 0, r: 10 }], rects: [{ x0: -3, x1: 3, z0: -30, z1: -8 }] };

describe("city movement", () => {
  it("keeps you on the pad but lets you cross onto the bridge", () => {
    expect(Math.hypot(...Object.values(resolve({ x: 20, z: 0 }, 0.3, pad, none)))).toBeCloseTo(9.7);
    expect(resolve({ x: 0, z: -15 }, 0.3, pad, none)).toEqual({ x: 0, z: -15 });
    expect(resolve({ x: 5, z: -20 }, 0.3, pad, none).x).toBeCloseTo(2.7);
  });

  it("slides along obstacles instead of passing through", () => {
    const box = { circles: [], boxes: [{ x0: 1, x1: 3, z0: -2, z1: 2 }] };
    const p = resolve({ x: 0.9, z: 0.5 }, 0.3, pad, box);
    expect(p.x).toBeCloseTo(0.7);
    expect(p.z).toBeCloseTo(0.5);
    expect(resolve({ x: 1.2, z: 0 }, 0.3, pad, box).x).toBeCloseTo(0.7);
  });

  it("feels the same at 30 and 120 frames per second", () => {
    const run = (fps: number) => {
      let v = { x: 0, z: 0 };
      for (let i = 0; i < fps / 5; i++) v = steer(v, { x: WALK_SPEED, z: 0 }, 1 / fps);
      return v.x;
    };
    expect(run(30)).toBeCloseTo(run(120), 5);
  });

  it("turns the short way round", () => {
    expect(turn(3, -3, 1)).toBeCloseTo(2 * Math.PI - 3);
  });

  const walk = (from: { x: number; z: number }, ...stops: [number, number][]) => {
    let p = { ...from };
    for (const [x, z] of stops) {
      for (let i = 0; i < 2000 && Math.hypot(x - p.x, z - p.z) > 0.1; i++) {
        const d = Math.hypot(x - p.x, z - p.z);
        p = resolve({ x: p.x + ((x - p.x) / d) * 0.06, z: p.z + ((z - p.z) / d) * 0.06 }, 0.32, WALKABLE, OBSTACLES);
      }
      expect(Math.hypot(x - p.x, z - p.z), `reaches ${x},${z}`).toBeLessThan(0.2);
    }
    return p;
  };

  it("starts somewhere you can stand, and the hall and market are reachable", () => {
    expect(resolve(SPAWN, 0.32, WALKABLE, OBSTACLES)).toEqual(SPAWN);
    walk(SPAWN, [0, -10], [0, -37.8], [31.5, -37.8]);
  });

  it("lets you reach and open every place", () => {
    for (const place of PLACES) {
      const { x, z } = place.spot;
      expect(resolve(place.spot, 0.32, WALKABLE, OBSTACLES), place.id).toEqual(place.spot);
      expect(placeNear(place.spot)?.id, place.id).toBe(place.id);
    }
  });

  it("offers to open whatever you're standing right beside, from any side", () => {
    for (const place of PLACES) for (let i = 0; i < 16; i++) for (const r of [0.8, 1.6, 2.3]) for (const from of [place.spot, ...(place.kind === "talk" ? [place.icon] : [])]) {
      const p = { x: from.x + Math.cos(i * 0.3927) * r, z: from.z + Math.sin(i * 0.3927) * r }, q = resolve(p, 0.32, WALKABLE, OBSTACLES);
      if (Math.hypot(p.x - q.x, p.z - q.z) < 0.01) expect(placeNear(p), `${place.id} from ${r} m`).not.toBeNull();
    }
  });

  it("carries you over the pool on the footbridge, and only there", () => {
    walk({ x: -1.8, z: POOL.z }, [POOL.x, POOL.z], [-12.7, POOL.z]);
    expect(heightAt({ x: POOL.x, z: POOL.z })).toBeGreaterThan(1);
    expect(heightAt({ x: 0, z: POOL.z })).toBe(0);
    const wet = resolve({ x: POOL.x, z: POOL.z + POOL.r + 0.4 }, 0.32, WALKABLE, OBSTACLES);
    expect(Math.hypot(wet.x - POOL.x, wet.z - POOL.z)).toBeGreaterThan(POOL.r + 0.6);
  });

  const free = (p: { x: number; z: number }, r = 0.2) => { const q = resolve(p, r, WALKABLE, OBSTACLES); return Math.hypot(p.x - q.x, p.z - q.z) < 0.01; };

  it("puts you on clear ground in every district on the menu", () => {
    expect(DISTRICTS.filter((d) => !free(d.spot, 0.32)).map((d) => d.id)).toEqual([]);
  });

  it("keeps everyone who lives here on the ground and out of the furniture", () => {
    const bad: string[] = [];
    WALKERS.forEach(({ route }, n) => route.forEach((a, i) => {
      const b = route[(i + 1) % route.length], d = Math.hypot(b.x - a.x, b.z - a.z);
      for (let s = 0; s <= d; s += 0.25) {
        const p = { x: a.x + ((b.x - a.x) * s) / (d || 1), z: a.z + ((b.z - a.z) * s) / (d || 1) };
        if (!free(p)) { bad.push(`walker ${n} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`); break; }
      }
    }));
    // Stallholders and shoppers lean right into the stalls.
    STANDING.forEach(({ at }) => { if (Math.hypot(at.x - MARKET.x, at.z - MARKET.z) < MARKET.r) return; if (!free(at)) bad.push(`standing at ${at.x},${at.z}`); });
    CHATS.forEach(([x, z]) => { if (!free({ x, z }, 0.7)) bad.push(`chat at ${x},${z}`); });
    expect(bad).toEqual([]);
  });
});

describe("the railway", () => {
  it("is one smooth closed loop", () => {
    for (let s = 0; s < LENGTH; s += 0.5) {
      const a = railAt(s), b = railAt((s + 0.5) % LENGTH);
      expect(Math.hypot(b.x - a.x, b.z - a.z), `at ${s}`).toBeCloseTo(0.5, 1);
      expect(Math.hypot(a.dx, a.dz)).toBeCloseTo(1);
    }
  });

  it("takes the shorter way round", () => {
    expect(shorter(10, 30)).toBeCloseTo(20);
    expect(shorter(10, LENGTH - 10)).toBeCloseTo(-20);
  });

  it("brings a called train within seven seconds, and gets you round in good time", () => {
    const seconds = (metres: number, how: typeof HURRY) => {
      const r = { s: 0, v: 0 };
      let t = 0;
      while (Math.abs(metres - r.s) > 0.04 && t < 60) { chase(r, metres - r.s, how, 1 / 60); t += 1 / 60; }
      return t;
    };
    // Two trains share the loop, so one is never more than about a quarter of it away.
    expect(seconds(LENGTH / 4, HURRY)).toBeLessThan(7);
    expect(seconds(LENGTH / 2, CRUISE)).toBeLessThan(15);
  });

  it("stops beside every platform, with steps down to the ground", () => {
    for (const stop of STOPS) {
      const rail = railAt(stop.s);
      expect(Math.hypot(rail.x - stop.spot.x, rail.z - stop.spot.z), stop.id).toBeLessThan(4);
      expect(stepHeight(stop.spot), stop.id).toBe(DECK_Y);
      expect(stepHeight(stop.base), stop.id).toBeLessThan(0.05);
    }
  });
});
