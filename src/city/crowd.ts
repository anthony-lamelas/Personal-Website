import type { Outfit } from "./character";
import { MARKET, SHOPPERS, STALLS } from "./layout";
import type { Vec } from "./movement";

// Who lives here and where they walk. Kept free of rendering so the routes can be tested.
const coat = (top: number, hair: number, skin: number, more: Partial<Outfit> = {}): Outfit =>
  ({ top, legs: 0x37333f, shoes: 0x2a2429, hair, skin, coat: true, ...more });
const inMarket = (...pts: [number, number][]): Vec[] => pts.map(([x, z]) => ({ x: MARKET.x + x, z: MARKET.z + z }));
export const WALKERS: { outfit: Outfit; route: Vec[]; pace: number; height: number }[] = [
  { outfit: coat(0xb98246, 0x2a1d1a, 0xb97a52, { scarf: 0x8f3f35 }), route: [{ x: 1.7, z: -28 }, { x: 1.7, z: -9 }, { x: 6.6, z: -3 }, { x: 1.7, z: -9 }], pace: 1.5, height: 1.02 },
  { outfit: coat(0x35757a, 0x6b3b22, 0xe0ab80, { pack: 0x3a3340 }), route: [{ x: -1.6, z: -10 }, { x: -1.6, z: -36 }], pace: 1.3, height: 0.98 },
  { outfit: coat(0xc24d33, 0x17120f, 0x8a5637, { bun: true }), route: [{ x: 9, z: 5.6 }, { x: 9.3, z: 0.6 }, { x: 5.4, z: 3 }], pace: 1.4, height: 1 },
  { outfit: coat(0xd9cdb8, 0x1d1716, 0xd99a6c, { bun: true, scarf: 0xb8472f }), route: [{ x: 6, z: -36.4 }, { x: 0.6, z: -38.4 }, { x: 8.6, z: -37.6 }], pace: 1.2, height: 0.96 },
  { outfit: coat(0x4f6b4a, 0x241a18, 0xc98d63, { hat: 0x7a4a34 }), route: [{ x: -2, z: -38.5 }, { x: 5.4, z: -32.6 }], pace: 1.25, height: 1.04 },
  { outfit: { top: 0xd98a3a, legs: 0x4b4450, shoes: 0x2a2429, hair: 0x2a1d1a, skin: 0x7a4a30, hat: 0xe8dcc8 }, route: [{ x: 1.2, z: 6.8 }, { x: 2.4, z: 4.6 }], pace: 0.8, height: 1 },
  { outfit: coat(0x2f6f86, 0x2a1d1a, 0xc98d63, { scarf: 0xc24d33 }), route: [{ x: 10, z: -38.8 }, { x: 31, z: -38.8 }], pace: 1.4, height: 1.01 },
  { outfit: coat(0xc9693a, 0x17120f, 0x9a6240, { pack: 0x2f7f86, hat: 0x3a4a55 }), route: inMarket([6, -1.4], [1, 5.4], [-5.2, 1.6], [-1.6, -5.8]), pace: 1.2, height: 1 },
  { outfit: coat(0x5b5872, 0x3a2418, 0xe0ab80, { bun: true }), route: inMarket([-1.8, 6.2], [6, 3.4], [6.2, -2], [6, 3.4]), pace: 1.1, height: 0.96 },
  { outfit: coat(0xb8472f, 0x1d1716, 0xd99a6c), route: inMarket([9, 1.5], [7.8, 7.4], [6.8, 3.4]), pace: 1, height: 1.03 },
  // Garden, tower, station and pier.
  { outfit: coat(0xc24d33, 0x17120f, 0xd99a6c, { bun: true }), route: [{ x: 66, z: -38.6 }, { x: 77.8, z: -36.8 }, { x: 77.6, z: -30.6 }], pace: 1.2, height: 0.97 },
  { outfit: coat(0x35757a, 0x5b3522, 0xe0ab80, { pack: 0x5b3a30 }), route: [{ x: 68, z: -40 }, { x: 78.6, z: -40.6 }], pace: 1.1, height: 1.02 },
  { outfit: coat(0x4a4a5c, 0x241a18, 0xb97a52, { scarf: 0x3f9a8a }), route: [{ x: 34.6, z: -56 }, { x: 34.6, z: -63 }, { x: 36.6, z: -67 }, { x: 34.6, z: -63 }], pace: 1.2, height: 1 },
  { outfit: coat(0xb98246, 0x17120f, 0x8a5637, { pack: 0x2f7f86 }), route: [{ x: 28, z: 0.8 }, { x: 47, z: 0.8 }], pace: 1.3, height: 1.01 },
  { outfit: coat(0x6b4a34, 0x2a1d1a, 0xe0ab80, { hat: 0x3a4a55 }), route: [{ x: 39, z: -11 }, { x: 39, z: -2.4 }, { x: 34, z: -2.4 }], pace: 1.15, height: 0.98 },
  { outfit: { top: 0xd8d0c0, legs: 0x35506a, shoes: 0x2a2429, hair: 0x17120f, skin: 0x9a6240, scarf: 0xc24d33 }, route: [{ x: 57, z: -3.8 }, { x: 74, z: -3.8 }], pace: 1, height: 1.02 },
  // Sports park, dressed for whichever side of it they're on.
  { outfit: { top: 0xb8433f, legs: 0x2b2629, shoes: 0xf4efe6, hair: 0x17120f, skin: 0x7a4a30 }, route: [{ x: -57.6, z: -27 }, { x: -52.6, z: -26 }, { x: -54, z: -31.6 }], pace: 1.9, height: 1.06 },
  { outfit: { top: 0x223a70, legs: 0x1b2a4c, shoes: 0xf4efe6, hair: 0x2a1d1a, skin: 0xd99a6c }, route: [{ x: -41.5, z: -31.4 }, { x: -39, z: -27 }, { x: -43, z: -26.4 }], pace: 1.7, height: 1.02 },
  { outfit: coat(0x2f5a41, 0x5b3522, 0xe0ab80, { hat: 0xe8b93a, scarf: 0xe8b93a }), route: [{ x: -36, z: -48.6 }, { x: -52, z: -48.6 }], pace: 1.1, height: 1 },
  // Old quarter.
  { outfit: coat(0x3a4a55, 0x17120f, 0xc98d63, { hat: 0x2f3a44 }), route: [{ x: 1.2, z: 27 }, { x: 0.6, z: 44 }], pace: 1.1, height: 1 },
  { outfit: coat(0x7a4a34, 0x241a18, 0xd99a6c, { hat: 0xc98a3c }), route: [{ x: 9.4, z: 34.6 }, { x: 9.2, z: 44.6 }, { x: 5, z: 40 }], pace: 0.9, height: 0.97 },
  // Project hall, skyport and the bridges that join them.
  { outfit: coat(0xc9693a, 0x17120f, 0x9a6240, { pack: 0x2f7f86 }), route: [{ x: 48.4, z: -68.6 }, { x: 49.4, z: -72.8 }, { x: 58, z: -73.6 }, { x: 68, z: -74 }, { x: 58, z: -73 }, { x: 49.4, z: -72.8 }], pace: 1.2, height: 1.02 },
  { outfit: coat(0x35757a, 0x5b3522, 0xe0ab80, { bun: true }), route: [{ x: 80, z: -66 }, { x: 80, z: -88 }], pace: 1.3, height: 0.97 },
  { outfit: coat(0x5b5872, 0x2a1d1a, 0xc98d63, { hat: 0x3a4a55 }), route: [{ x: 46.2, z: -51.5 }, { x: 46.2, z: -62 }], pace: 1.25, height: 1 },
  { outfit: coat(0x8a5d74, 0x17120f, 0x7a4a30, { scarf: 0xe0ac38 }), route: [{ x: 37.6, z: -80 }, { x: 37.6, z: -101 }], pace: 1.4, height: 1 },
  { outfit: { top: 0xe0703c, legs: 0x3a4a55, shoes: 0x2a2429, hair: 0x17120f, skin: 0xb97a52, hat: 0xf2c230 }, route: [{ x: -4, z: -106 }, { x: 55, z: -106 }], pace: 1.5, height: 1.02 },
  { outfit: { top: 0xe0703c, legs: 0x3a4a55, shoes: 0x2a2429, hair: 0x2a1d1a, skin: 0xe0ab80, hat: 0xf2c230 }, route: [{ x: 33.4, z: -109 }, { x: 33.4, z: -128 }], pace: 1.4, height: 1 },
  { outfit: coat(0x2f6f86, 0x6b3b22, 0xd99a6c, { pack: 0xb8433f }), route: [{ x: 0, z: -131 }, { x: 44, z: -131 }], pace: 1.35, height: 0.98 },
  { outfit: coat(0xd9cdb8, 0x17120f, 0x8a5637, { pack: 0x3f7f96, bun: true }), route: [{ x: 50, z: -106 }, { x: 28, z: -101 }], pace: 1.3, height: 0.96 },
  // Jay Street. The two at the crossings stop the vans.
  { outfit: coat(0xb8472f, 0x1d1716, 0xd99a6c, { bun: true }), route: [{ x: 31, z: 38.6 }, { x: 46, z: 38.6 }], pace: 1.2, height: 0.97 },
  { outfit: coat(0x4f6b4a, 0x241a18, 0xc98d63, { hat: 0x7a4a34 }), route: [{ x: 53.5, z: 39.5 }, { x: 94, z: 39.5 }], pace: 1.35, height: 1.03 },
  { outfit: { top: 0xe0ac38, legs: 0x35506a, shoes: 0xf4efe6, hair: 0x17120f, skin: 0x7a4a30 }, route: [{ x: 92, z: 39.2 }, { x: 60, z: 39.2 }], pace: 1.6, height: 1.04 },
  { outfit: coat(0x35757a, 0x2a1d1a, 0xe0ab80, { scarf: 0xc24d33 }), route: [{ x: 50, z: 63 }, { x: 104, z: 63 }], pace: 1.3, height: 1 },
  { outfit: coat(0x6b4a34, 0x5b3522, 0xb97a52), route: [{ x: 108, z: 51.4 }, { x: 46, z: 51.4 }], pace: 1.15, height: 1.01 },
  { outfit: { top: 0x8a5d74, legs: 0x2b2629, shoes: 0xf4efe6, hair: 0x2a1d1a, skin: 0xd99a6c, bun: true, pack: 0xe0ac38 }, route: [{ x: 75.3, z: 36 }, { x: 75.3, z: 62 }], pace: 1.4, height: 0.98 },
  { outfit: coat(0x3a4a55, 0x17120f, 0xe0ab80, { hat: 0xe8dcc8 }), route: [{ x: 48.4, z: 61 }, { x: 48.4, z: 37 }], pace: 1.2, height: 1 },
  { outfit: coat(0xc24d33, 0x17120f, 0x9a6240, { pack: 0x3a3340 }), route: [{ x: 112, z: -14 }, { x: 112, z: 38 }], pace: 1.5, height: 1.02 },
  { outfit: coat(0xb98246, 0x3a2418, 0xc98d63, { bun: true }), route: [{ x: 17, z: 33 }, { x: 29.4, z: 33 }], pace: 1.2, height: 0.96 },
  // Pier and beach.
  { outfit: { top: 0x3f9a8a, legs: 0xe8dcc8, shoes: 0xb98a5a, hair: 0x2a1d1a, skin: 0xd99a6c, hat: 0xf0e2c8 }, route: [{ x: -32, z: 4 }, { x: -32, z: 68 }], pace: 1.1, height: 1 },
  { outfit: { top: 0xf0e2c8, legs: 0x3f7f96, shoes: 0xb98a5a, hair: 0x5b3522, skin: 0xe0ab80, bun: true }, route: [{ x: -36.2, z: 31 }, { x: -84, z: 31 }], pace: 1.2, height: 0.97 },
  { outfit: coat(0x2f6f86, 0x17120f, 0x8a5637, { hat: 0x2f3a44 }), route: [{ x: -80, z: 33.4 }, { x: -90, z: 33.4 }, { x: -100, z: 40 }, { x: -90, z: 40 }, { x: -90, z: 33.4 }], pace: 1, height: 1.02 },
  { outfit: { top: 0xe06a45, legs: 0x35506a, shoes: 0xf4efe6, hair: 0x17120f, skin: 0x7a4a30 }, route: [{ x: -48.4, z: 17 }, { x: -57.6, z: 17 }, { x: -48.4, z: 17 }, { x: -48.4, z: 26.8 }, { x: -65.5, z: 26.8 }, { x: -65.5, z: 14.6 }, { x: -65.5, z: 26.8 }, { x: -48.4, z: 26.8 }], pace: 1.2, height: 1.03 },
  { outfit: coat(0xc9693a, 0x241a18, 0xb97a52), route: [{ x: -48, z: 3 }, { x: -63, z: 3 }], pace: 1.1, height: 1 },
  { outfit: coat(0x5b5872, 0x2a1d1a, 0xd99a6c, { pack: 0xe0703c }), route: [{ x: -55, z: 1 }, { x: -55, z: -21 }], pace: 1.3, height: 1 },
  { outfit: coat(0xd9cdb8, 0x6b3b22, 0xe0ab80, { scarf: 0x3f7f96 }), route: [{ x: -24, z: 7.6 }, { x: -9.5, z: 7.6 }], pace: 1.3, height: 0.98 },
  { outfit: { top: 0xe0ac38, legs: 0xd99a6c, shoes: 0xd99a6c, hair: 0x2a1d1a, skin: 0xd99a6c }, route: [{ x: -45.1, z: 40 }, { x: -45.1, z: 69 }], pace: 2.7, height: 1.02 },
  // Fort Greene Park.
  { outfit: { top: 0xe06a45, legs: 0x3a4a55, shoes: 0xf4efe6, hair: 0x17120f, skin: 0x7a4a30 }, route: [{ x: 104, z: -30 }, { x: 112, z: -29 }, { x: 121, z: -28.4 }, { x: 129, z: -33 }, { x: 128.7, z: -43 }, { x: 129, z: -33 }, { x: 121, z: -28.4 }, { x: 112, z: -29 }], pace: 2.6, height: 1.03 },
  { outfit: coat(0x3f9a8a, 0x5b3522, 0xe0ab80, { bun: true }), route: [{ x: 146.4, z: -53 }, { x: 146.8, z: -42 }], pace: 1, height: 0.96 },
  { outfit: coat(0x8a5d74, 0x241a18, 0xc98d63, { hat: 0xc98a3c }), route: [{ x: 90, z: -29.4 }, { x: 101, z: -30 }], pace: 1.15, height: 1 },
];
/** People who stay put: one behind each counter, and a few customers. */
export const STANDING: { outfit: Outfit; at: Vec; face: number }[] = [
  ...STALLS.map((s, i) => ({
    outfit: { top: s.color, legs: 0x37333f, shoes: 0x2a2429, hair: [0x2a1d1a, 0x17120f, 0x5b3522][i % 3], skin: [0xd99a6c, 0x8a5637, 0xe0ab80, 0xb97a52][i % 4], hat: i % 2 ? 0xe8dcc8 : undefined, bun: i % 3 === 0 },
    at: s.keeper, face: s.side === "x" ? Math.PI / 2 : 0,
  })),
  ...SHOPPERS.map((s, i) => ({ outfit: [coat(0x6b4a34, 0x17120f, 0xc98d63, { hat: 0xc98a3c }), coat(0x35757a, 0x2a1d1a, 0x8a5637, { pack: 0x5b3a30 }), coat(0x4a4a5c, 0x6b3b22, 0xe0ab80, { bun: true })][i], at: s, face: s.face })),
];

/** Small groups talking, away from the main paths: where, and how many. */
export const CHATS: [number, number, number][] = [
  [10.4, -40.6, 2], [44.5, -33.2, 3], [32, 2, 2], [45, -1, 2], [72.4, -31.4, 3], [53, -68.6, 3], [67.6, -72, 2], [30, -103, 3], [48, -104.6, 2], [22, -130, 2],
  [55.4, 37.4, 2], [81.6, 37.6, 3], [102, 37.6, 2], [70.6, 64.6, 3], [92, 65, 3], [43.4, 63.4, 2], [-29.4, 20, 2], [-36.8, 40.4, 3], [-78.6, 25.4, 2], [-96, 36, 3], [-46.6, 56, 2], [109.4, -26, 3], [134, -30.4, 2], [122.6, -40.6, 2], [6, 36.4, 2], [1.4, 45.6, 2], [-38, -43.8, 3], [-34, -47.6, 2],
];
