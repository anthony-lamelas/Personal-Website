import * as THREE from "three";
import { astromech } from "./droids";
import { dotsTall, dotsWide, letters } from "./letters";
import { box } from "./parts";
import { fill, kits, type Kind, type Kits, type Staff } from "./stores";
import { Kit, seeded } from "./toon";

// Rounded, banded buildings with light under every ledge: the pieces the whole city is built from.
const F = 35, BRONZE = 0x8a6242, SLATE = 0x7d8494, DARK = 0x2c2933, STEEL = 0x9aa0ab, CREAM = 0xffe6b8, SAND = 0xb9a48f;
const AMBER = 0xffa83c, RED = 0xff4b38, CYAN = 0x62e6f2, ORANGE = 0xff7a2e;
export const shade = (c: number, by: number) => new THREE.Color(c).multiplyScalar(by).getHex();
/** Light falling out of a window: x, z of its near edge, width, depth, colour, strength. */
export type Pool = [x: number, z: number, w: number, d: number, c: number, by: number];
const settle = (all: Kits, u: Kits, at: [number, number, number], a = 0) => { for (const n of ["k", "lit", "room", "glass"] as const) all[n].take(u[n], { at, turn: [0, a, 0] }); };
export type R4 = [x0: number, x1: number, z0: number, z1: number];
const grow = ([a, b, c, d]: R4, by: number): R4 => [a - by, b + by, c - by, d + by];

