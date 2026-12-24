import type { Place } from "../layout";
import type { Obstacles, Rect, Vec, Walkable } from "../movement";

// Level 718, measured in metres from the middle of its one street. Kept free of rendering so the ways through can be
// tested. Buildings stand along the far side, where the camera sees into them, and their rooms have no ceilings.
export const STREET: Rect = { x0: -32, x1: 39, z0: 0, z1: 9 };
/** Where the lift arrives, with its doors facing +x. */
export const LANDING = { x: -33.4, z: 5 };

export type Room = Rect & { /** Middle of the doorway in the front wall, and half its width. */ door: number; half: number };
export const ROOMS = {
  deli: { x0: -23.5, x1: -14.5, z0: -8, z1: 0, door: -16.2, half: 0.95 },
  arcade: { x0: -11.5, x1: 5, z0: -13, z1: 0, door: -1.2, half: 1.2 },
  green: { x0: 28.5, x1: 37.5, z0: -9.5, z1: 0, door: 35.4, half: 0.95 },
} satisfies Record<string, Room>;
/** The club from outside, and its door. */
export const CLUB: Rect = { x0: 8.5, x1: 25.5, z0: -15, z1: 0 };
export const CLUB_DOOR = { x: 15.4, half: 1.5 };
/** The club from inside: a round room, a good deal bigger than it looks from the street. `door` is how far along the way out is. */
export const HALL = { x: 0, z: -300, r: 15, door: 5.5 };
const hall = (x: number, z: number): Vec => ({ x: HALL.x + x, z: HALL.z + z });
/** Where you come out of the tunnel, and how far back along it takes you out again. */
export const HALL_IN = hall(HALL.door, 16.6), HALL_OUT = HALL.z + 18.6;
export const BAR = { ...hall(0, 0), r: 4.1 };
/** The balcony: its inner edge, its height, the middle of it as an angle, how far it runs either way, and how much further its stairs go. */
export const BALCONY = { r: 10.8, y: 3.25, mid: Math.PI * 1.25, half: (Math.PI * 7) / 12, step: 0.47 };
/** How far round from the middle of the balcony somewhere is. */
const along = (a: number) => Math.abs(Math.atan2(Math.sin(a - BALCONY.mid), Math.cos(a - BALCONY.mid)));
/** How high the ground is down here. It's flat but for the club's balcony and stairs. */
export function floorAt({ x, z }: Vec) {
  const dx = x - HALL.x, dz = z - HALL.z, r = Math.hypot(dx, dz);
  if (r < BALCONY.r || r > HALL.r) return 0;
  return BALCONY.y * Math.min(1, Math.max(0, 1 - (along(Math.atan2(dz, dx)) - BALCONY.half) / BALCONY.step));
}
/** The rail along the balcony and down both stairs. */
const RAIL = Array.from({ length: 143 }, (_, i) => { const a = BALCONY.mid + (i / 71 - 1) * (BALCONY.half + BALCONY.step); return { ...hall(Math.cos(a) * BALCONY.r, Math.sin(a) * BALCONY.r), r: 0.18 }; });
/** Seats under the balcony, as an angle and a distance. Nobody can get in there but the people already in them. */
export const BOOTHS = Array.from({ length: 6 }, (_, i) => ({ a: BALCONY.mid + (i - 2.5) * 0.6, r: 12.7 }));
/** Tables out on the floor. */
export const SEATING: Vec[] = [hall(8.6, 3.2), hall(2.4, 8.8), hall(9.1, -1.2), hall(-1.8, 8.9), hall(9, 8.9), hall(12.1, 4.6)];
export const PIZZA: Rect = { x0: -30.4, x1: -24.6, z0: -7, z1: 0 };
export const PIT = { x: -3, z: 17.6, r: 4.5, rail: 4.95, R: 9.6 };
export const BOARD = { x: 6.75, z: -0.5 };
/** A speeder nobody came back for. */
export const WRECK = { x: 23.6, z: 7 };

