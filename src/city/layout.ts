import type { Obstacles, Rect, Vec, Walkable } from "./movement";
import { STOPS, stepHeight } from "./rail";
import type { RideId } from "./rides";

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
/** The hermit under the glass, and the hut he sleeps in. */
export const HERMIT: Vec = { x: DOME.x - 3.6, z: DOME.z - 0.2 };
export const HUT = { x: DOME.x - 4.2, z: DOME.z - 3, r: 1.35 };
export const TORCH_HALL = { x: 73.5, z: -46, w: 8, d: 7, h: 7.4 };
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
  { x0: -12.6, x1: -11.4, z0: 38, z1: 47, h: 5.6, c: 0x72605c }, { x0: 7.4, x1: 14.4, z0: 25.4, z1: 30, h: 3.4, c: 0x80604f },
];
export const MYSTERY: Vec = { x: 10.2, z: 47.2 };
/** The freight lift down to level 718, in the darkest corner. Its doors face +x. */
export const LIFT = { x: -10.9, z: 48.3 };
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
  { x: 12.6, z: 36.4, s: 2.6 }, { x: 12.6, z: 41.4, s: 2.6 }, { x: 13.4, z: 45.6, s: 1.2 }, { x: -3, z: 33, s: 1 }, { x: -3.4, z: 36.6, s: 0.9 }, { x: -5.2, z: 48.8, s: 1.2 }, { x: 3, z: 48.4, s: 1.3 }, { x: 6.6, z: 33.4, s: 1 },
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
/** The column in the park: its middle, the terrace it stands on, and the steps up, which come down towards +z. */
export const MONUMENT = { x: 117, z: -57.4, w: 13, z0: -63, z1: -51, h: 1.6, stair: 9, foot: -46.4, guns: [{ x: 112.4, z: -56.2 }, { x: 121.6, z: -56.2 }] };
/** On the open grass, clear of anything that would throw a shadow of its own across it. */
export const SUNDIAL = { x: 128.4, z: -22.6, r: 3 };
export const STREET: Rect = { x0: 28, x1: 116, z0: 19.2, z1: 70 };
export const ROAD = { z0: 41.5, z1: 49 };
/** City blocks along Jay Street: three tall ones by the lane, two low ones behind. */
export const BLOCKS: Rect[] = [{ x0: 32, x1: 44.8, z0: 22, z1: 35 }, { x0: 52, x1: 72, z0: 22, z1: 35 }, { x0: 78.6, x1: 105.2, z0: 22, z1: 35 }, { x0: 52, x1: 72, z0: 53, z1: 60.6 }, { x0: 78.6, x1: 97.6, z0: 53, z1: 60.6 }];
/** The middle of the board over the cinema doors. */
export const CINEMA = { x: 83.1, y: 5.72, z: 35.5 };
export const BAR = { x: 39.4, z: 57.4, r: 4.6 };
export const DINER = { x: 106.4, z: 58.6 };
export const CART = { x: 47.4, z: 65.6, r: 1.7 };
export const TABLES: Vec[] = [{ x: 60, z: 66.4 }, { x: 67.6, z: 66.4 }, { x: 87, z: 66.4 }];
/** People with something on their minds. Each is met from just in front of them, on the +z side. */
export const TICKET: Vec = { x: 94.4, z: 37.4 };
export const LITTER_BIN: Vec = { x: 96.3, z: 36.3 };
/** Two benches with their backs to the pond, and somebody beside them who is looking at it. */
export const PHONE_BENCHES: Vec[] = [{ x: 136, z: -36.6 }, { x: 138.1, z: -36.6 }];
export const LOOKER: Vec = { x: 140.2, z: -36.4 };
export const TRAVELLER: Vec = { x: 4, z: -99 };
export const BELIEVER: Vec = { x: 10.8, z: -36.6 };
export const SLEEPER: Vec = { x: 41.4, z: -2.2 };
export const GARDENER: Vec = { x: 79, z: -30.3 };
const says = (id: string, name: string, { x, z }: Vec, r = 1.4): Place => ({ id, kind: "talk", name, spot: { x, z: z + 1.3 }, r, icon: { x, y: 2.9, z }, shy: true });

