import { describe, expect, it } from "vitest";
import { resolve } from "../movement";
import { ARRIVALS, BOULEVARD, DISTRICTS, FIELD, GARDEN, HOOPS, OBSTACLES, PLACES, SHIP, SHIP_OBSTACLES, SPAWN, VOLLEY, WALKABLE } from "../layout";

const step = 0.3;
const at = (a: number, b: number) => ({ x: SPAWN.x + a * step, z: SPAWN.z + b * step });
/** Whether you can stand at each point with no ship on the pad. Only points near the pad change with the ship. */
const clear = new Map<string, boolean>();

describe("getting around the city", () => {
  it.each(ARRIVALS)("leaves everything within walking distance when the %s lands", (ship) => {
    const hull = SHIP_OBSTACLES[ship], blocks = { circles: [...OBSTACLES.circles, ...hull.circles], boxes: [...OBSTACLES.boxes, ...hull.boxes] };
    const stands = (p: { x: number; z: number }, all: typeof blocks) => { const q = resolve(p, 0.32, WALKABLE, all); return Math.hypot(p.x - q.x, p.z - q.z) < 0.05; };
    expect(resolve(SPAWN, 0.32, WALKABLE, blocks)).toEqual(SPAWN);
    // Spread out from the landing spot over a fine grid of places you can stand.
    const seen = new Set<string>(["0,0"]), queue: [number, number][] = [[0, 0]];
    for (let i = 0; i < queue.length; i++) {
      const [a, b] = queue[i];
      for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${a + da},${b + db}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const p = at(a + da, b + db);
        let ok: boolean;
        if (Math.hypot(p.x - SHIP.x, p.z - SHIP.z) < 22) ok = stands(p, blocks);
        else { ok = clear.get(key) ?? stands(p, OBSTACLES as typeof blocks); clear.set(key, ok); }
        if (ok) queue.push([a + da, b + db]);
      }
    }
    const reached = (x: number, z: number) => queue.some(([a, b]) => { const p = at(a, b); return Math.hypot(p.x - x, p.z - z) < 0.6; });
    const goals: [string, number, number][] = [...PLACES, ...DISTRICTS].map(({ id, spot }) => [id, spot.x, spot.z]);
    goals.push(["volleyball", VOLLEY.x + 3, VOLLEY.z], ["basketball", HOOPS.x, HOOPS.z], ["field", FIELD.x, FIELD.z], ["garden", GARDEN.x, GARDEN.z + 8], ["pier end", 74, -4], ["far pier", -100, 40], ["fairground", -71, 26], ["under the big top", -53.4, 22], ["coaster boarding", -75, 14.4], ["far side of the pool", -52, 50], ["skiff dock", -62, 2], ["pond path", 146, -48], ["terminal", 10, -131], ["street end", 110, 56]);
    expect(goals.filter(([, x, z]) => !reached(x, z)).map(([name]) => name)).toEqual([]);
  }, 30_000);

  it("keeps the way down the pier wide and empty", () => {
    const blocked: string[] = [];
    for (let x = BOULEVARD.x0; x <= -36; x += 0.5) for (let z = BOULEVARD.z0 + 0.8; z <= BOULEVARD.z1; z += 0.5) {
      const q = resolve({ x, z }, 0.32, WALKABLE, OBSTACLES);
      if (Math.hypot(q.x - x, q.z - z) > 0.01) blocked.push(`${x},${z}`);
    }
    expect(blocked).toEqual([]);
  });
});