/** A block with rounded corners. */
export function slab(k: Kit, [x0, x1, z0, z1]: R4, y0: number, y1: number, r: number, c: number) {
  const w = (x1 - x0) / 2, d = (z1 - z0) / 2, q = Math.max(0.02, Math.min(r, w - 0.02, d - 0.02)), s = new THREE.Shape();
  s.moveTo(-w + q, -d); s.lineTo(w - q, -d); s.absarc(w - q, -d + q, q, -Math.PI / 2, 0, false); s.lineTo(w, d - q); s.absarc(w - q, d - q, q, 0, Math.PI / 2, false); s.lineTo(-w + q, d); s.absarc(-w + q, d - q, q, Math.PI / 2, Math.PI, false); s.lineTo(-w, -d + q); s.absarc(-w + q, -d + q, q, Math.PI, Math.PI * 1.5, false);
  k.add(new THREE.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false, curveSegments: 4 }).rotateX(-Math.PI / 2), c, { at: [(x0 + x1) / 2, y0, (z0 + z1) / 2] });
}
/** A band of windows running all the way round, some of them lit. */
export function ribbon(u: Kits, rect: R4, y: number, h: number, r: number, rnd: () => number, on = 0.74) {
  const [x0, x1, z0, z1] = rect; slab(u.k, grow(rect, 0.03), y, y + h, r, 0x343a4c);
  const pane = (n: number, at: (i: number) => [number, number, number], side: boolean) => { for (let i = 0; i < n; i++) if (rnd() < on) u.lit.box(side ? 0.05 : 0.78, h * 0.72, side ? 0.78 : 0.05, [0xffcf86, 0xffe2b0, 0xffb765, 0xbfe6f5][Math.floor(rnd() * 3.3)], { at: at(i) }); };
  const nx = Math.floor((x1 - x0 - r * 2) / 0.95), nz = Math.floor((z1 - z0 - r * 2) / 0.95), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, m = y + h / 2;
  pane(nx, (i) => [cx + (i - (nx - 1) / 2) * 0.95, m, z1 + 0.04], false); pane(nx, (i) => [cx + (i - (nx - 1) / 2) * 0.95, m, z0 - 0.04], false);
  if (r > 1) for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1]] as const) { const n = Math.floor((r * 1.57) / 0.9), qx = sx > 0 ? x1 - r : x0 + r, qz = sz > 0 ? z1 - r : z0 + r; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * 1.57; if (rnd() < on) u.lit.box(0.74, h * 0.72, 0.06, rnd() > 0.5 ? 0xffcf86 : 0xffe2b0, { at: [qx + sx * Math.sin(a) * (r + 0.03), m, qz + sz * Math.cos(a) * (r + 0.03)], turn: [0, sx * sz > 0 ? a * 1 + (sz < 0 ? Math.PI : 0) : -a, 0] }); } }
  pane(nz, (i) => [x1 + 0.04, m, cz + (i - (nz - 1) / 2) * 0.95], true); pane(nz, (i) => [x0 - 0.04, m, cz + (i - (nz - 1) / 2) * 0.95], true);
}
export type Tower = { at: R4; from: number; to: number; r: number; c: number; fins?: boolean; crown?: "dome" | "pad" | "spire" | "drum" };
export function tower(u: Kits, { at, from, to, r, c, fins, crown }: Tower, rnd: () => number) {
  const { k, lit } = u, [x0, x1, z0, z1] = at, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = Math.min(x1 - x0, z1 - z0);
  slab(k, at, from, to, r, c);
  for (let y = from + 0.9; y < to - 1.6; y += 2.5) { ribbon(u, at, y, 1.05, r, rnd); slab(k, grow(at, 0.14), y - 0.32, y - 0.12, r, shade(c, 1.14)); }
  if (fins) for (let x = x0 + r + 0.2; x <= x1 - r - 0.1; x += (x1 - x0 - 2 * r - 0.3) / 3) k.box(0.34, to - from + 0.7, 0.5, shade(c, 0.8), { at: [x, (from + to) / 2 + 0.35, z1 + 0.12] });
  slab(k, grow(at, 0.22), to - 0.35, to + 0.15, r, shade(c, 1.2)); slab(lit, grow(at, 0.25), to - 0.52, to - 0.4, r, 0xffd59a);
  if (crown === "dome") k.add(new THREE.SphereGeometry(w * 0.42, 22, 10, 0, 7, 0, 1.57), shade(BRONZE, 1.15), { at: [cx, to + 0.15, cz], scale: [1, 0.62, 1] }).bar([cx, to + w * 0.26, cz], [cx, to + w * 0.26 + 2.6, cz], 0.12, 0.03, STEEL, 6);
  if (crown === "spire") { slab(k, [cx - w * 0.28, cx + w * 0.28, cz - w * 0.28, cz + w * 0.28], to, to + 1.5, 0.5, shade(c, 0.85)); k.bar([cx, to + 1.4, cz], [cx, to + 6.5, cz], 0.32, 0.04, STEEL, 8); for (const y of [2.4, 3.4]) k.add(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 12), BRONZE, { at: [cx, to + y, cz] }); lit.add(new THREE.SphereGeometry(0.13, 8, 6), RED, { at: [cx, to + 6.5, cz] }); }
  if (crown === "pad") { k.add(new THREE.CylinderGeometry(w * 0.56, w * 0.4, 0.5, 26), shade(SLATE, 0.9), { at: [cx, to + 0.4, cz] }).add(new THREE.TorusGeometry(w * 0.4, 0.06, 5, 28), 0xe0a03c, { at: [cx, to + 0.67, cz], turn: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 12; i++) lit.box(0.16, 0.08, 0.16, AMBER, { at: [cx + Math.cos(i * 0.524) * w * 0.52, to + 0.68, cz + Math.sin(i * 0.524) * w * 0.52] }); }
  if (crown === "drum") { k.add(new THREE.CylinderGeometry(w * 0.3, w * 0.36, 1.4, 20), shade(c, 0.8), { at: [cx, to + 0.8, cz] }); lit.add(new THREE.CylinderGeometry(w * 0.345, w * 0.345, 0.16, 20), CYAN, { at: [cx, to + 0.9, cz] }); }
}

// Letters nobody here can read, on a 3 by 5 grid.
const GLYPHS = [0b111100101001111, 0b101101111001001, 0b111001010100111, 0b010111010010011, 0b100110101011001, 0b111101100110011, 0b001011101101100, 0b110010011010110, 0b101010111100100, 0b111000111001111];
export function glyph(k: Kit, n: number, x: number, y: number, z: number, d: number, c: number, side = false) { const g = GLYPHS[n % 10]; for (let i = 0; i < 15; i++) if (g & (1 << (14 - i))) { const a = ((i % 3) - 1) * d, b = (2 - Math.floor(i / 3)) * d; k.box(side ? 0.05 : d * 0.96, d * 0.96, side ? d * 0.96 : 0.05, c, { at: side ? [x, y + b, z - a] : [x + a, y + b, z] }); } }
/** Tall sign standing out from a wall on brackets, readable from both sides of the street. */
export function sign(u: Kits, x: number, y: number, z: number, n: number, c: number, seed: number, flat = false) {
  const { k, lit } = u, h = n * 0.86 + 0.4, w = 0.92, d = flat ? 0.26 : 0.3;
  k.add(box(w + 0.16, h + 0.16, d, 0.05), DARK, { at: [x, y, z] }); for (const s of [-1, 1]) k.bar([x, y + s * h * 0.32, z], [x, y + s * h * 0.32, z - 1], 0.06, 0.06, STEEL, 6);
  for (const s of [-1, 1]) { lit.box(0.07, h, 0.06, c, { at: [x + s * w * 0.5, y, z + d / 2 + 0.01] }); lit.box(0.06, 0.07, d + 0.02, c, { at: [x + w / 2 + 0.07, y + s * h * 0.5, z] }); }
  for (let i = 0; i < n; i++) glyph(lit, seed + i * 3, x, y + h / 2 - 0.62 - i * 0.86, z + d / 2 + 0.02, 0.13, c);
}