export const HARBOUR: Rect = { x0: -108, x1: -24, z0: -2, z1: 72 };
/** The decks here: the rooftop beach, the skiff dock, the fairground, the short walkway beyond it, and the pier's far end. All but the first hang out over the city. */
export const QUAYS: Rect[] = [{ x0: -46, x1: -24, z0: -2, z1: 72 }, { x0: -66, x1: -46, z0: -2, z1: 6 }, { x0: -80, x1: -46, z0: 11, z1: 37 }, { x0: -86, x1: -80, z0: 28, z1: 37 }, { x0: -104, x1: -86, z0: 16, z1: 43 }];
/** The wide way from the gate to the restaurant. Nothing stands on it, and every ride is on its north side. */
export const BOULEVARD: Rect = { x0: -87, x1: -46, z0: 28, z1: 35.4 };
/** Where the sand starts and ends along the beach. */
export const SAND = { z0: 6.6, z1: 72 };
/** The pool hanging off the edge of the beach. The sand slopes down into it and you can wade across. */
export const LIDO = { x0: -54, x1: -46, z0: 39.4, z1: 70, slope: 0.2, depth: 0.72 };
export const WHEEL = { x: -71.6, z: 20.6, r: 9 };
/** The neon entrance: where it stands and how far each surfboard is from the middle. */
export const GATE = { x: -45.2, z: 32.4, half: 5.7 };
/** The striped canopy you can walk under. */
export const BIG_TOP = { x: -53.4, z: 22, r: 3.8, posts: 8 };
export const PIER_SHOPS = [{ x0: -60.2, x1: -54.2, z0: 11.4, z1: 14.8, name: "LAGOONS" }, { x0: -53.9, x1: -46.5, z0: 11.4, z1: 14.8, name: "BEAN MACHINE" }] as const;
export const DROP_TOWER = { x: -62, z: 19, s: 3.6, h: 13 };
/** Where you board the coaster, which runs out over the water. */
export const BOARDING: Rect = { x0: -79, x1: -71, z0: 11.3, z1: 13 };
export const RESTAURANT: Rect = { x0: -101, x1: -90, z0: 17.5, z1: 24.5 };
export const PIER_TABLES: Vec[] = [{ x: -101.6, z: 29 }, { x: -97.6, z: 29 }, { x: -93.6, z: 29 }];
export const TELESCOPES: Vec[] = [{ x: -103, z: 34 }, { x: -103, z: 39 }];
export const bigTopPosts: Vec[] = Array.from({ length: BIG_TOP.posts }, (_, i) => (i / BIG_TOP.posts + 1 / 16) * Math.PI * 2).map((a) => ({ x: BIG_TOP.x + Math.cos(a) * BIG_TOP.r, z: BIG_TOP.z + Math.sin(a) * BIG_TOP.r }));
export const LIFEGUARDS: Vec[] = [{ x: -43.4, z: 42 }, { x: -43.4, z: 64 }];
export const BEACH_NET = { x: -40, z0: 49, z1: 54 };
export const FAR_LAMPS: Vec[] = [
  { x: 47.6, z: -73 }, { x: 68.4, z: -78 }, { x: 82.4, z: -64 }, { x: 58, z: -63.6 }, { x: 82.4, z: -86 },
  { x: 33, z: -97.4 }, { x: 13.6, z: -107 }, { x: 35, z: -107 }, { x: 57.6, z: -104 }, { x: -8.4, z: -104 }, { x: 13.6, z: -129 }, { x: 35, z: -129 },
  { x: 106.6, z: -33.6 }, { x: 116, z: -24 }, { x: 125.4, z: -32.8 }, { x: 128, z: -56 }, { x: 110, z: -46.6 }, { x: 146, z: -36 },
  ...[31, 44, 52.4, 66, 85, 99, 108].map((x) => ({ x, z: 40.4 })), ...[44, 60, 86, 102].map((x) => ({ x, z: 50.2 })), ...[54, 74.8, 100].map((x) => ({ x, z: 67.4 })),
  ...[14, 32, 48, 64].map((z) => ({ x: -26, z })), ...[9.4, 23, 46, 61].map((z) => ({ x: -34.2, z })), { x: -62, z: 4.6 },
  ...[-52, -64, -76, -85.4].map((x) => ({ x, z: 36.3 })), { x: -87, z: 42.2 }, { x: -103.2, z: 42.2 },
];
export const FAR_PLANTERS = [
  { x: 70.8, z: -66, s: 2.4 }, { x: 76.6, z: -66, s: 2.4 }, { x: 70.8, z: -74, s: 2.4 }, { x: 76.6, z: -74, s: 2.4 }, { x: 53, z: -65, s: 2 },
  { x: 56, z: -98.4, s: 2 }, { x: -6, z: -98.4, s: 2.2 }, { x: 48.6, z: 23, s: 1.8 }, { x: 62, z: 38, s: 1.7 }, { x: 92, z: 38, s: 1.7 },
  { x: 33, z: 66, s: 1.8 }, { x: 80, z: 66.4, s: 1.8 }, { x: 108, z: 66, s: 1.8 },
  { x: -28, z: 23, s: 2 }, { x: -28, z: 40, s: 2 },
];
export const TREES = [
  { x: 107, z: -62.6, s: 4.4 }, { x: 131.6, z: -60.4, s: 4.2 }, { x: 125.7, z: -54, s: 3.8 }, { x: 127.4, z: -63, s: 5 }, { x: 136, z: -62.4, s: 4.6 }, { x: 144, z: -63, s: 5 }, { x: 151, z: -61, s: 4.8 },
  { x: 150, z: -26.4, s: 3.6 }, { x: 152, z: -52, s: 4.6 }, { x: 149, z: -43, s: 4 }, { x: 108.6, z: -40, s: 3.8 }, { x: 153, z: -31, s: 3.8 }, { x: 126, z: -42, s: 3.6 }, { x: 106.4, z: -22, s: 3.4 }, { x: 122, z: -20, s: 3 }, { x: 137, z: -19.6, s: 3 }, { x: 150, z: -20, s: 3 },
];
/** `tall` ones are the skinny kind that line a beach road. */
export const FAR_PALMS: (Vec & { tall?: number })[] = [...[4.6, 13.6, 18.2, 25.4, 39.8, 50.4, 56, 66].map((z, i) => ({ x: -34.2, z, tall: 7.2 + (i % 3) * 0.9 })), { x: -50, z: 0.4 }, { x: -60, z: 0.4 }];
export const FAR_BENCHES: Vec[] = [
  { x: 61, z: -69 }, { x: 66, z: -69 }, { x: 53, z: -71 }, { x: 8, z: -103.6 }, { x: 24, z: -103.6 }, { x: 44, z: -103.6 }, { x: 116, z: -39.6 }, { x: 127, z: -37 }, { x: 131, z: -36.4 }, { x: 143, z: -57 }, { x: 42, z: 66.4 }, { x: 58.6, z: 38 }, { x: 65.4, z: 38 }, { x: 88.6, z: 38 },
  { x: -34, z: 1 }, { x: -29.6, z: 52 }, { x: -52, z: 5 }, { x: -58, z: 36.1 }, { x: -70, z: 36.1 }, { x: -95, z: 42.2 },
];
export const PARASOLS: Vec[] = [{ x: -38.4, z: 10.6 }, { x: -40, z: 15 }, { x: -38, z: 20.4 }, { x: -41.8, z: 22.6 }, { x: -38.6, z: 44 }, { x: -42.6, z: 47 }, { x: -37.6, z: 57 }, { x: -41.6, z: 59 }];
export const HUTS = [{ x: -30, z: 14, s: 2.6, c: 0x3f8f8d }, { x: -30, z: 45, s: 2.6, c: 0xe0703c }];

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
  { id: "market", name: "Market", about: "Stalls, and a fountain that counts visitors", spot: { x: 38, z: -32.6 } },
  { id: "hall", name: "Borough Hall", about: "Experience", spot: { x: 2, z: -36 } },
  { id: "garden", name: "Glass garden", about: "About me and education", spot: { x: 78, z: -31.6 } },
  { id: "signal", name: "Signal tower", about: "Contact", spot: { x: 36, z: -64.4 } },
  { id: "park", name: "Sports park", about: "A game on in the stadium", spot: { x: -44, z: -47.4 } },
  { id: "station", name: "Grand Central Station", about: "Ride the loop", spot: { x: 38, z: 3 } },
  { id: "street", name: "Jay Street", about: "Shops, a pub and speeders", spot: { x: 76, z: 39 } },
  { id: "harbour", name: "Del Perro Pier", about: "Rides, a rooftop beach and a pool", spot: { x: -37, z: 32 } },
  { id: "meadow", name: "Fort Greene Park", about: "A monument, a pond and live music", spot: { x: 121, z: -29.6 } },
  { id: "skyport", name: "Skyport", about: "Ships coming and going", spot: { x: 24, z: -106 } },
  { id: "dock", name: "Sky dock", about: "A yacht that sails on air", spot: { x: 64, z: -4.4 } },
  { id: "quarter", name: "Old quarter", about: "Neon signs and a wall to paint", spot: { x: 2, z: 34 } },
];

