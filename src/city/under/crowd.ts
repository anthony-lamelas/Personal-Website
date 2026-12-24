import * as THREE from "three";
import type { Folk } from "../folk";
import { ease, turn, type Vec } from "../movement";
import { go, type Person } from "../people";
import { seeded } from "../toon";
import { BLANKET, DICE, DRUMS, HEAPS, PIT, TAPED, WRECK } from "./plan";

export type Act = "stand" | "smoke" | "play" | "lean" | "watch" | "serve" | "drink" | "sit" | "warm" | "deal" | "scared" | "rob" | "strip" | "dice" | "slump";
export type Part = [act: Act, x: number, z: number, face: number, kinds?: Folk[]];
const S = Math.PI, E = Math.PI / 2, HOODS: Folk[] = ["human"], LAW: Folk[] = ["police"];
const round = (act: Act, c: Vec, r: number, angles: number[], kinds?: Folk[]): Part[] => angles.map((a) => [act, c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a)), kinds]);

/** Pairs doing business, buyer after seller. The third is an officer being paid to look at something else. */
export const DEALS: [Part, Part][] = [
  [["deal", -14, 0.75, E, HOODS], ["deal", -13.2, 0.75, -E, HOODS]],
  [["deal", 25.8, -0.45, E, HOODS], ["deal", 26.55, -0.45, -E]],
  [["deal", 33.1, 7, E, HOODS], ["deal", 33.9, 7, -E, LAW]],
  [["deal", -9.4, 5.9, 0.4, HOODS], ["deal", -9.05, 6.65, 0.4 + S, HOODS]],
];
/** Everyone else hanging about on the street. */
export const LOITERERS: Part[] = [
  // Smokers, in twos and threes, up against every wall.
  ["smoke", 18.6, 1.5, -0.5], ["smoke", 19.5, 2.3, -2], ["smoke", 18.2, 2.7, 2.2], ["smoke", 12, 1, 0.3], ["smoke", 2.6, 1.1, 0.5], ["smoke", 3.7, 1.7, -1.1], ["smoke", -3.6, 0.9, -0.3], ["smoke", 30.2, 1.1, 0.2], ["smoke", 31.3, 1.6, -1.2],
  ["smoke", -22.2, 1.5, 0.9, HOODS], ["smoke", -21.3, 2.2, -2.2], ["smoke", -19.2, 0.9, 0.2], ["smoke", -8.6, 1.3, 0.8, HOODS], ["smoke", -7.7, 2, -2], ["smoke", -8.9, 2.4, 1.9], ["smoke", 9.7, 1.3, 0.6, HOODS], ["smoke", 10.5, 2, -2.3], ["smoke", 21.8, 1.4, 0.4], ["smoke", 22.5, 2.3, -2.7, HOODS], ["smoke", 36.4, 2, -1], ["smoke", -30, 7.3, 2.6, HOODS], ["smoke", -18.6, 6.7, 2.7], ["smoke", 12.9, 6.6, 2.9], ["smoke", 26, 6.2, -2.6, HOODS], ["smoke", 6.9, 5.2, -1.9],
  // Lookouts, who follow you with their eyes.
  ["lean", -3, 0.6, 0], ["lean", 0.8, 0.6, 0, HOODS], ["lean", 13.2, 0.65, 0.2, HOODS], ["lean", 17.7, 0.65, -0.2, HOODS], ["lean", 34, 0.6, 0.2, HOODS], ["lean", -18, 0.6, 0.1, HOODS], ["lean", 5.4, -1.4, 0.5, HOODS], ["lean", -30.2, 2.5, 1.2, HOODS],
  // Round the fires.
  ...round("warm", DRUMS[0], 0.98, [-2.3, -1.2, 0.1]), ...round("warm", DRUMS[1], 0.98, [-2, -0.9, 2.9]), ...round("warm", DRUMS[2], 0.98, [-1.4, -2.5]),
  // A dice game on the ground, and somebody who's lost.
  ...round("dice", DICE, 1.2, [0.4, 1.9, 3.5, 5], HOODS), ["slump", -6.2, 0.6, 0.1], ["slump", 23, 0.6, -0.1], ["slump", 33, 0.6, 0.15, HOODS], ["slump", -16.4, 6.6, S],
  // Pockets being turned out against the club wall.
  ["scared", 24.4, 0.75, 0, ["fin"]], ["rob", 23.9, 1.75, 2.7, HOODS], ["rob", 24.9, 1.8, -2.8, HOODS],
  // Taking the speeder to pieces.
  ["strip", WRECK.x - 0.5, WRECK.z - 1.3, 0.1, HOODS], ["strip", WRECK.x + 1.9, WRECK.z, -E, HOODS],
  // Selling off the blanket, and looking it over.
  ["dice", BLANKET.x0 + 1.3, BLANKET.z1 + 0.35, S], ["stand", BLANKET.x0 + 0.5, BLANKET.z0 - 0.6, 0.2], ["stand", BLANKET.x0 + 1.6, BLANKET.z0 - 0.5, -0.1, HOODS],
  // Gawping over the tape.
  ["stand", TAPED.x0 + 0.5, TAPED.z0 - 0.6, 0.2], ["stand", TAPED.x0 + 1.4, TAPED.z0 - 0.7, 0], ["stand", TAPED.x0 - 0.6, TAPED.z0 + 0.8, E, HOODS],
];

