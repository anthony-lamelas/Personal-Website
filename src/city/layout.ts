import type { Obstacles, Rect, Vec, Walkable } from "./movement";
import { STOPS, stepHeight } from "./rail";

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
const stall = (x: number, z: number, side: "x" | "z", color: number) => {
  const p = at(x, z), front = (d: number, along = 0): Vec => (side === "x" ? { x: p.x + d, z: p.z + along } : { x: p.x + along, z: p.z + d });
  return { ...p, side, color, spot: front(2.2), keeper: front(0.25, 0.3) };
};
export const STALLS = [
  stall(-7.5, -7.2, "z", 0xe0703c), stall(2.2, -10, "z", 0x5a8c46), stall(10, -4.2, "z", 0xe0ac38),
  stall(-9.8, 4.6, "x", 0x3f7f96), stall(-4.4, 10, "x", 0xb8433f), stall(4, 10.5, "x", 0x3f9a8a),
];
export const FOUNTAIN = { ...at(0, 0), r: 2.8 };
export const MARKET_LAMPS = [at(-12.9, 3.6), at(5, -13), at(-2.4, 13), at(12.6, 3.4)];
export const MARKET_PLANTERS = [
  { ...at(11, 6.2), s: 2.2 }, { ...at(-12.2, -4.3), s: 1.8 }, { ...at(-1.6, -12.3), s: 2 }, { ...at(-9.4, 9.2), s: 1.7 },
];
export const SHOPPERS = [{ ...at(1, -8.1), face: Math.PI }, { ...at(-7.8, 5.9), face: -Math.PI / 2 }, { ...at(6.1, 11.7), face: -Math.PI / 2 }];

// The outer districts. Rectangles are decks; the rest are round platforms.
export const GARDEN = { x: 80, z: -37.8, r: 17 };
export const DOME = { x: 87.2, z: -39, r: 7.4, gate: 1.3 };
export const TORCH_HALL = { x: 73.5, z: -46, w: 8, d: 7, h: 4.8 };
export const SIGNAL = { x: 34, z: -70, r: 9 };
export const MAST: Vec = { x: 32.4, z: -72.2 };
export const STATION: Rect = { x0: 26, x1: 50, z0: -14, z1: 16.8 };
export const PIER: Rect = { x0: 50, x1: 80, z0: -7, z1: -2.4 };
export const GALLEON = { x: 68, z: 2.6 };
export const PARK: Rect = { x0: -64, x1: -22.2, z0: -76, z1: -20 };
export const VOLLEY = { x: -36.5, z: -29, w: 17, d: 11 };
export const HOOPS = { x: -55, z: -30, w: 12, d: 13 };
export const FIELD = { x: -44, z: -59, w: 28, d: 14 };
export const STATUE: Vec = { x: -26.4, z: -22.4 };
export const QUARTER: Rect = { x0: -13, x1: 15, z0: 24, z1: 50 };
/** Old quarter buildings. Those nearer the camera stay low so they never hide the alley. */
export const HOUSES = [
  { x0: -12.5, x1: -4, z0: 25, z1: 31, h: 6.6, c: 0x7a5a56 }, { x0: -12.5, x1: -5, z0: 31.4, z1: 38, h: 8.8, c: 0x6a5562 },
  { x0: -12.6, x1: -11.4, z0: 38, z1: 47, h: 4, c: 0x72605c }, { x0: 7.4, x1: 14.4, z0: 25.4, z1: 30, h: 3.4, c: 0x80604f },
];
export const MYSTERY: Vec = { x: -9.2, z: 42 };
export const SPIRE = { x: 19, z: -19, r: 3 };