/** The rides you can go on. `steps` lead from the spot to where you climb in, and `zoom` is how much the camera takes in on the way round. */
const s2 = Math.SQRT1_2, byWheel = (d: number, y: number): Vec & { y: number } => ({ x: WHEEL.x + d * s2, y, z: WHEEL.z + d * s2 });
export const RIDES: Record<RideId, { name: string; news: string; spot: Vec; icon: number; steps: (Vec & { y: number })[]; zoom: number }> = {
  wheel: { name: "Ride the big wheel", news: "Here comes your cabin", spot: { x: WHEEL.x + 5.2 * s2, z: WHEEL.z + 5.2 * s2 }, icon: 3.4, steps: [byWheel(4.4, 0), byWheel(4.2, 0.36), byWheel(1.9, 0.36)], zoom: 7.5 },
  coaster: { name: "Ride the Leviathan", news: "The train is on its way round", spot: { x: -78, z: 14.2 }, icon: 3, steps: [[0, 13.05], [0.4, 12.95], [0.4, 12.65], [0.8, 12.55], [0.8, 11.75]].map(([y, z]) => ({ x: -78, y, z })), zoom: 7 },
  tower: { name: "Ride the drop tower", news: "The seats are coming down", spot: { x: DROP_TOWER.x, z: DROP_TOWER.z + 3.3 }, icon: 3.4, steps: [{ x: DROP_TOWER.x, y: 0, z: DROP_TOWER.z + 2.5 }], zoom: 7.5 },
};

