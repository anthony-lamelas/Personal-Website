import type { Obstacles, Rect, Vec, Walkable } from "./movement";

// Ground plan in metres. On screen, -z runs to the upper right and -x to the upper left.
export const PAD_R = 13;
export const BRIDGE = { half: 3, start: -11.5, end: -30 };
export const COURT = { half: 14, start: -30, end: -50 };
export const HALL = { x: 0, z: -58, wall: 14.5, steps: 18.4 };
export const POOL = { x: -7.4, z: -36.2, r: 4.1 };
/** Footbridge over the pool, running left to right. */
export const ARCH = { half: 1.1, len: 5, rise: 1.1 };
export const SHIP = { x: -6.3, z: -1.9, r: 4.7 };
export const SPAWN: Vec = { x: 1.6, z: 1.6 };

export const LAMPS: Vec[] = [
  { x: 5.2, z: -10.4 }, { x: -2.9, z: 11.1 }, { x: 11.2, z: 3.4 },
  { x: -3.9, z: -31.2 }, { x: 3.9, z: -31.2 }, { x: 12.6, z: -41.4 }, { x: -12.4, z: -42.6 },
];
export const CRATES = [
  { x: -1.9, z: 8.2, s: 1.5, c: 0x4f8a86 }, { x: -3.6, z: 8.5, s: 1.5, c: 0x4f8a86 },
  { x: -2.4, z: 9.7, s: 1.1, c: 0xcdb48c }, { x: 6.9, z: 8.2, s: 1.3, c: 0x4f8a86 },
  { x: 5.6, z: 8.9, s: 0.9, c: 0xcdb48c },
];
export const PLANTERS = [
  { x: 9.3, z: -5.2, s: 2.2 }, { x: 8.2, z: -33.4, s: 2.6 }, { x: 12, z: -32.6, s: 2 }, { x: -12.1, z: -31.8, s: 2 },
  { x: 11, z: -43.6, s: 2.4 }, { x: -9.8, z: -44, s: 2.4 },
];
export const DROID: Vec = { x: 3.9, z: 5.9 };
export const CONES: Vec[] = [{ x: 0.4, z: -3.6 }, { x: 1.1, z: -2.7 }, { x: 0.2, z: 1.3 }];
export const PUMP: Vec = { x: -6.6, z: 6.6 };

/** The way from the court to the market. */
export const WAY = { z: -37.8, half: 2.5, start: 14, end: 24 };
export const MARKET = { x: 38, z: -37.8, r: 15 };
const at = (x: number, z: number): Vec => ({ x: MARKET.x + x, z: MARKET.z + z });

/** `side` is the direction the counter faces; both are sides the camera can see. */
const stall = (project: string, x: number, z: number, side: "x" | "z", color: number) => {
  const p = at(x, z), front = (d: number, along = 0): Vec => (side === "x" ? { x: p.x + d, z: p.z + along } : { x: p.x + along, z: p.z + d });
  return { project, ...p, side, color, spot: front(2.2), keeper: front(0.25, 0.3) };
};
export const STALLS = [
  stall("ontime", -7.5, -7.2, "z", 0xe0703c), stall("fedspend", 2.2, -10, "z", 0x5a8c46), stall("rl-hls", 10, -4.2, "z", 0xe0ac38),
  stall("sleepgap", -9.8, 4.6, "x", 0x3f7f96), stall("paddleprompt", -4.4, 10, "x", 0xb8433f), stall("science-qa", 4, 10.5, "x", 0x3f9a8a),
];
export const BOARD = { ...at(7, -10.8), spot: at(7, -9.1) };
export const FOUNTAIN = { ...at(0, 0), r: 2.8 };
export const MARKET_LAMPS = [at(-12.9, 3.6), at(5.8, -7.2), at(0.2, 12.4), at(12.9, 0.8)];
export const MARKET_PLANTERS = [
  { ...at(11, 6.2), s: 2.2 }, { ...at(-12.2, -4.3), s: 1.8 }, { ...at(-1.6, -12.3), s: 2 }, { ...at(-9.4, 9.2), s: 1.7 },
];
export const SHOPPERS = [{ ...at(1, -8.1), face: Math.PI }, { ...at(-7.8, 5.9), face: -Math.PI / 2 }, { ...at(6.1, 11.7), face: -Math.PI / 2 }];