export const OUTER_LAMPS: Vec[] = [
  { x: 66.5, z: -34.8 }, { x: 79, z: -33.4 }, { x: 78.6, z: -43.2 }, { x: 88.4, z: -24.4 },
  { x: 29.4, z: -66.2 }, { x: 28.5, z: -73.4 }, { x: 27.4, z: 9.6 }, { x: 48.6, z: 9.6 }, { x: 34.6, z: -12.8 }, { x: 41.4, z: -12.8 },
  { x: 62, z: -6.2 }, { x: 72, z: -6.2 }, { x: -25.2, z: -33 }, { x: -46.8, z: -22 }, { x: -46.8, z: -37.4 }, { x: -27.6, z: -44.6 }, { x: -1.6, z: 25.2 }, { x: 6.2, z: 47.6 },
];
export const OUTER_PLANTERS = [
  { x: 74.6, z: -35.6, s: 2.4 }, { x: 84, z: -26.6, s: 2.6 }, { x: 72.4, z: -27.6, s: 2.2 }, { x: 79.4, z: -51.4, s: 1.8 },
  { x: 28.2, z: -12, s: 2 }, { x: 47.8, z: -12, s: 2 }, { x: 27.6, z: -69.6, s: 1.5 },
];
export const PALMS: Vec[] = [{ x: -62.4, z: -22 }, { x: -62.4, z: -38 }, { x: -47.4, z: -40 }, { x: -48, z: -25.4 }, { x: -30, z: -40.6 }];
export const BENCHES: Vec[] = [{ x: 31.5, z: -4.4 }, { x: 44.5, z: -4.4 }, { x: -36.5, z: -38.4 }, { x: 77, z: -29.2 }, { x: -41, z: -21.4 }];
export const KIOSKS: Vec[] = [{ x: 30, z: -8.6 }, { x: 46, z: -8.6 }];
export const PIER_CARGO = [{ x: 58.6, z: -6, s: 1 }, { x: 77.8, z: -5.6, s: 1.4 }, { x: 76.2, z: -6, s: 0.9 }];
export const QUARTER_CLUTTER = [
  { x: 12.6, z: 36.4, s: 2.6 }, { x: 12.6, z: 41.4, s: 2.6 }, { x: 13.4, z: 45.6, s: 1.2 }, { x: -3, z: 33, s: 1 }, { x: -3.4, z: 36.6, s: 0.9 }, { x: -10.2, z: 45.6, s: 1.2 }, { x: 3, z: 48.4, s: 1.3 }, { x: 6.6, z: 33.4, s: 1 },
];

/** Project hall: one building with every project on its front. */
export const PLAZA: Rect = { x0: 44, x1: 84, z0: -92.8, z1: -62 };
export const EXPO = { x0: 49, x1: 66, z0: -88, z1: -79, h: 8.6 };
export const SKYPORT: Rect = { x0: -10, x1: 60, z0: -142, z1: -95.2 };
export const BERTHS = [{ x: 3, z: -116, r: 7.4 }, { x: 24, z: -118, r: 7.4 }, { x: 46, z: -116, r: 7.4 }];
export const TERMINAL = { x0: -2, x1: 44, z0: -141, z1: -132, h: 6 };
/** Baggage trolleys: where, and how many cases are on each. */
export const CARTS: [number, number, number][] = [[14, -110.5, 5], [36, -111.5, 4], [10, -129.4, 6], [47, -128.6, 3]];
export const PLINTHS: Vec[] = [{ x: 51.2, z: -75.4 }, { x: 64, z: -75.4 }];
export const CONTROL = { x: 53, z: -136, r: 2.6 };
export const MEADOW: Rect = { x0: 102.4, x1: 156, z0: -66, z1: -16 };
export const POND = { x: 137, z: -47, r: 7.5 };
export const BANDSTAND = { x: 121, z: -36, r: 3 };
export const STREET: Rect = { x0: 28, x1: 116, z0: 19.2, z1: 70 };
export const ROAD = { z0: 41.5, z1: 49 };
export const SHOPS = [
  { x0: 32, x1: 38.5, z0: 26, z1: 35, h: 5.6, c: 0xd98f6a, kind: "bakery" }, { x0: 38.5, x1: 45, z0: 26, z1: 35, h: 7, c: 0x5f8f8b, kind: "books" },
  { x0: 54, x1: 61, z0: 26, z1: 35, h: 5.2, c: 0xc9a24e, kind: "flowers" }, { x0: 61, x1: 69, z0: 26, z1: 35, h: 6.2, c: 0x8a5d74, kind: "records" },
  { x0: 84, x1: 95, z0: 26, z1: 35, h: 7.8, c: 0xa8483a, kind: "cinema" }, { x0: 95, x1: 102, z0: 26, z1: 35, h: 6.4, c: 0x6d8a55, kind: "tea" }, { x0: 102, x1: 108.5, z0: 26, z1: 35, h: 5.4, c: 0xd0a35c, kind: "toys" },
] as const;
export const TRUCKS = [{ x: 60, z: 60, c: 0xe0703c }, { x: 70, z: 60, c: 0x3f8f8d }, { x: 80, z: 60, c: 0xe0ac38 }];
export const TABLES: Vec[] = [{ x: 58, z: 65.4 }, { x: 63, z: 66.6 }, { x: 68, z: 65.2 }, { x: 73, z: 66.8 }, { x: 78, z: 65.4 }, { x: 83, z: 66.6 }, { x: 34, z: 38 }, { x: 39, z: 38 }, { x: 97, z: 38 }, { x: 101, z: 38 }];
export const SQUARE = { x: 42, z: 60, r: 3 };
export const HARBOUR: Rect = { x0: -100, x1: -24, z0: -2, z1: 56 };
/** Dry parts of the harbour; the rest of it is water. */
export const QUAYS: Rect[] = [{ x0: -46, x1: -24, z0: -2, z1: 56 }, { x0: -66, x1: -46, z0: -2, z1: 6 }, { x0: -68, x1: -46, z0: 20, z1: 24.4 }, { x0: -62, x1: -46, z0: 41, z1: 44.4 }];
export const WHEEL = { x: -73, z: 22.2, r: 8.4 };