/** Spots where you can stop and open something. */
export type Place = { id: string; kind: "board" | "experience" | "about" | "education" | "contact" | "visitors" | "wall" | "cinema" | "belen" | "box" | "egg" | "train" | "ride" | "lift" | "arcade" | "sundial" | "monument" | "talk" | "menu" | "bounty" | "pit"; name?: string; spot: Vec; r: number; icon: Vec & { y: number };
  /** Hidden things worth finding. Their icon only shows up once you're close. */
  egg?: true;
  /** Not an easter egg, but its icon keeps out of sight in the same way. */
  shy?: true;
  /** Where the speeder sets you down, when it can't fly to the spot itself. */
  drop?: Vec;
  /** How far the overhead camera lifts here, and how far back it pulls (21 if not given), to fit something tall into view. */
  rise?: number; wide?: number;
  /** What the camera glides over to when the sign opens, and how many metres across it is. */
  shot?: Vec & { y: number; w: number; /** The part of a tall screen left clear above the sign. */ above?: number; /** How far the camera may pull back to fit it in. */ far?: number } };
export const PLACES: Place[] = [
  { id: "board", kind: "board", name: "Projects", spot: { x: 57.5, z: -76 }, r: 3.4, icon: { x: 57.5, y: 12.4, z: -78.4 }, rise: 4.6 },
  { id: "experience", kind: "experience", spot: { x: 0, z: -38.4 }, r: 2.6, icon: { x: 0, y: 3.6, z: -41.4 } },
  { id: "about", kind: "about", name: "About me", spot: { x: DOME.x, z: DOME.z + 2.6 }, r: 1.8, icon: { x: DOME.x, y: 4.4, z: DOME.z + 0.4 }, drop: { x: DOME.x, z: DOME.z + 9.4 } },
  { id: "education", kind: "education", name: "Education", spot: { x: TORCH_HALL.x, z: TORCH_HALL.z + 4.9 }, r: 1.7, icon: { x: TORCH_HALL.x, y: 5, z: TORCH_HALL.z + 4.4 }, rise: 4.6 },
  { id: "contact", kind: "contact", name: "Contact", spot: { x: 34, z: -66.2 }, r: 1.8, icon: { x: 34, y: 2.9, z: -67.8 } },
  { id: "visitors", kind: "visitors", name: "Visitors", spot: { x: FOUNTAIN.x, z: FOUNTAIN.z + 4.4 }, r: 1.9, icon: { x: FOUNTAIN.x, y: 1.9, z: FOUNTAIN.z + 3.4 }, rise: 2.6, wide: 16, shot: { x: FOUNTAIN.x, y: 3.2, z: FOUNTAIN.z, w: 11 } },
  { id: "wall", kind: "wall", name: "The painted wall", spot: { x: -9.5, z: 39.7 }, r: 1.6, icon: { x: -10.9, y: 6.4, z: 39.7 }, shot: { x: -11.4, y: 2.5, z: 42.5, w: 10, above: 0.33 } },
  { id: "belen", kind: "belen", name: "Belen volleyball court", spot: { x: STATUE.x - 0.2, z: STATUE.z - 2 }, r: 1.5, icon: { x: STATUE.x, y: 4, z: STATUE.z }, egg: true, shot: { x: -34.5, y: 0.8, z: -27.6, w: 17 } },
  { id: "box", kind: "box", name: "A cardboard box", spot: { x: MYSTERY.x + 1.5, z: MYSTERY.z + 0.4 }, r: 1.5, icon: { x: MYSTERY.x, y: 2, z: MYSTERY.z }, egg: true, shot: { x: MYSTERY.x + 0.3, y: 1, z: MYSTERY.z, w: 5 } },
  { id: "yoda", kind: "egg", name: "Someone small and green", spot: { x: DOME.x - 3.3, z: DOME.z + 1.5 }, r: 1.6, icon: { x: HERMIT.x, y: 2.3, z: HERMIT.z }, egg: true, shot: { x: HERMIT.x + 0.2, y: 0.9, z: HERMIT.z, w: 5.2 } },
  { id: "packers", kind: "egg", name: "A very cold stadium", spot: { x: FIELD.x, z: FIELD.z + 8.6 }, r: 2, icon: { x: FIELD.x, y: 3.4, z: FIELD.z + 8 }, egg: true, shot: { x: FIELD.x, y: 0.8, z: FIELD.z + 1.5, w: 19 } },
  { id: "heat", kind: "egg", name: "A hoop on fire", spot: { x: HOOPS.x, z: HOOPS.z - 3.2 }, r: 2, icon: { x: HOOPS.x, y: 5.4, z: HOOPS.z - 6 }, egg: true, shot: { x: HOOPS.x, y: 1.6, z: HOOPS.z - 2.4, w: 13 } },
  { id: "merry", kind: "egg", name: "A yacht with a pirate flag", spot: { x: GALLEON.x + 1, z: -3.9 }, r: 2, icon: { x: GALLEON.x + 1, y: 3.3, z: -3.9 }, egg: true, shot: { x: GALLEON.x, y: 2, z: GALLEON.z - 1.4, w: 13 } },
  { id: "dragon", kind: "egg", name: "Look up at the tower", spot: { x: 27.4, z: -6.6 }, r: 2, icon: { x: 27.8, y: 3.6, z: -6.2 }, egg: true, rise: 8, wide: 27, shot: { x: SPIRE.x, y: 4.6, z: SPIRE.z, w: 18 } },
  { id: "cinema", kind: "cinema", name: "What's on tonight?", spot: { x: 82.2, z: 37.4 }, r: 1.8, icon: { x: 85, y: 3.1, z: 36.4 }, egg: true, shot: { x: CINEMA.x, y: 3.9, z: 35.4, w: 9 } },
  { id: "lift", kind: "lift", name: "Freight lift, level 718", spot: { x: LIFT.x + 2.7, z: LIFT.z }, r: 1.7, icon: { x: LIFT.x + 1.5, y: 6, z: LIFT.z }, shy: true },
  { id: "monument", kind: "monument", name: "The monument", spot: { x: MONUMENT.x, z: MONUMENT.z + 3.4 }, r: 2.4, icon: { x: MONUMENT.x, y: 5.4, z: MONUMENT.z + 2.4 }, rise: 7, wide: 27, shot: { x: MONUMENT.x, y: 9.3, z: MONUMENT.z, w: 21, above: 0.38, far: 54 } },
  { id: "sundial", kind: "sundial", name: "The sundial", spot: { x: SUNDIAL.x + 0.9, z: SUNDIAL.z + 0.9 }, r: 1.9, icon: { x: SUNDIAL.x, y: 4.1, z: SUNDIAL.z }, shot: { x: SUNDIAL.x, y: 0.7, z: SUNDIAL.z, w: 9, above: 0.3 } },
  says("ticket", "An officer writing a ticket", TICKET), says("looker", "Someone watching the pond", LOOKER), says("traveller", "Someone with one small bag", TRAVELLER),
  says("believer", "Someone in an old robe", BELIEVER), says("sleeper", "Someone having second thoughts", SLEEPER), says("gardener", "Someone planting a tree", GARDENER),
  ...STOPS.map((s): Place => ({ id: s.id, kind: "train", name: `Train: ${s.name}`, spot: s.spot, r: 4.4, icon: { ...s.spot, y: 7.4 } })),
  ...Object.entries(RIDES).map(([id, { name, spot, icon }]): Place => ({ id, kind: "ride", name, spot, r: 1.7, icon: { ...spot, y: icon } })),
];
export const EGGS = PLACES.filter((p) => p.egg);
/** How much further than its own size a place can be used from. The train stops are already generous. */
const reachOf = (place: Place) => place.r + (place.kind === "train" ? 0 : 1.3);
/** How far away a place is, counting everywhere from where you'd stand to the thing itself, so being beside or behind it is as good as being in front. */
function away(p: Vec, { spot, icon }: Place) {
  const x = icon.x - spot.x, z = icon.z - spot.z, f = Math.min(1, Math.max(0, ((p.x - spot.x) * x + (p.z - spot.z) * z) / (x * x + z * z || 1)));
  return Math.hypot(spot.x + x * f - p.x, spot.z + z * f - p.z);
}
/** The closest place within reach, if any. */
export function placeNear(p: Vec, places = PLACES): Place | null {
  let best: Place | null = null, bestD = Infinity;
  for (const place of places) {
    const d = away(p, place);
    if (d < reachOf(place) && d < bestD) { best = place; bestD = d; }
  }
  return best;
}

