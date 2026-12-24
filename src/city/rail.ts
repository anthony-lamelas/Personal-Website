import type { Rect, Vec } from "./movement";

// The raised loop that runs between the districts. No rendering in here, so it can be tested on its own.
export const LOOP = { x0: -20.8, x1: 101.2, z0: -94, z1: 18, r: 14 };
/** Height of the platforms, high enough that people walk under the track. */
export const DECK_Y = 4;
const PLATFORM = 10, STAIRS = 7, NEAR = 1.35, WIDE = 2.6;

const { x0, x1, z0, z1, r } = LOOP, W = x1 - x0 - 2 * r, D = z1 - z0 - 2 * r, Q = (Math.PI / 2) * r;
/** Straights and corners in order: along the front, up the right, back along the top, down the left. */
const LEGS = [
  { len: W, x: x0 + r, z: z1, a: 0 }, { len: Q, x: x1 - r, z: z1 - r, a: 0 },
  { len: D, x: x1, z: z1 - r, a: 1 }, { len: Q, x: x1 - r, z: z0 + r, a: 1 },
  { len: W, x: x1 - r, z: z0, a: 2 }, { len: Q, x: x0 + r, z: z0 + r, a: 2 },
  { len: D, x: x0, z: z0 + r, a: 3 }, { len: Q, x: x0 + r, z: z1 - r, a: 3 },
];
export const LENGTH = 2 * (W + D) + 4 * Q;
const wrap = (s: number) => ((s % LENGTH) + LENGTH) % LENGTH;

/** A point `s` metres round the loop, with the direction of travel. */
export function railAt(s: number): Vec & { dx: number; dz: number } {
  let d = wrap(s);
  for (let i = 0; i < LEGS.length; i++) {
    const { len, x, z, a } = LEGS[i], turn = (a * Math.PI) / 2;
    if (d > len && i < LEGS.length - 1) { d -= len; continue; }
    if (i % 2 === 0) { const dx = Math.round(Math.cos(turn)), dz = -Math.round(Math.sin(turn)); return { x: x + dx * d, z: z + dz * d, dx, dz }; }
    // Corners bend left round their centre.
    const b = turn + d / r;
    return { x: x + Math.sin(b) * r, z: z + Math.cos(b) * r, dx: Math.cos(b), dz: -Math.sin(b) };
  }
  return { x: 0, z: 0, dx: 1, dz: 0 };
}
/** The shorter way round from one place to another: positive runs forwards. */
export function shorter(from: number, to: number) {
  const d = wrap(to - from);
  return d > LENGTH / 2 ? d - LENGTH : d;
}

/** Something moving along the loop: where it is and how fast. */
export type Mover = { s: number; v: number };
/** Speeds: `max` is the top speed and `pull` how hard it brakes for its mark. A called train hurries; one with you aboard is gentler. */
export const HURRY = { max: 64, pull: 14 }, CRUISE = { max: 25, pull: 5.5 }, STROLL = { max: 15, pull: 3 };
/** Moves something towards a mark `left` metres away, slowing down in time to stop on it. */
export function chase(r: Mover, left: number, { max, pull }: { max: number; pull: number }, dt: number) {
  const want = Math.sign(left) * Math.min(max, Math.sqrt(2 * pull * Math.abs(left)) + 0.12), lift = pull * 1.4 * dt;
  r.v += Math.min(lift, Math.max(-lift, want - r.v));
  // Never overshoot the mark.
  r.s += Math.abs(r.v * dt) >= Math.abs(left) ? left : r.v * dt;
}

/** `at` is the middle of the platform along its straight, `side` which side of the track it's on, `down` which way its stairs descend. */
const stop = (id: string, name: string, about: string, leg: 0 | 2 | 4 | 6, at: number, side: 1 | -1, down: 1 | -1) => {
  const alongX = leg % 4 === 0, line = [z1, x1, z0, x0][leg / 2];
  const rect = (a: number, b: number, near = NEAR, far = NEAR + WIDE): Rect => {
    const lo = Math.min(a, b), hi = Math.max(a, b), c0 = line + Math.min(side * near, side * far), c1 = line + Math.max(side * near, side * far);
    return alongX ? { x0: lo, x1: hi, z0: c0, z1: c1 } : { x0: c0, x1: c1, z0: lo, z1: hi };
  };
  const end = at - down * (PLATFORM / 2), top = at + down * (PLATFORM / 2), foot = top + down * STAIRS, mid = line + side * (NEAR + WIDE / 2);
  let s = 0;
  for (let i = 0; i < leg; i++) s += LEGS[i].len;
  s += Math.abs(at - (alongX ? LEGS[leg].x : LEGS[leg].z));
  const point = (a: number): Vec => (alongX ? { x: a, z: mid } : { x: mid, z: a });
  return {
    id, name, about, s, alongX, side, down, end, top, foot, line,
    platform: rect(end, top), stairs: rect(top, foot), spot: point(at), base: point(foot + down * 1.2),
    /** Railings: the track edge, the outer edge, and the closed end. */
    rails: [rect(end, foot, NEAR - 0.05, NEAR + 0.05), rect(end, foot, NEAR + WIDE - 0.05, NEAR + WIDE + 0.05), rect(end - 0.05, end + 0.05)],
  };
};
export const STOPS = [
  stop("t-central", "Grand Central Station", "Market, sky dock and pad", 0, 33, -1, 1),
  stop("t-street", "Jay Street", "Shops, cinema and cafés", 0, 89, 1, -1),
  stop("t-meadow", "Fort Greene Park", "Monument, pond and the glass garden", 2, -55, 1, 1),
  stop("t-projects", "Project hall", "Every project on one board", 4, 67, 1, 1),
  stop("t-skyport", "Skyport", "Ships coming and going", 4, 15, -1, 1),
  stop("t-park", "Sports park", "Stadium, courts and Borough Hall", 6, -51, -1, 1),
  stop("t-pad", "Landing pad", "Pier and old quarter", 6, -11, 1, 1),
];
export type Stop = (typeof STOPS)[number];
export type StopId = string;

const inside = (p: Vec, b: Rect) => p.x >= b.x0 && p.x <= b.x1 && p.z >= b.z0 && p.z <= b.z1;
/** Height of a platform or its stairs, or 0 on the ground. */
export function stepHeight(p: Vec) {
  for (const s of STOPS) {
    if (inside(p, s.platform)) return DECK_Y;
    if (inside(p, s.stairs)) return DECK_Y * (1 - Math.abs((s.alongX ? p.x : p.z) - s.top) / STAIRS);
  }
  return 0;
}