/** Spots where you can stop and open something. */
export type Place = { id: string; kind: "project" | "board" | "experience"; spot: Vec; r: number; icon: Vec & { y: number } };
export const PLACES: Place[] = [
  ...STALLS.map((s): Place => ({ id: s.project, kind: "project", spot: s.spot, r: 1.7, icon: { x: s.x, y: 4.1, z: s.z } })),
  { id: "board", kind: "board", spot: BOARD.spot, r: 1.6, icon: { x: BOARD.x, y: 3.9, z: BOARD.z } },
  { id: "experience", kind: "experience", spot: { x: 0, z: -38.4 }, r: 2.6, icon: { x: 0, y: 3.6, z: -41.4 } },
];
/** The closest place within reach, if any. */
export function placeNear(p: Vec): Place | null {
  let best: Place | null = null, bestD = Infinity;
  for (const place of PLACES) {
    const d = Math.hypot(place.spot.x - p.x, place.spot.z - p.z);
    if (d < place.r && d < bestD) { best = place; bestD = d; }
  }
  return best;
}

/** Height of the ground, which is flat apart from the footbridge. */
export function heightAt({ x, z }: Vec) {
  const d = x - POOL.x;
  return Math.abs(z - POOL.z) < ARCH.half && Math.abs(d) < ARCH.len ? ARCH.rise * (1 - (d / ARCH.len) ** 2) : 0;
}

const square = (x: number, z: number, s: number): Rect => ({ x0: x - s / 2, x1: x + s / 2, z0: z - s / 2, z1: z + s / 2 });

export const WALKABLE: Walkable = {
  circles: [{ x: 0, z: 0, r: PAD_R - 0.7 }, { x: MARKET.x, z: MARKET.z, r: MARKET.r - 0.7 }],
  rects: [
    { x0: -BRIDGE.half + 0.4, x1: BRIDGE.half - 0.4, z0: COURT.start - 2, z1: BRIDGE.start + 1 },
    { x0: -COURT.half + 0.5, x1: COURT.half - 0.5, z0: COURT.end + 1, z1: COURT.start },
    { x0: COURT.half - 2, x1: WAY.end + 1, z0: WAY.z - WAY.half + 0.3, z1: WAY.z + WAY.half - 0.3 },
  ],
};
export const OBSTACLES: Obstacles = {
  circles: [
    ...LAMPS.map((l) => ({ ...l, r: 0.28 })),
    { x: SHIP.x, z: SHIP.z, r: SHIP.r },
    // The pool's rim, left open where the footbridge crosses.
    ...Array.from({ length: 72 }, (_, i) => (i / 72) * Math.PI * 2).filter((a) => Math.abs(Math.sin(a) * POOL.r) > ARCH.half + 0.3)
      .map((a) => ({ x: POOL.x + Math.cos(a) * POOL.r, z: POOL.z + Math.sin(a) * POOL.r, r: 0.45 })),
    { x: FOUNTAIN.x, z: FOUNTAIN.z, r: FOUNTAIN.r + 0.45 },
    ...MARKET_LAMPS.map((l) => ({ ...l, r: 0.28 })),
    ...SHOPPERS.map(({ x, z }) => ({ x, z, r: 0.3 })),
    { x: HALL.x, z: HALL.z, r: HALL.steps },
    { ...DROID, r: 0.42 }, { ...PUMP, r: 0.75 },
    ...CONES.map((c) => ({ ...c, r: 0.16 })),
  ],
  boxes: [
    { x0: SHIP.x - 2.2, x1: SHIP.x + 2.2, z0: SHIP.z - 7, z1: SHIP.z },
    { x0: SHIP.x + 2.6, x1: SHIP.x + 4.7, z0: SHIP.z - 5.6, z1: SHIP.z - 1 },
    { x0: SHIP.x + 3.5, x1: SHIP.x + 6.3, z0: SHIP.z + 0.3, z1: SHIP.z + 1.9 },
    ...[-1, 1].map((s) => ({ x0: POOL.x - 4.6, x1: POOL.x + 4.6, z0: POOL.z + s * (ARCH.half + 0.06) - 0.1, z1: POOL.z + s * (ARCH.half + 0.06) + 0.1 })),
    ...STALLS.map(({ x, z, side }) => side === "x" ? { x0: x - 1.25, x1: x + 1.25, z0: z - 1.9, z1: z + 1.9 } : { x0: x - 1.9, x1: x + 1.9, z0: z - 1.25, z1: z + 1.25 }),
    { x0: BOARD.x - 1.8, x1: BOARD.x + 1.8, z0: BOARD.z - 0.35, z1: BOARD.z + 0.35 },
    ...MARKET_PLANTERS.map(({ x, z, s }) => square(x, z, s)),
    ...CRATES.map(({ x, z, s }) => square(x, z, s)),
    ...PLANTERS.map(({ x, z, s }) => square(x, z, s)),
  ],
};