/** Height of the monument's terrace and its steps, or 0 on the grass. */
export function onTerrace({ x, z }: Vec) {
  const m = MONUMENT, off = Math.abs(x - m.x);
  if (off <= m.w / 2 && z >= m.z0 && z <= m.z1) return m.h;
  return off <= m.stair / 2 && z > m.z1 && z < m.foot ? (m.h * (m.foot - z)) / (m.foot - m.z1) : 0;
}
/** Height of anything with steps up to it: the train platforms and the monument. */
export const upSteps = (p: Vec) => stepHeight(p) || onTerrace(p);
/** Height of the ground, which is flat apart from the footbridge, the pool and whatever has steps up to it. */
export function heightAt({ x, z }: Vec) {
  if (x < LIDO.x1 && x > LIDO.x0 && z > LIDO.z0 && z < LIDO.z1) return -Math.min(LIDO.depth, (LIDO.x1 - x) * LIDO.slope);
  const d = x - POOL.x;
  return Math.abs(z - POOL.z) < ARCH.half && Math.abs(d) < ARCH.len ? ARCH.rise * (1 - (d / ARCH.len) ** 2) : upSteps({ x, z });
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
    ...QUAYS.map((r, i) => (i === 3 ? { ...inset(r), x0: r.x0 - 1, x1: r.x1 + 1 } : i === 1 || i === 2 ? { ...inset(r), x1: r.x1 + 1 } : inset(r))), { ...inset(HALT, 0.1), z1: 7 }, { x0: LIDO.x0 + 0.7, x1: LIDO.x1 + 2, z0: LIDO.z0 + 0.7, z1: LIDO.z1 - 0.7 },
    // Platforms and stairs, overlapping the ground at the foot.
    ...STOPS.map(({ alongX, platform: p, foot, down }): Rect => {
      const lo = Math.min(alongX ? p.x0 : p.z0, foot + down * 1.2), hi = Math.max(alongX ? p.x1 : p.z1, foot + down * 1.2);
      return alongX ? { ...p, x0: lo, x1: hi } : { ...p, z0: lo, z1: hi };
    }), { ...inset(PIER), x0: PIER.x0 - 1.6 },
  ],
};
/** The walls round the monument's terrace and down the sides of its steps, and what stands on it. */
const monumentWalls = (({ x, z, w, z0, z1, stair, foot }): Rect[] => [
  { x0: x - w / 2 - 0.2, x1: x - w / 2 + 0.45, z0: z0 - 0.2, z1: z1 + 0.2 }, { x0: x + w / 2 - 0.45, x1: x + w / 2 + 0.2, z0: z0 - 0.2, z1: z1 + 0.2 }, { x0: x - w / 2, x1: x + w / 2, z0: z0 - 0.2, z1: z0 + 0.45 },
  { x0: x - w / 2, x1: x - stair / 2, z0: z1 - 0.45, z1: z1 + 0.2 }, { x0: x + stair / 2, x1: x + w / 2, z0: z1 - 0.45, z1: z1 + 0.2 },
  { x0: x - stair / 2 - 0.65, x1: x - stair / 2, z0: z1, z1: foot + 0.5 }, { x0: x + stair / 2, x1: x + stair / 2 + 0.65, z0: z1, z1: foot + 0.5 }, square(x, z, 3.5),
])(MONUMENT);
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
    ...BERTHS.map(({ x, z, r }) => ({ x, z, r: r + 0.3 })), { ...CONTROL, r: CONTROL.r + 0.4 }, { ...POND, r: POND.r + 0.5 }, { ...BANDSTAND, r: BANDSTAND.r + 0.3 }, { ...SUNDIAL, r: 0.5 }, ...MONUMENT.guns.map((g) => ({ ...g, r: 0.75 })), BAR, CART,
    // The dome's glass wall, open at the gate facing the camera, and the pond inside.
    ...Array.from({ length: 96 }, (_, i) => (i / 96) * Math.PI * 2).filter((a) => !(Math.sin(a) > 0 && Math.abs(Math.cos(a) * DOME.r) < DOME.gate + 0.35))
      .map((a) => ({ x: DOME.x + Math.cos(a) * DOME.r, z: DOME.z + Math.sin(a) * DOME.r, r: 0.4 })),
    { x: DOME.x, z: DOME.z - 1.4, r: 2.7 }, { ...HERMIT, r: 0.3 }, { ...LITTER_BIN, r: 0.35 }, { x: GARDENER.x + 0.75, z: GARDENER.z + 0.1, r: 0.4 }, HUT, { x: WHEEL.x, z: WHEEL.z, r: 4.3 },
    ...[-1, 1].map((s) => ({ x: GATE.x, z: GATE.z + s * GATE.half, r: 0.7 })), ...bigTopPosts.map((p) => ({ ...p, r: 0.3 })), ...PIER_TABLES.map((p) => ({ ...p, r: 0.9 })), ...TELESCOPES.map((p) => ({ ...p, r: 0.35 })),
    { ...MAST, r: 2.5 }, { x: 34, z: -67.9, r: 0.8 },
    { x: HOOPS.x, z: HOOPS.z - HOOPS.d / 2 - 0.2, r: 0.5 },
    ...[-1, 1].map((s) => ({ x: FIELD.x + s * (FIELD.w / 2 - 0.4), z: FIELD.z, r: 0.25 })),
  ],
  boxes: [
    ...[-1, 1].map((s) => ({ x0: POOL.x - 4.6, x1: POOL.x + 4.6, z0: POOL.z + s * (ARCH.half + 0.06) - 0.1, z1: POOL.z + s * (ARCH.half + 0.06) + 0.1 })),
    ...STALLS.map(({ x, z, side }) => side === "x" ? { x0: x - 1.25, x1: x + 1.25, z0: z - 1.9, z1: z + 1.9 } : { x0: x - 1.9, x1: x + 1.9, z0: z - 1.25, z1: z + 1.25 }),
    ...CARTS.map(([x, z]) => ({ x0: x - 0.9, x1: x + 0.9, z0: z - 0.5, z1: z + 0.5 })), ...PLINTHS.map(({ x, z }) => square(x, z, 1.4)),
    ...monumentWalls, ...STOPS.flatMap((s) => s.rails), EXPO, TERMINAL, ...BLOCKS.map((b) => ({ ...b, z1: b.z1 + 0.4 })), { x0: DINER.x - 5.2, x1: DINER.x + 5.2, z0: DINER.z - 2.5, z1: DINER.z + 2.5 },
    ...FAR_PLANTERS.map(({ x, z, s }) => square(x, z, s)), ...HUTS.map(({ x, z, s }) => square(x, z, s)), ...PIER_SHOPS, square(DROP_TOWER.x, DROP_TOWER.z, DROP_TOWER.s), BOARDING, { ...RESTAURANT, z0: QUAYS[4].z0 }, ...LIFEGUARDS.map(({ x, z }) => square(x, z, 2.5)), { x0: BEACH_NET.x - 0.08, x1: BEACH_NET.x + 0.08, z0: BEACH_NET.z0, z1: BEACH_NET.z1 },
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
    ...HOUSES, ...QUARTER_CLUTTER.map(({ x, z, s }) => square(x, z, s)), square(MYSTERY.x, MYSTERY.z, 0.8), { x0: LIFT.x - 1.5, x1: LIFT.x + 1.4, z0: LIFT.z - 1.3, z1: LIFT.z + 1.3 },
    ...[...BENCHES, ...FAR_BENCHES, ...PHONE_BENCHES].map(({ x, z }) => ({ x0: x - 1, x1: x + 1, z0: z - 0.3, z1: z + 0.3 })), ...KIOSKS.map(({ x, z }) => square(x, z, 1.5)), square(38, 7, 2),
    ...PIER_CARGO.map(({ x, z, s }) => square(x, z, s)),
  ],
};