export type Store = Kind | "cantina" | "droids" | "noodles" | "holo";
type Shop = { kind: Store; name: string; w: number; c: number; glow: number; pole?: boolean };
const floorOf: Partial<Record<Store, number>> = { cantina: 0x5a3f38, droids: 0x6f7480, noodles: 0x7a4a38, holo: 0x4a4458 };

function inside(u: Kits, staff: Staff[], s: Shop, x0: number, x1: number, rnd: () => number) {
  const { room: r, lit } = u, x = (x0 + x1) / 2, w = x1 - x0, z0 = F - 4;
  if (s.kind === "cantina" || s.kind === "noodles") {
    const cant = s.kind === "cantina";
    r.add(new THREE.CylinderGeometry(1.45, 1.35, 1.02, 26), cant ? 0x6f7f8c : 0xa8482f, { at: [x, 0.55, z0 + 1.75], scale: [1.35, 1, 0.8] }).add(new THREE.CylinderGeometry(1.6, 1.6, 0.09, 26), 0xe9d2a8, { at: [x, 1.1, z0 + 1.75], scale: [1.35, 1, 0.82] });
    lit.add(new THREE.CylinderGeometry(1.5, 1.5, 0.07, 26, 1, true), s.glow, { at: [x, 0.86, z0 + 1.75], scale: [1.36, 1, 0.84] }); r.add(new THREE.CylinderGeometry(0.5, 0.6, 2.1, 14), 0x8a8f9a, { at: [x, 1.9, z0 + 1.5] });
    for (let i = 0; i < 9; i++) { const a = i * 0.7; lit.add(new THREE.CylinderGeometry(0.075, 0.075, 0.34, 8), [0xff8a4a, 0x6fe0d0, 0xffd36a, 0x9fe070][i % 4], { at: [x + Math.cos(a) * 0.62, 1.5 + (i % 2) * 0.5, z0 + 1.5 + Math.sin(a) * 0.6] }); }
    for (let i = 0; i < 4; i++) { const px = x - 1.7 + i * 1.13; r.bar([px, 0, F - 0.7], [px, 0.62, F - 0.7], 0.05, 0.05, STEEL, 6).add(new THREE.CylinderGeometry(0.24, 0.2, 0.12, 12), cant ? 0xc8553a : 0xe0a03c, { at: [px, 0.68, F - 0.7] }); if (!cant) r.add(new THREE.CylinderGeometry(0.17, 0.1, 0.13, 12), 0xf0e2c8, { at: [px, 1.21, F - 1.2] }); }
    staff.push([0x3f5a5f, x + 0.2, z0 + 0.75, 0], [0x8a6a4a, x - 1.7, F - 0.85, Math.PI]);
  } else if (s.kind === "droids") {
    for (let y = 0; y < 3; y++) { r.box(w - 0.6, 0.06, 0.5, STEEL, { at: [x, 0.8 + y * 0.75, z0 + 0.35] }); for (let i = 0; i < Math.floor((w - 1) / 0.6); i++) { const px = x0 + 0.7 + i * 0.6, c = [0xd9a83c, 0x3f6fa0, 0xc8c4bc, 0xb8523a, 0x4a4650][(i * 3 + y) % 5]; if ((i + y) % 3 === 0) r.add(new THREE.SphereGeometry(0.2, 12, 6, 0, 7, 0, 1.6), c, { at: [px, 0.84 + y * 0.75, z0 + 0.35] }); else if ((i + y) % 3 === 1) r.bar([px - 0.1, 0.84 + y * 0.75, z0 + 0.35], [px + 0.1, 1.3 + y * 0.75, z0 + 0.35], 0.06, 0.05, c, 7); else r.add(box(0.34, 0.36, 0.3, 0.04), c, { at: [px, 1.02 + y * 0.75, z0 + 0.35] }); } }
    astromech(r, lit, x0 + 1.0, F - 1.0, 0.3, 0x3f6fd0); astromech(r, lit, x0 + 2.0, F - 1.3, 0.1, 0xd9583c); astromech(r, lit, x0 + 3.0, F - 0.9, -0.2, 0x4f9a5a);
  } else if (s.kind === "holo") {
    r.add(new THREE.CylinderGeometry(1.3, 1.5, 0.5, 26), DARK, { at: [x, 0.28, F - 2] }); lit.add(new THREE.CylinderGeometry(1.32, 1.32, 0.06, 26), CYAN, { at: [x, 0.55, F - 2] });
    // A blue figure standing in the projector.
    lit.add(new THREE.SphereGeometry(0.75, 16, 12), 0x57b6e8, { at: [x, 1.65, F - 2] }).add(new THREE.TorusGeometry(1.1, 0.04, 5, 30), 0xbdf2ff, { at: [x, 1.65, F - 2], turn: [1.2, 0.3, 0] }); for (let i = 0; i < 6; i++) r.box(0.8, 1.3, 0.05, [0xc8553a, 0x3f6f8a, 0xe0a03c][i % 3], { at: [x0 + 0.9 + i * ((w - 1.8) / 5), 1.8, z0 + 0.1] });
  } else fill(u, staff, s.kind, x0, x1, z0, rnd);
}