export const FAR_LAMPS: Vec[] = [
  { x: 47.6, z: -73 }, { x: 68.4, z: -78 }, { x: 82.4, z: -64 }, { x: 58, z: -63.6 }, { x: 82.4, z: -86 },
  { x: 33, z: -97.4 }, { x: 13.6, z: -107 }, { x: 35, z: -107 }, { x: 57.6, z: -104 }, { x: -8.4, z: -104 }, { x: 13.6, z: -129 }, { x: 35, z: -129 },
  { x: 106.6, z: -33.6 }, { x: 116, z: -24 }, { x: 125.4, z: -32.8 }, { x: 128, z: -56 }, { x: 113, z: -58 }, { x: 146, z: -36 },
  ...[31, 47, 52.4, 66, 85, 99, 113].map((x) => ({ x, z: 40.4 })), ...[38, 54, 70, 88, 104].map((x) => ({ x, z: 50.2 })), { x: 72, z: 27 },
  { x: -26, z: 14 }, { x: -26, z: 32 }, { x: -26, z: 48 }, { x: -44.6, z: 8 }, { x: -44.6, z: 33 }, { x: -44.6, z: 52 }, { x: -62, z: 4.6 }, { x: -58, z: 23.4 },
];
export const FAR_PLANTERS = [
  { x: 70.8, z: -66, s: 2.4 }, { x: 76.6, z: -66, s: 2.4 }, { x: 70.8, z: -74, s: 2.4 }, { x: 76.6, z: -74, s: 2.4 }, { x: 53, z: -65, s: 2 },
  { x: 56, z: -98.4, s: 2 }, { x: -6, z: -98.4, s: 2.2 }, { x: 48.6, z: 23, s: 1.8 }, { x: 80.6, z: 37, s: 2 }, { x: 73, z: 37, s: 2 },
  { x: 50, z: 56, s: 1.8 }, { x: 34, z: 56, s: 1.8 }, { x: 34, z: 65, s: 1.8 }, { x: 50, z: 65, s: 1.8 }, { x: 92, z: 56, s: 1.8 }, { x: 99, z: 63, s: 2 }, { x: 107, z: 56, s: 1.8 },
  { x: -28, z: 23, s: 2 }, { x: -28, z: 40, s: 2 },
];
export const TREES = [
  { x: 107, z: -62, s: 4.4 }, { x: 113, z: -63, s: 5 }, { x: 120, z: -61.5, s: 4.6 }, { x: 128, z: -63, s: 5.2 }, { x: 136, z: -62.4, s: 4.6 }, { x: 144, z: -63, s: 5 }, { x: 151, z: -61, s: 4.8 },
  { x: 109, z: -53, s: 4 }, { x: 118, z: -52, s: 4.4 }, { x: 152, z: -52, s: 4.6 }, { x: 149, z: -43, s: 4 }, { x: 108.6, z: -40, s: 3.8 }, { x: 153, z: -31, s: 3.8 }, { x: 126, z: -42, s: 3.6 }, { x: 106.4, z: -22, s: 3.4 }, { x: 122, z: -20, s: 3 }, { x: 137, z: -19.6, s: 3 }, { x: 150, z: -20, s: 3 },
];
export const FAR_PALMS: Vec[] = [{ x: -42.4, z: 12 }, { x: -42.4, z: 28.4 }, { x: -42.4, z: 37 }, { x: -42.4, z: 49 }, { x: -50, z: 0.4 }, { x: -60, z: 0.4 }];
export const FAR_BENCHES: Vec[] = [
  { x: 61, z: -69 }, { x: 66, z: -69 }, { x: 53, z: -71 }, { x: 8, z: -103.6 }, { x: 24, z: -103.6 }, { x: 44, z: -103.6 }, { x: 116, z: -39.6 }, { x: 127, z: -37 }, { x: 131, z: -36.4 }, { x: 143, z: -57 }, { x: 42, z: 54.6 }, { x: 58, z: 38 }, { x: 65, z: 38 }, { x: 89, z: 38 },
  { x: -34, z: 1 }, { x: -34, z: 52 }, { x: -52, z: 42 }, { x: -52, z: 5 },
];
export const PARASOLS: Vec[] = [{ x: -40, z: 16 }, { x: -40, z: 20.6 }, { x: -40, z: 33 }, { x: -40, z: 41 }, { x: -40, z: 45.4 }];
export const HUTS = [{ x: -31, z: 27, s: 2.6, c: 0x3f8f8d }, { x: -31, z: 44, s: 2.6, c: 0xe0703c }];