export type Turn = 0 | 1;
/** Cabinets in the arcade: where each stands, whether it faces +z (0) or +x (1), and its colours. */
export const CABINETS: { x: number; z: number; turn: Turn; c: number; lit: number; id?: string }[] = [
  { x: -10.6, z: -8.2, turn: 1, c: 0xc9702e, lit: 0xffb050, id: "sled" },
  { x: -10.6, z: -5.6, turn: 1, c: 0x59607a, lit: 0x8df3ff, id: "deep" },
  { x: -10.6, z: -3, turn: 1, c: 0x8a2f34, lit: 0xff5a4a, id: "brolly" },
  { x: -4.4, z: -6.4, turn: 1, c: 0x3f8f6a, lit: 0x8af0a0 }, { x: -4.4, z: -5, turn: 1, c: 0x7a4aa0, lit: 0xe08aff }, { x: -4.4, z: -3.6, turn: 1, c: 0xd9a83c, lit: 0xffe27a },
];
/** The big double cabinet: copper on the left, teal on the right. */
export const BIG = { x: -7.6, z: -11.6 };
export const TAPS: Rect = { x0: -1.8, x1: 3.6, z0: -10.2, z1: -9.2 };
export const GREEN_BAR: Rect = { x0: 29.6, x1: 34.2, z0: -6.4, z1: -5.5 };
export const DELI_BAR: Rect = { x0: -22.9, x1: -21.9, z0: -5.4, z1: -1.4 };
export const SHELVES: Rect[] = [{ x0: -19.9, x1: -18.9, z0: -5.8, z1: -2.2 }];
export const TABLES: Vec[] = [{ x: 1.6, z: -5.6 }, { x: 2.6, z: -2.6 }];
/** Oil drums with fires in them. */
export const DRUMS: Vec[] = [{ x: -23.6, z: 6.8 }, { x: 11, z: 6.9 }, { x: 35.4, z: 6.9 }];
/** Tarps people live under, along the rail. */
export const TENTS: (Vec & { w: number; c: number })[] = [{ x: -27.6, z: 7.7, w: 2.6, c: 0x4a5648 }, { x: -20.4, z: 7.7, w: 2.4, c: 0x5a4636 }, { x: -14.2, z: 7.7, w: 2.8, c: 0x3f4a56 }, { x: 8.2, z: 7.75, w: 2.2, c: 0x5a3a36 }, { x: 19.6, z: 7.7, w: 2.6, c: 0x4a4a3a }, { x: 27.4, z: 7.75, w: 2.2, c: 0x3e4e4a }];
/** Heaps of rubbish nobody is coming to collect. */
export const HEAPS: Vec[] = [{ x: -30.9, z: 0.9 }, { x: -17.6, z: 8 }, { x: -11.4, z: 8 }, { x: 3.6, z: 8 }, { x: 13, z: 8.1 }, { x: 37.4, z: 0.9 }, { x: 37.6, z: 8 }, { x: -9.9, z: 0.75 }, { x: 5.2, z: 0.75 }, { x: 20.6, z: 0.75 }];
/** Taped off. Nobody saw anything. */
export const TAPED: Rect = { x0: 29.4, x1: 32.4, z0: 6, z1: 7.9 };
/** Fell off the back of a freighter, all of it. */
export const BLANKET: Rect = { x0: 14.6, x1: 17.2, z0: 6.9, z1: 7.9 };
export const DICE: Vec = { x: 5.2, z: 6 };
const CLUTTER: Rect[] = [{ x0: -14.5, x1: -12.7, z0: -2.2, z1: -0.8 }, { x0: -24, x1: -22.1, z0: 0.1, z1: 0.9 }, { x0: 26.2, x1: 27.4, z0: -2.4, z1: -1.2 }];

/** What people hang about by. Icons over people sit above their heads. */
const talk = (id: string, name: string, spot: Vec, icon: Vec & { y: number }, r = 1.5): Place => ({ id, kind: "talk", name, spot, r, icon });
export const DEALER: Vec = hall(3.1, 3.7);
/** Someone under a hoarding that never stops selling. */
export const SPEAKER: Vec = { x: 27.1, z: 0.35 };
export const HOARDING = { x: 26.9, y: 6.7, z: 0.1, w: 3.1, h: 1.5 };
const game = (id: string, name: string): Place => {
  const c = CABINETS.find((o) => o.id === id)!;
  return { id, kind: "arcade", name: `Play ${name}`, spot: { x: c.x + 1.3, z: c.z }, r: 1.15, icon: { x: c.x + 0.1, y: 2.9, z: c.z } };
};
export const UNDER_PLACES: Place[] = [
  { id: "lift-up", kind: "lift", name: "Lift to the surface", spot: { x: LANDING.x + 2.8, z: LANDING.z }, r: 1.6, icon: { x: LANDING.x + 1.6, y: 6, z: LANDING.z } },
  { id: "slice", kind: "menu", name: "Dollar slice", spot: { x: -27.4, z: 1.3 }, r: 1.5, icon: { x: -27.4, y: 2.95, z: 0.7 } },
  { id: "deli", kind: "menu", name: "Skyline Gourmet", spot: { x: -21, z: -3.4 }, r: 1.3, icon: { x: -22.4, y: 3.2, z: -3.4 } },
  { id: "scrap", kind: "arcade", name: "Play Scrap Rush", spot: { x: BIG.x, z: BIG.z + 2 }, r: 1.5, icon: { x: BIG.x, y: 3.5, z: BIG.z + 0.3 } },
  game("sled", "Cold Snap"), game("deep", "Deep Lantern"), game("brolly", "Brolly Brawl"),
  { id: "bounty", kind: "bounty", name: "Bounty board", spot: { x: BOARD.x, z: BOARD.z + 1.7 }, r: 1.6, icon: { x: BOARD.x, y: 3.5, z: BOARD.z } },
  talk("dealer", "Someone in a very big coat", { x: DEALER.x + 0.8, z: DEALER.z + 0.95 }, { ...DEALER, y: 3.05 }, 1.4),
  { id: "bar", kind: "menu", name: "The bar", spot: hall(4.8, 0.9), r: 1.2, icon: { ...hall(3.9, 0.7), y: 2.5 } },
  { id: "green", kind: "menu", name: "Jungle Haze", spot: { x: 32, z: -4.5 }, r: 1.5, icon: { x: 32, y: 3.4, z: -7.6 } },
  talk("speaker", "Someone under the big advert", { x: SPEAKER.x + 0.1, z: SPEAKER.z + 1.1 }, { ...SPEAKER, y: 3.05 }, 1.3),
  { id: "pit", kind: "pit", name: "Back a droid", spot: { x: PIT.x, z: PIT.z - PIT.rail - 0.8 }, r: 2.6, icon: { x: PIT.x, y: 5.6, z: PIT.z - 5.6 }, rise: 0.4, wide: 19 },
];