/** One city block: a row of glass shopfronts under a glowing canopy, with setback towers above. */
export function cityBlock(all: Kits, pools: Pool[], staff: Staff[], o: { x0: number; back: number; front: number; c: number; shops: Shop[]; towers: Tower[]; podium: number; signs?: [number, number, number, number][] }, seed: number) {
  const u = kits(), { k, lit, room, glass } = u, rnd = seeded(seed), crew: Staff[] = [], end = 1.5, x1 = o.x0 + end * 2 + o.shops.reduce((n, s) => n + s.w, 0), back = o.back - o.front + F, z0 = F - 4;
  slab(k, [o.x0, x1, back, z0 + 0.05], 0, o.podium, 1.6, o.c); ribbon(u, [o.x0 - 0.01, x1 + 0.01, back - 0.01, z0], 1.1, 1.3, 1.6, rnd, 0.5);
  // Rounded ends either side of the shops.
  for (const [a, b] of [[o.x0, o.x0 + end], [x1 - end, x1]]) { slab(k, [a, b, z0 - 1.4, F], 0, 3.4, 0.74, o.c); slab(k, grow([a, b, z0 - 1.4, F], 0.06), 0, 0.4, 0.74, shade(o.c, 0.6)); for (const y of [1.2, 1.5, 1.8]) slab(lit, grow([a, b, z0 - 1.4, F], 0.03), y, y + 0.07, 0.74, y === 1.5 ? CREAM : AMBER); }
  // Stepped canopy with rings of light, as on the old clone bars.
  const top = [o.x0, x1, back, F] as R4;
  slab(k, grow(top, 0.75), 3.3, 3.6, 2.2, shade(o.c, 1.12)); slab(lit, grow(top, 0.79), 3.4, 3.5, 2.2, CREAM); slab(k, grow(top, 0.3), 3.6, 4.7, 2, shade(o.c, 0.72)); slab(k, grow(top, 0.5), 4.7, 4.95, 2.1, shade(o.c, 1.12)); if (o.podium > 5) slab(k, top, 4.9, o.podium, 1.9, o.c);
  if (o.podium > 7) ribbon(u, top, 5.7, 1.1, 1.9, rnd, 0.7);
  let x = o.x0 + end;
  for (const [i, s] of o.shops.entries()) {
    const a = x, b = x + s.w, m = (a + b) / 2, door = i % 2 ? a + 1.05 : b - 1.05, wa = i % 2 ? a + 1.9 : a + 0.3, wb = i % 2 ? b - 0.3 : b - 1.9; x = b;
    room.box(s.w, 0.06, 4, floorOf[s.kind] ?? 0xb08a62, { at: [m, 0.05, F - 2] }).box(s.w, 3.2, 0.1, [0xe6cfa8, 0xcdbba8, 0xbfc8c0][i % 3], { at: [m, 1.65, z0 + 0.02] }).box(0.12, 3.3, 4, 0xcdb394, { at: [a + 0.06, 1.65, F - 2] }).box(0.12, 3.3, 4, 0xcdb394, { at: [b - 0.06, 1.65, F - 2] }).box(s.w, 0.05, 4, 0xe8d6b8, { at: [m, 3.27, F - 2] });
    for (let j = 0; j < 3; j++) lit.box(s.w * 0.22, 0.04, 0.5, 0xfff0d0, { at: [a + s.w * (0.2 + j * 0.3), 3.23, F - 1.6] });
    inside(u, crew, s, a + 0.2, b - 0.2, rnd);
    pools.push([m, o.front + 0.3, s.w + 1.4, 4.6, 0xffb060, 0.42], [m, o.front + 0.3, s.w, 2.6, s.glow, 0.22]);
    // Glass between bronze posts, over a low sill.
    for (const p of [a, b]) k.add(new THREE.CylinderGeometry(0.24, 0.28, 3.4, 14), s.c, { at: [p, 1.7, F] }).add(new THREE.CylinderGeometry(0.34, 0.36, 0.3, 14), shade(s.c, 0.6), { at: [p, 0.15, F] });
    k.add(box(wb - wa, 0.42, 0.3, 0.06), s.c, { at: [(wa + wb) / 2, 0.21, F] }).box(wb - wa, 0.06, 0.4, shade(s.c, 1.3), { at: [(wa + wb) / 2, 0.44, F] }); lit.box(wb - wa - 0.2, 0.06, 0.05, s.glow, { at: [(wa + wb) / 2, 0.24, F + 0.16] });
    const n = Math.max(2, Math.round((wb - wa) / 1.6)); for (let j = 0; j <= n; j++) k.box(0.07, 2.5, 0.12, DARK, { at: [wa + ((wb - wa) * j) / n, 1.7, F] }); k.box(wb - wa, 0.08, 0.14, DARK, { at: [(wa + wb) / 2, 2.72, F] });
    glass.box(wb - wa, 2.4, 0.02, 0xbfe6ee, { at: [(wa + wb) / 2, 1.6, F] }); for (let j = 0; j < n; j++) glass.box(0.18, 1.8, 0.02, 0xffffff, { at: [wa + ((wb - wa) * (j + 0.35)) / n, 1.55, F + 0.02], turn: [0, 0, -0.5] });
    // Round-topped doorway outlined in light.
    lit.add(new THREE.TorusGeometry(0.74, 0.045, 5, 18, Math.PI), s.glow, { at: [door, 1.95, F + 0.12] }).box(0.09, 1.95, 0.06, s.glow, { at: [door - 0.74, 0.98, F + 0.12] }).box(0.09, 1.95, 0.06, s.glow, { at: [door + 0.74, 0.98, F + 0.12] }); k.add(new THREE.RingGeometry(0.74, 1.05, 18, 1, 0, Math.PI), s.c, { at: [door, 1.95, F + 0.1] }).box(0.2, 2, 0.14, s.c, { at: [door - 0.9, 1, F] }).box(0.2, 2, 0.14, s.c, { at: [door + 0.9, 1, F] }).box(1.5, 0.03, 0.8, 0x4a4652, { at: [door, 0.06, F + 0.5] });
    // Name you can read, with the local script under it.
    const tall = s.name.includes("\n"), dot = Math.min(tall ? 0.088 : 0.1, (s.w - 1.1) / dotsWide(s.name));
    // A longer name takes two lines on a bigger board, and leaves the script out.
    if (tall) { const h = dotsTall(s.name) * dot + 0.24; k.add(box(s.w - 0.5, h, 0.24, 0.08), DARK, { at: [m, 3.62 + h / 2, F + 0.52] }); letters(lit, s.name, m, 3.62 + h / 2, F + 0.66, dot, s.glow); }
    else { k.add(box(s.w - 0.5, 1.0, 0.2, 0.08), DARK, { at: [m, 4.16, F + 0.36] }); letters(lit, s.name, m, 4.26, F + 0.48, dot, s.glow); }
    // A barber's pole beside the door.
    if (s.pole) { const px = i % 2 ? wa : wb, pz = F + 0.42; k.bar([px, 1.1, pz], [px, 1.28, pz], 0.17, 0.17, STEEL, 12).bar([px, 2.52, pz], [px, 2.7, pz], 0.17, 0.17, STEEL, 12).box(0.1, 0.1, 0.4, STEEL, { at: [px, 1.2, F + 0.2] }).box(0.1, 0.1, 0.4, STEEL, { at: [px, 2.6, F + 0.2] }); for (let j = 0; j < 9; j++) lit.add(new THREE.CylinderGeometry(0.13, 0.13, 1.24 / 9, 12), [0xe8402e, 0xfff4e4, 0x3f78d8][j % 3], { at: [px, 1.28 + (j + 0.5) * (1.24 / 9), pz] }); }
    if (!tall) for (let j = 0; j < Math.floor(s.w / 0.5) - 2; j++) glyph(lit, j * 3 + i * 2 + seed, a + 0.75 + j * 0.5, 3.76, F + 0.47, 0.045, 0xd9c49a);
  }
  for (const t of o.towers) tower(u, { ...t, at: [t.at[0], t.at[1], t.at[2] - o.front + F, t.at[3] - o.front + F] }, rnd);
  for (const [sx, sy, n, c] of o.signs ?? []) sign(u, sx, sy, F + 1.35, n, c, seed + Math.round(sx));
  // Pipes, vents and a hatch on the podium roof.
  for (let i = 0; i < 4; i++) { const px = o.x0 + 2 + rnd() * (x1 - o.x0 - 4); k.add(box(1.1, 0.5, 0.9, 0.08), shade(SLATE, 0.8), { at: [px, o.podium + 0.25, F - 1.4] }); }
  settle(all, u, [0, 0, o.front - F]); for (const [t, a, z, f] of crew) staff.push([t, a, z + o.front - F, f]);
}