/** Straight bridges between districts. `from` and `to` run along `axis`; `at` is the other coordinate. */
export type Bridge = { axis: "x" | "z"; from: number; to: number; at: number; half: number };
export const BRIDGES: Bridge[] = [
  { axis: "x", from: 13, to: 26, at: 0, half: 2 },
  { axis: "z", from: 13, to: 24, at: 1.9, half: 2 },
  { axis: "x", from: 53, to: 63, at: -37.8, half: 2.2 },
  { axis: "z", from: -61, to: -52.4, at: 34, half: 1.7 },
  { axis: "z", from: -22.8, to: -14, at: 38, half: 2 },
  { axis: "x", from: -22.2, to: -14, at: -36.2, half: 2 },
  { axis: "x", from: -24, to: -10.6, at: 7, half: 1.8 },
  { axis: "z", from: -62, to: -49.6, at: 46.2, half: 1.8 },
  { axis: "x", from: 42.6, to: 44, at: -70, half: 1.8 },
  { axis: "z", from: -95.2, to: -77.9, at: 37.6, half: 1.7 },
  { axis: "x", from: 94.4, to: 102.4, at: -30, half: 2 },
  { axis: "z", from: -16, to: 19.2, at: 112, half: 2.4 },
  { axis: "x", from: 15, to: 28, at: 33, half: 1.6 },
  { axis: "z", from: 16.8, to: 19.2, at: 47.6, half: 2 },
  { axis: "z", from: -20, to: -2, at: -55, half: 2.2 },
];

/** Small landing beside the harbour bridge, at the foot of the pad's station. */
export const HALT: Rect = { x0: -19.6, x1: -16.7, z0: -16.2, z1: 5.3 };

/** Every district, for the menu bar. */
export const DISTRICTS: { id: string; name: string; about: string; spot: Vec }[] = [
  { id: "pad", name: "Landing pad", about: "Where you arrived", spot: { x: 6, z: 1 } },
  { id: "projects", name: "Project hall", about: "Every project on one board", spot: { x: 57.5, z: -73.4 } },
  { id: "market", name: "Market", about: "Stalls and the fountain", spot: { x: 38, z: -32.6 } },
  { id: "hall", name: "Domed hall", about: "Experience", spot: { x: 2, z: -36 } },
  { id: "garden", name: "Glass garden", about: "About me and education", spot: { x: 78, z: -31.6 } },
  { id: "signal", name: "Signal tower", about: "Contact", spot: { x: 36, z: -64.4 } },
  { id: "park", name: "Sports park", about: "A game on in the stadium", spot: { x: -44, z: -47.4 } },
  { id: "station", name: "Central station", about: "Ride the loop", spot: { x: 38, z: 3 } },
  { id: "street", name: "High street", about: "Shops, cinema and food trucks", spot: { x: 76, z: 39 } },
  { id: "harbour", name: "Harbour", about: "Beach, boats and the big wheel", spot: { x: -36, z: 22 } },
  { id: "meadow", name: "Meadow", about: "Pond, kites and live music", spot: { x: 121, z: -29.6 } },
  { id: "skyport", name: "Skyport", about: "Ships coming and going", spot: { x: 24, z: -106 } },
  { id: "dock", name: "Sky dock", about: "A ship that sails on air", spot: { x: 64, z: -4.4 } },
  { id: "quarter", name: "Old quarter", about: "Lanterns, showers and a box", spot: { x: 2, z: 34 } },
];