/** Regulars, indoors. */
export const INSIDE: Part[] = [
  ["stand", -9.2, -9, S - 0.3], ["stand", -5.6, -9.1, S + 0.4, HOODS], ["drink", 0.9, -8.1, S], ["drink", 3.4, -8.2, S + 0.3, HOODS], ["smoke", -7.6, -1.7, 0.9, HOODS], ["smoke", -6.7, -1.2, -2.1], ["drink", 4, -6.4, -1.2], ["lean", -10.7, -1.3, 1.2, HOODS], ["stand", -1.8, -6, 1.9, HOODS], ["drink", -0.9, -5.4, -1.6], ["slump", 4.3, -9.9, -0.6],
  ["smoke", 29.5, -2.2, 0.9], ["smoke", 30.4, -1.5, -2.2, HOODS], ["stand", 30.5, -4.4, S, HOODS], ["lean", 36.6, -2.4, -0.9, HOODS], ["stand", -17.3, -3.4, -1.4, HOODS], ["lean", -15.2, -3, -0.9, HOODS], ["stand", -20.7, -0.9, 0.4],
];

/** People going up and down the street with their heads down, stepping round each other and round you. */
export function walkers(make: (i: number) => Person, count: number, still: () => Vec[]) {
  const rnd = seeded(52), LO = 2.7, HI = 6.3;
  const all = Array.from({ length: count }, (_, i) => { const who = make(i); who.at(-28 + (i / count) * 63, LO + rnd() * (HI - LO), i % 2 ? E : -E); return { who, way: i % 2 ? 1 : -1, pace: 0.95 + rnd() * 0.95, wait: 0, hunch: 0.05 + rnd() * 0.12, lane: LO + rnd() * (HI - LO) }; });
  const solid: (Vec & { r: number })[] = [{ x: WRECK.x - 1.4, z: WRECK.z, r: 1.4 }, { x: WRECK.x + 0.6, z: WRECK.z, r: 1.4 }, ...HEAPS.map((h) => ({ ...h, r: 0.9 })), ...DRUMS.map((d) => ({ ...d, r: 0.7 })), { x: (TAPED.x0 + TAPED.x1) / 2, z: TAPED.z0 + 1, r: 2 }];
  return (dt: number, visitor: Vec) => {
    const stood = still();
    for (const w of all) {
      const { who } = w;
      if (w.wait > 0) { w.wait -= dt; who.speed += (0 - who.speed) * ease(8, dt); continue; }
      let push = (w.lane - who.z) * 0.5, slow = 1;
      const round = (o: Vec, r: number) => {
        const ahead = (o.x - who.x) * w.way, side = who.z - o.z;
        if (ahead < -0.3 || ahead > r + 1.3 || Math.abs(side) > r + 0.25) return;
        push += (side >= 0 ? 1 : -1) * 2.6 * (1 - ahead / (r + 1.6));
        if (ahead < r + 0.25 && Math.abs(side) < r * 0.8) slow = 0.25;
      };
      for (const o of stood) round(o, 0.6);
      for (const o of solid) round(o, o.r);
      for (const o of all) if (o !== w) round(o.who, 0.55);
      round(visitor, 0.75);
      const vx = w.way * w.pace * slow, vz = Math.max(-1.1, Math.min(1.1, push));
      who.x += vx * dt; who.z = Math.max(LO - 0.2, Math.min(HI + 0.3, who.z + vz * dt));
      who.speed += (Math.hypot(vx, vz) - who.speed) * ease(8, dt); who.lean = w.hunch;
      who.face = turn(who.face, Math.atan2(vx, vz * 0.7), ease(7, dt));
      if (who.x * w.way > (w.way > 0 ? 36 : 28.6)) { w.way *= -1; w.wait = 0.6 + rnd() * 3; w.lane = LO + rnd() * (HI - LO); }
    }
  };
}

const RUN: Vec[] = [{ x: 28.05, z: -2.9 }, { x: 28, z: 2 }, { x: 24, z: 3.2 }, { x: 8, z: 3.3 }, { x: -8, z: 3.4 }, { x: -11.95, z: 1.8 }, { x: -11.95, z: -2.95 }];
/** Every so often a thief bolts out of one alley and down another, with an officer who isn't quite quick enough. */
export function chase(thief: Person, officer: Person) {
  const pair = [{ who: thief, pace: 5.7, late: 0, at: 0 }, { who: officer, pace: 5.2, late: 0.75, at: 0 }];
  let clock = 14;
  for (const p of pair) p.who.away = true;
  return (dt: number, visitor: Vec) => {
    clock -= dt;
    if (clock > 0) return;
    let done = 0;
    for (const p of pair) {
      const { who } = p;
      if (p.at === RUN.length) { done++; continue; }
      if (-clock < p.late) continue;
      if (!p.at) { who.at(RUN[0].x, RUN[0].z, 0); who.away = false; p.at = 1; }
      const to = RUN[p.at], close = Math.hypot(visitor.x - who.x, visitor.z - who.z);
      if (go(who, to.x, to.z, p.pace, dt) < 0.5 && ++p.at === RUN.length) who.away = true;
      // Round you, not through you.
      if (close < 1.2) who.z += (who.z >= visitor.z ? 1 : -1) * 4 * dt;
    }
    if (done === 2) { clock = 26; for (const p of pair) p.at = 0; }
  };
}
export const CHASE = RUN;
/** Second row at the pit, three deep in places. */
export const RINGSIDE: Part[] = Array.from({ length: 12 }, (_, i): Part => { const a = -0.45 + i * 0.36, r = PIT.rail + 1.6 + (i % 4 === 1 ? 0.6 : 0); return ["watch", PIT.x + Math.cos(a) * r, PIT.z + Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a))]; });
/** A light that's nearly had it: steady for a while, then all over the place. */
export const stutter = (t: number, n: number) => { const s = (t * (0.7 + n * 0.23) + n * 3.1) % 6; return s < 2.6 + n * 0.5 ? 1 : Math.sin(Math.floor(t * 17) * 12.9 + n * 7) > 0.15 ? 1 : 0.05; };