/** Bad Luck Bar: a drum-shaped night spot with its name stacked up over a ringed bar front. */
export function drumBar(all: Kits, px: number, pz: number) {
  const x = 0, z = 0, u = kits(), { k, lit } = u, cyl = (kit: Kit, r: number, y0: number, y1: number, c: number, r2 = r, open = false) => kit.add(new THREE.CylinderGeometry(r2, r, y1 - y0, 28, 1, open), c, { at: [x, (y0 + y1) / 2, z] });
  cyl(k, 4.5, 0, 0.35, shade(SLATE, 0.6)); cyl(k, 3.9, 0.3, 3, 0x4a4556); cyl(k, 5, 3, 3.35, BRONZE); cyl(k, 4.6, 3.35, 3.7, DARK); cyl(k, 4.8, 3.7, 4.05, BRONZE, 4.6); cyl(k, 3.7, 4, 8.2, 0x5a4a58); cyl(k, 4.1, 8.2, 8.6, BRONZE); cyl(k, 3.2, 8.6, 9.3, SLATE, 2.4);
  for (const [r, y, c] of [[5.04, 3.14, AMBER], [4.66, 3.46, RED], [4.74, 3.86, AMBER], [4.14, 8.36, ORANGE], [3.95, 0.7, ORANGE], [3.95, 2.7, ORANGE]] as const) cyl(lit, r, y, y + 0.12, c, r, true);
  lit.add(new THREE.CylinderGeometry(3.8, 3.8, 3.4, 26, 1, true, -0.95, 1.9), 0xf0602a, { at: [x, 6.15, z] }); for (let i = 0; i < 9; i++) lit.add(new THREE.CylinderGeometry(3.83, 3.83, 0.07, 18, 1, true, -0.95, 1.9), 0xff9a4a, { at: [x, 4.6 + i * 0.38, z] });
  k.add(box(3.7, 3.7, 0.3, 0.12), DARK, { at: [x, 6.15, z + 3.9] }); for (const s of [-1, 1]) lit.box(3.4, 0.08, 0.05, RED, { at: [x, 6.15 + s * 1.68, z + 4.07] }).box(0.08, 3.4, 0.05, RED, { at: [x + s * 1.68, 6.15, z + 4.07] });
  letters(lit, "BAD\nLUCK\nBAR", x, 6.15, z + 4.08, 0.118, 0xffe98a);
  for (let i = -3; i <= 3; i++) if (i) { const a = i * 0.3; lit.add(box(0.8, 1.5, 0.06, 0.03), i % 2 ? 0xffb765 : 0xffd59a, { at: [x + Math.sin(a) * 3.93, 1.7, z + Math.cos(a) * 3.93], turn: [0, a, 0] }); k.add(box(0.1, 2.3, 0.2, 0.03), BRONZE, { at: [x + Math.sin(a + 0.15) * 3.98, 1.6, z + Math.cos(a + 0.15) * 3.98], turn: [0, a + 0.15, 0] }); }
  k.box(1.5, 2.3, 0.2, DARK, { at: [x, 1.3, z + 3.85] }); lit.box(1.2, 2.05, 0.06, 0xffc070, { at: [x, 1.25, z + 3.97] }); k.box(0.08, 2.05, 0.08, DARK, { at: [x, 1.25, z + 4] }); settle(all, u, [px, 0, pz], 0.62);
}
/** Golda's: a streamlined metal diner. */
export function diner({ k, lit }: Kits, x: number, z: number) {
  const at = (w: number, d: number): R4 => [x - w, x + w, z - d, z + d];
  slab(k, at(5.2, 2.5), 0, 0.4, 2.4, shade(SLATE, 0.6)); slab(k, at(5, 2.3), 0.4, 1.3, 2.2, 0xb8563c); slab(k, at(5.04, 2.34), 0.75, 0.9, 2.2, 0xe9dcc4); slab(lit, at(4.95, 2.25), 1.3, 2.4, 2.2, 0xffc878); slab(k, at(5.15, 2.45), 2.4, 2.75, 2.3, STEEL); slab(lit, at(5.19, 2.49), 2.5, 2.6, 2.3, CYAN); slab(k, at(4.7, 2.0), 2.75, 3.25, 1.9, 0xb8563c); slab(k, at(3.4, 1.2), 3.25, 3.6, 1.1, STEEL);
  for (let i = -4; i <= 4; i++) k.box(0.12, 1.12, 0.14, STEEL, { at: [x + i * 0.72, 1.85, z + 2.27] }); k.box(1.1, 2.1, 0.2, DARK, { at: [x + 1.1, 1.35, z + 2.3] }); lit.box(0.8, 1.8, 0.06, 0xffe2b0, { at: [x + 1.1, 1.3, z + 2.42] });
  k.add(box(5.6, 2.2, 0.3, 0.08), DARK, { at: [x - 0.6, 4.85, z + 1.1] }).bar([x - 2, 3.2, z + 1.1], [x - 2, 3.9, z + 1.1], 0.07, 0.07, STEEL).bar([x + 0.8, 3.2, z + 1.1], [x + 0.8, 3.9, z + 1.1], 0.07, 0.07, STEEL); letters(lit, "GOLDA'S\nDINER", x - 0.6, 4.85, z + 1.28, 0.118, 0xffd890);
  for (const p of [-3.4, 3]) k.bar([x + p, 2.7, z - 1], [x + p, 4.4, z - 1], 0.26, 0.2, STEEL, 10);
}