const rooms = Object.values(ROOMS), square = (x: number, z: number, s: number): Rect => ({ x0: x - s, x1: x + s, z0: z - s, z1: z + s });
export const UNDER_WALK: Walkable = {
  circles: [{ x: PIT.x, z: PIT.z, r: PIT.R - 0.3 }, { x: HALL.x, z: HALL.z, r: HALL.r - 0.8 }],
  rects: [
    { x0: STREET.x0 + 0.2, x1: STREET.x1 - 0.5, z0: STREET.z0 + 0.1, z1: STREET.z1 - 0.3 }, { x0: PIT.x - 5, x1: PIT.x + 5, z0: 7, z1: 12 },
    ...rooms.map((r) => ({ x0: r.x0 + 0.3, x1: r.x1 - 0.2, z0: r.z0 + 0.3, z1: r.z1 - 0.2 })), ...rooms.map((r) => ({ x0: r.door - r.half, x1: r.door + r.half, z0: -1.2, z1: 1.2 })),
    { x0: CLUB_DOOR.x - CLUB_DOOR.half, x1: CLUB_DOOR.x + CLUB_DOOR.half, z0: -0.9, z1: 1.2 }, { x0: HALL.x + HALL.door - 1.5, x1: HALL.x + HALL.door + 1.5, z0: HALL.z + 12, z1: HALL.z + 19.4 },
    { x0: ROOMS.deli.x1 + 0.1, x1: ROOMS.arcade.x0 - 0.1, z0: -3, z1: 1 }, { x0: CLUB.x1 + 0.1, x1: ROOMS.green.x0 - 0.1, z0: -3, z1: 1 },
  ],
};
export const UNDER_OBSTACLES: Obstacles = {
  circles: [
    { x: PIT.x, z: PIT.z, r: PIT.rail }, BAR, ...RAIL, ...SEATING.map((t) => ({ ...t, r: 0.6 })), ...TABLES.map((t) => ({ ...t, r: 0.5 })),
    { x: PIT.x - 3.4, z: PIT.z - 5.7, r: 0.15 }, { x: PIT.x + 3.4, z: PIT.z - 5.7, r: 0.15 }, { x: WRECK.x - 1.4, z: WRECK.z, r: 1 }, { x: WRECK.x + 0.6, z: WRECK.z + 0.1, r: 1 },
    ...DRUMS.map((d) => ({ ...d, r: 0.42 })), ...HEAPS.map((h) => ({ ...h, r: 0.6 })),
  ],
  boxes: [
    ...CABINETS.map((c) => square(c.x, c.z, 0.5)), { x0: BIG.x - 2.5, x1: BIG.x + 2.5, z0: BIG.z - 1, z1: BIG.z + 0.7 },
    TAPS, GREEN_BAR, DELI_BAR, ...SHELVES, ...CLUTTER, TAPED, BLANKET, ...TENTS.map((t) => ({ x0: t.x - t.w / 2, x1: t.x + t.w / 2, z0: t.z - 0.8, z1: t.z + 0.8 })),
    { x0: BOARD.x - 1.3, x1: BOARD.x + 1.3, z0: BOARD.z - 0.2, z1: BOARD.z + 0.2 },
  ],
};
/** Two officers walk the street end to end. */
export const BEAT: Vec[] = [{ x: -28, z: 4.9 }, { x: 36, z: 4.9 }, { x: 36, z: 3.7 }, { x: -28, z: 3.7 }];
/** Where the slivers of daylight land: x, z, and how long and wide each one is. */
export const SLIVERS: [x: number, z: number, long: number, wide: number][] = [[-29, 3.2, 3.4, 0.5], [-20.4, 5.6, 4.6, 0.8], [-12.6, 2.2, 2.8, 0.4], [-7.5, 6.6, 4, 0.6], [-1.4, 17, 5, 1], [2.4, 3.4, 3.6, 0.7], [10.8, 5.4, 4.8, 0.9], [19.6, 2.6, 3, 0.45], [27.2, 5, 4.2, 0.8], [35.6, 3.4, 3.4, 0.5]];
