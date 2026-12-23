import { describe, expect, it } from "vitest";
import { resolve } from "../movement";
import { ARRIVALS, DISTRICTS, FIELD, GARDEN, HOOPS, OBSTACLES, PLACES, SHIP, SHIP_OBSTACLES, SPAWN, VOLLEY, WALKABLE } from "../layout";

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
    goals.push(["volleyball", VOLLEY.x + 3, VOLLEY.z], ["basketball", HOOPS.x, HOOPS.z], ["field", FIELD.x, FIELD.z], ["garden", GARDEN.x, GARDEN.z + 8], ["pier end", 74, -4], ["far pier", -62, 21.8], ["pond path", 146, -48], ["terminal", 10, -131], ["street end", 110, 56]);
    expect(goals.filter(([, x, z]) => !reached(x, z)).map(([name]) => name)).toEqual([]);
  });
});