/** Covered footbridge between two buildings. */
export function skybridge(k: Kit, lit: Kit, a: number, b: number, y: number, z: number, along: "x" | "z", open = false) {
  const l = b - a, m = (a + b) / 2, P = (w: number, h: number, d: number, c: number, dy: number, dz: number, kit = k) => kit.box(along === "x" ? w : d, h, along === "x" ? d : w, c, { at: along === "x" ? [m, y + dy, z + dz] : [z + dz, y + dy, m] });
  P(l, 0.35, 2.6, SAND, 0, 0); if (!open) P(l, 0.3, 2.8, shade(SAND, 0.8), 2.35, 0); for (const s of [-1, 1]) { P(l, 0.1, 0.06, 0xffd59a, 0.0, s * 1.33, lit); P(l, open ? 0.5 : 0.75, 0.12, BRONZE, open ? 0.42 : 0.5, s * 1.22); if (open) P(l, 0.08, 0.16, STEEL, 1.05, s * 1.22); else P(l, 1.2, 0.06, 0xffcf8a, 1.55, s * 1.1, lit); for (let i = 0; i <= Math.floor(l / 1.2); i++) { const t = a + (i + 0.3) * 1.2; if (t < b) k.box(0.16, open ? 0.9 : 2.2, 0.16, DARK, { at: along === "x" ? [t, y + (open ? 0.6 : 1.2), z + s * 1.24] : [z + s * 1.24, y + (open ? 0.6 : 1.2), t] }); } }
}
