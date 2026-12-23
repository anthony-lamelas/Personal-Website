import { describe, expect, it } from "vitest";
import { resolve, steer, turn, WALK_SPEED } from "../movement";
import { projects } from "@/data/projects";
import { FOUNTAIN, OBSTACLES, PLACES, POOL, SPAWN, WALKABLE, heightAt, placeNear } from "../layout";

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
      expect(placeNear(place.spot)).toBe(place);
      if (place.kind !== "experience") {
        // Round the fountain on the ring between it and the stalls.
        const a = Math.atan2(z - FOUNTAIN.z, x - FOUNTAIN.x), turnBy = Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI));
        const ring = [1, 2, 3, 4, 5, 6].map((i): [number, number] => {
          const t = Math.PI + (turnBy * i) / 6;
          return [FOUNTAIN.x + Math.cos(t) * 4.6, FOUNTAIN.z + Math.sin(t) * 4.6];
        });
        walk({ x: 31.5, z: -37.8 }, ...ring, [x, z]);
      }
      if (place.kind === "project") expect(projects.some((p) => p.id === place.id), place.id).toBe(true);
    }
  });

  it("carries you over the pool on the footbridge, and only there", () => {
    walk({ x: -1.8, z: POOL.z }, [POOL.x, POOL.z], [-12.7, POOL.z]);
    expect(heightAt({ x: POOL.x, z: POOL.z })).toBeGreaterThan(1);
    expect(heightAt({ x: 0, z: POOL.z })).toBe(0);
    const wet = resolve({ x: POOL.x, z: POOL.z + POOL.r + 0.4 }, 0.32, WALKABLE, OBSTACLES);
    expect(Math.hypot(wet.x - POOL.x, wet.z - POOL.z)).toBeGreaterThan(POOL.r + 0.6);
  });
});