/** Spots where you can stop and open something. */
export type Place = { id: string; kind: "board" | "experience" | "about" | "education" | "contact" | "belen" | "box" | "train"; name?: string; spot: Vec; r: number; icon: Vec & { y: number } };
export const PLACES: Place[] = [
  { id: "board", kind: "board", name: "Projects", spot: { x: 57.5, z: -76 }, r: 3.4, icon: { x: 57.5, y: 12.4, z: -78.4 } },
  { id: "experience", kind: "experience", spot: { x: 0, z: -38.4 }, r: 2.6, icon: { x: 0, y: 3.6, z: -41.4 } },
  { id: "about", kind: "about", name: "About me", spot: { x: DOME.x, z: DOME.z + 2.6 }, r: 1.8, icon: { x: DOME.x, y: 4.4, z: DOME.z + 0.4 } },
  { id: "education", kind: "education", name: "Education", spot: { x: TORCH_HALL.x, z: TORCH_HALL.z + 4.9 }, r: 1.7, icon: { x: TORCH_HALL.x, y: 3.6, z: TORCH_HALL.z + 4.4 } },
  { id: "contact", kind: "contact", name: "Contact", spot: { x: 34, z: -66.2 }, r: 1.8, icon: { x: 34, y: 2.9, z: -67.8 } },
  { id: "belen", kind: "belen", name: "Belen volleyball court", spot: { x: STATUE.x - 0.2, z: STATUE.z - 2 }, r: 1.5, icon: { x: STATUE.x, y: 4, z: STATUE.z } },
  { id: "box", kind: "box", name: "A cardboard box", spot: { x: MYSTERY.x + 1.5, z: MYSTERY.z + 0.4 }, r: 1.5, icon: { x: MYSTERY.x, y: 2, z: MYSTERY.z } },
  ...STOPS.map((s): Place => ({ id: s.id, kind: "train", name: `Train: ${s.name}`, spot: s.spot, r: 4.4, icon: { ...s.spot, y: 7.4 } })),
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

/** Height of the ground, which is flat apart from the footbridge and the train platforms. */
export function heightAt({ x, z }: Vec) {
  const d = x - POOL.x;
  return Math.abs(z - POOL.z) < ARCH.half && Math.abs(d) < ARCH.len ? ARCH.rise * (1 - (d / ARCH.len) ** 2) : stepHeight({ x, z });
}

/** Bridges overlap the platforms at both ends so you never catch on a seam. */
const span = ({ axis, from, to, at: c, half }: Bridge): Rect =>
  axis === "x" ? { x0: from - 1.6, x1: to + 1.6, z0: c - half + 0.1, z1: c + half - 0.1 } : { x0: c - half + 0.1, x1: c + half - 0.1, z0: from - 1.6, z1: to + 1.6 };
const inset = (r: Rect, d = 0.45): Rect => ({ x0: r.x0 + d, x1: r.x1 - d, z0: r.z0 + d, z1: r.z1 - d });
const square = (x: number, z: number, s: number): Rect => ({ x0: x - s / 2, x1: x + s / 2, z0: z - s / 2, z1: z + s / 2 });

export const WALKABLE: Walkable = {
  circles: [{ x: 0, z: 0, r: PAD_R - 0.7 }, { x: MARKET.x, z: MARKET.z, r: MARKET.r - 0.7 },
    { x: GARDEN.x, z: GARDEN.z, r: GARDEN.r - 0.7 }, { x: SIGNAL.x, z: SIGNAL.z, r: SIGNAL.r - 0.7 }],
  rects: [
    { x0: -BRIDGE.half + 0.4, x1: BRIDGE.half - 0.4, z0: COURT.start - 2, z1: BRIDGE.start + 1 },
    { x0: -COURT.half + 0.5, x1: COURT.half - 0.5, z0: COURT.end + 1, z1: COURT.start },
    { x0: COURT.half - 2, x1: WAY.end + 1, z0: WAY.z - WAY.half + 0.3, z1: WAY.z + WAY.half - 0.3 },
    ...BRIDGES.map(span), ...[STATION, PARK, QUARTER, PLAZA, SKYPORT, MEADOW, STREET].map((r) => inset(r)),
    ...QUAYS.map((r, i) => (i ? { ...inset(r), x1: r.x1 + 1 } : inset(r))), { ...inset(HALT, 0.1), z1: 7 },
    // Platforms and stairs, overlapping the ground at the foot.
    ...STOPS.map(({ alongX, platform: p, foot, down }): Rect => {
      const lo = Math.min(alongX ? p.x0 : p.z0, foot + down * 1.2), hi = Math.max(alongX ? p.x1 : p.z1, foot + down * 1.2);
      return alongX ? { ...p, x0: lo, x1: hi } : { ...p, z0: lo, z1: hi };
    }), { ...inset(PIER), x0: PIER.x0 - 1.6 },
  ],
};
export const OBSTACLES: Obstacles = {
  circles: [
    ...LAMPS.map((l) => ({ ...l, r: 0.28 })),
    // The pool's rim, left open where the footbridge crosses.
    ...Array.from({ length: 72 }, (_, i) => (i / 72) * Math.PI * 2).filter((a) => Math.abs(Math.sin(a) * POOL.r) > ARCH.half + 0.3)
      .map((a) => ({ x: POOL.x + Math.cos(a) * POOL.r, z: POOL.z + Math.sin(a) * POOL.r, r: 0.45 })),
    { x: FOUNTAIN.x, z: FOUNTAIN.z, r: FOUNTAIN.r + 0.45 },
    ...MARKET_LAMPS.map((l) => ({ ...l, r: 0.28 })),
    { x: HALL.x, z: HALL.z, r: HALL.steps },
    { ...DROID, r: 0.42 }, { ...PUMP, r: 0.75 },
    ...CONES.map((c) => ({ ...c, r: 0.16 })),
    ...OUTER_LAMPS.map((l) => ({ ...l, r: 0.28 })), ...PALMS.map((p) => ({ ...p, r: 0.8 })), ...FAR_LAMPS.map((l) => ({ ...l, r: 0.28 })), ...FAR_PALMS.map((p) => ({ ...p, r: 0.8 })),
    ...TREES.map(({ x, z }) => ({ x, z, r: 0.5 })), ...PARASOLS.map((p) => ({ ...p, r: 0.9 })), ...TABLES.map((p) => ({ ...p, r: 0.9 })),
    ...BERTHS.map(({ x, z, r }) => ({ x, z, r: r + 0.3 })), { ...CONTROL, r: CONTROL.r + 0.4 }, { ...POND, r: POND.r + 0.5 }, { ...BANDSTAND, r: BANDSTAND.r + 0.3 }, { ...SQUARE, r: SQUARE.r + 0.45 },
    // The dome's glass wall, open at the gate facing the camera, and the pond inside.
    ...Array.from({ length: 96 }, (_, i) => (i / 96) * Math.PI * 2).filter((a) => !(Math.sin(a) > 0 && Math.abs(Math.cos(a) * DOME.r) < DOME.gate + 0.35))
      .map((a) => ({ x: DOME.x + Math.cos(a) * DOME.r, z: DOME.z + Math.sin(a) * DOME.r, r: 0.4 })),
    { x: DOME.x, z: DOME.z - 1.4, r: 2.7 },
    { ...MAST, r: 2.5 }, { x: 34, z: -67.9, r: 0.8 },
    { x: HOOPS.x, z: HOOPS.z - HOOPS.d / 2 - 0.2, r: 0.5 },
    ...[-1, 1].map((s) => ({ x: FIELD.x + s * (FIELD.w / 2 - 0.4), z: FIELD.z, r: 0.25 })),
  ],
  boxes: [
    ...[-1, 1].map((s) => ({ x0: POOL.x - 4.6, x1: POOL.x + 4.6, z0: POOL.z + s * (ARCH.half + 0.06) - 0.1, z1: POOL.z + s * (ARCH.half + 0.06) + 0.1 })),
    ...STALLS.map(({ x, z, side }) => side === "x" ? { x0: x - 1.25, x1: x + 1.25, z0: z - 1.9, z1: z + 1.9 } : { x0: x - 1.9, x1: x + 1.9, z0: z - 1.25, z1: z + 1.25 }),
    ...CARTS.map(([x, z]) => ({ x0: x - 0.9, x1: x + 0.9, z0: z - 0.5, z1: z + 0.5 })), ...PLINTHS.map(({ x, z }) => square(x, z, 1.4)),
    ...STOPS.flatMap((s) => s.rails), EXPO, TERMINAL, ...SHOPS,
    ...FAR_PLANTERS.map(({ x, z, s }) => square(x, z, s)), ...HUTS.map(({ x, z, s }) => square(x, z, s)),
    ...TRUCKS.map(({ x, z }) => ({ x0: x - 2.4, x1: x + 2.4, z0: z - 1.2, z1: z + 1.2 })),
    ...MARKET_PLANTERS.map(({ x, z, s }) => square(x, z, s)),
    ...CRATES.map(({ x, z, s }) => square(x, z, s)),
    ...PLANTERS.map(({ x, z, s }) => square(x, z, s)),
    ...OUTER_PLANTERS.map(({ x, z, s }) => square(x, z, s)),
    { x0: TORCH_HALL.x - TORCH_HALL.w / 2 - 0.3, x1: TORCH_HALL.x + TORCH_HALL.w / 2 + 0.3, z0: TORCH_HALL.z - TORCH_HALL.d / 2 - 0.3, z1: TORCH_HALL.z + TORCH_HALL.d / 2 + 0.3 },
    // Net, statue, stands and the snow wall round the field, which opens in the middle.
    { x0: VOLLEY.x - 0.08, x1: VOLLEY.x + 0.08, z0: VOLLEY.z - 4.8, z1: VOLLEY.z + 4.8 },
    square(STATUE.x, STATUE.z, 2),
    { x0: PARK.x0, x1: PARK.x1, z0: PARK.z0, z1: FIELD.z - FIELD.d / 2 - 1 }, { x0: PARK.x0, x1: FIELD.x - FIELD.w / 2 - 1, z0: PARK.z0, z1: FIELD.z + FIELD.d / 2 + 1 },
    { x0: FIELD.x - FIELD.w / 2 - 1, x1: FIELD.x - 2, z0: FIELD.z + FIELD.d / 2 + 0.7, z1: FIELD.z + FIELD.d / 2 + 1.3 },
    { x0: FIELD.x + 2, x1: FIELD.x + FIELD.w / 2 + 1.3, z0: FIELD.z + FIELD.d / 2 + 0.7, z1: FIELD.z + FIELD.d / 2 + 1.3 },
    { x0: FIELD.x + FIELD.w / 2 + 0.7, x1: FIELD.x + FIELD.w / 2 + 1.3, z0: PARK.z0, z1: FIELD.z + FIELD.d / 2 + 1.3 },
    ...HOUSES, ...QUARTER_CLUTTER.map(({ x, z, s }) => square(x, z, s)), square(MYSTERY.x, MYSTERY.z, 0.8),
    ...[...BENCHES, ...FAR_BENCHES].map(({ x, z }) => ({ x0: x - 1, x1: x + 1, z0: z - 0.3, z1: z + 0.3 })), ...KIOSKS.map(({ x, z }) => square(x, z, 1.5)), square(38, 7, 2),
    ...PIER_CARGO.map(({ x, z, s }) => square(x, z, s)),
  ],
};

/** Ships that might have brought you here. Each fills a different part of the pad. */
export const ARRIVALS = ["falcon", "marigold", "kestrel", "lantern"] as const;
export type ShipId = (typeof ARRIVALS)[number];
const hull = (x0: number, x1: number, z0: number, z1: number): Rect => ({ x0: SHIP.x + x0, x1: SHIP.x + x1, z0: SHIP.z + z0, z1: SHIP.z + z1 });
export const SHIP_OBSTACLES: Record<ShipId, Obstacles> = {
  falcon: { circles: [{ x: SHIP.x, z: SHIP.z, r: SHIP.r }], boxes: [hull(-2.2, 2.2, -7, 0), hull(2.6, 4.7, -5.6, -1), hull(3.5, 6.3, 0.3, 1.9)] },
  marigold: { circles: [], boxes: [hull(-3.4, 3.4, -5.6, 4.3), hull(3, 5.7, 0.3, 1.9)] },
  kestrel: { circles: [], boxes: [hull(-1.5, 1.5, -7, 4.2), hull(-4.9, 4.9, -0.9, 3), hull(1.2, 4.4, -2.9, -1.4)] },
  lantern: { circles: [{ x: SHIP.x, z: SHIP.z, r: 4.3 }], boxes: [hull(3.4, 6, 0.3, 1.9)] },
};
