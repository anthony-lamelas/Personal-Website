import { describe, expect, it } from "vitest";
import { DISTRICTS, PLACES } from "../layout";
import { resolve } from "../movement";
import { STOPS } from "../rail";
import { BALCONY, BEAT, CLUB_DOOR, HALL, HALL_IN, HALL_OUT, LANDING, UNDER_OBSTACLES, UNDER_PLACES, UNDER_WALK, floorAt } from "../under/plan";

describe("level 718", () => {
  const walks = (start: { x: number; z: number }, goals: { id: string; x: number; z: number }[]) => {
    const step = 0.25, at = (a: number, b: number) => ({ x: start.x + a * step, z: start.z + b * step });
    const stands = (p: { x: number; z: number }) => { const q = resolve(p, 0.32, UNDER_WALK, UNDER_OBSTACLES); return Math.hypot(p.x - q.x, p.z - q.z) < 0.04; };
    expect(stands(start)).toBe(true);
    const seen = new Set(["0,0"]), queue: [number, number][] = [[0, 0]];
    for (const [a, b] of queue) for (const [da, db] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const key = `${a + da},${b + db}`;
      if (seen.has(key)) continue;
      seen.add(key);
      if (stands(at(a + da, b + db))) queue.push([a + da, b + db]);
    }
    expect(goals.filter((g) => !queue.some(([a, b]) => { const p = at(a, b); return Math.hypot(p.x - g.x, p.z - g.z) < 0.4; })).map((g) => g.id)).toEqual([]);
  };
  const spots = UNDER_PLACES.map((p) => ({ id: p.id, ...p.spot })), inHall = (p: { z: number }) => p.z < HALL.z + 50;

  it("lets you walk from the lift to everything on the street", () => {
    walks({ x: LANDING.x + 2.8, z: LANDING.z }, [...spots.filter((p) => !inHall(p)), { id: "the club door", x: CLUB_DOOR.x, z: -0.3 }, { id: "far side of the pit", x: -3, z: 25 }, ...BEAT.map((p, i) => ({ id: `beat ${i}`, ...p }))]);
  });

  it("lets you walk about the club, up to its balcony and out again", () => {
    const top = { x: HALL.x - 9.2, z: HALL.z - 9.2 };
    expect([floorAt(top), floorAt(HALL_IN), floorAt(HALL)]).toEqual([BALCONY.y, 0, 0]);
    walks(HALL_IN, [...spots.filter(inHall), { id: "behind the bar", x: HALL.x - 5, z: HALL.z - 5 }, { id: "the balcony", ...top }, { id: "the way out", x: HALL.x + HALL.door, z: HALL_OUT + 0.1 }]);
  });

  it("only lets you onto the balcony by the stairs", () => {
    for (let i = 0; i < 400; i++) {
      const a = (i / 400) * Math.PI * 2, at = (r: number) => ({ x: HALL.x + Math.cos(a) * r, z: HALL.z + Math.sin(a) * r });
      let p = at(9.6), most = 0;
      for (let j = 0; j < 40; j++) { const before = floorAt(p); p = resolve({ x: p.x + Math.cos(a) * 0.14, z: p.z + Math.sin(a) * 0.14 }, 0.32, UNDER_WALK, UNDER_OBSTACLES); most = Math.max(most, Math.abs(floorAt(p) - before)); }
      expect(most).toBeLessThan(0.3);
    }
  });

  it("can only be reached by the lift", () => {
    const menu = JSON.stringify([DISTRICTS, STOPS]).toLowerCase();
    for (const word of ["lift", "718", "underworld"]) expect(menu).not.toContain(word);
    expect(PLACES.filter((p) => p.kind === "lift").map((p) => p.id)).toEqual(["lift"]);
  });
});

describe("people you can talk to", () => {
  it("all have something to say", async () => {
    const { LINES } = await import("../lines"), { PLACES } = await import("../layout"), { UNDER_PLACES } = await import("../under/plan");
    for (const p of [...PLACES, ...UNDER_PLACES]) if (p.kind === "talk" && p.id !== "dealer") expect(LINES[p.id], p.id).toBeDefined();
  });
});