/** Ships that might have brought you here. Each fills a different part of the pad. */
export const ARRIVALS = ["falcon", "marigold", "kestrel", "lantern"] as const;
export type ShipId = (typeof ARRIVALS)[number];
const hull = (x0: number, x1: number, z0: number, z1: number): Rect => ({ x0: SHIP.x + x0, x1: SHIP.x + x1, z0: SHIP.z + z0, z1: SHIP.z + z1 });
/** Each ship's doorway, measured from the middle of the ship, and how steeply its ramp comes down. */
export const DOORS: Record<ShipId, { x: number; z: number; floor: number }> = {
  falcon: { x: 4.72, z: 1.5, floor: 0.76 }, marigold: { x: 2.75, z: -1.25, floor: 1.05 }, kestrel: { x: 1.5, z: -2.2, floor: 1.1 }, lantern: { x: 4.4, z: 1.1, floor: 0.9 },
};
export const RAMP_SLOPE = 0.44;
/** Where a ramp meets the ground. */
export const rampFoot = (ship: ShipId): Vec => { const d = DOORS[ship]; return { x: SHIP.x + d.x + d.floor / Math.tan(RAMP_SLOPE), z: SHIP.z + d.z }; };
const gangway = (ship: ShipId): Rect => { const d = DOORS[ship]; return { x0: SHIP.x + d.x - 0.9, x1: rampFoot(ship).x + 0.05, z0: SHIP.z + d.z - 0.78, z1: SHIP.z + d.z + 0.78 }; };
export const SHIP_OBSTACLES: Record<ShipId, Obstacles> = {
  falcon: { circles: [{ x: SHIP.x, z: SHIP.z, r: SHIP.r }], boxes: [hull(-2.2, 2.2, -7, 0), hull(2.6, 4.7, -5.6, -1), gangway("falcon")] },
  marigold: { circles: [], boxes: [hull(-3.4, 3.4, -5.6, 4.3), gangway("marigold")] },
  kestrel: { circles: [], boxes: [hull(-1.5, 1.5, -7, 4.2), hull(-4.9, 4.9, -0.9, 3), gangway("kestrel")] },
  lantern: { circles: [{ x: SHIP.x, z: SHIP.z, r: 4.3 }], boxes: [gangway("lantern")] },
};
