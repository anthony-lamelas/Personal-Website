import * as THREE from "three";
import { glyph, sign, slab, type R4 } from "../blocks";
import { dotsTall, dotsWide, letters } from "../letters";
import { LEAF, box, puff } from "../parts";
import type { Kits } from "../stores";
import { Kit, canvasTexture, drawnOnce, seeded } from "../toon";
import { BOARD, CABINETS, DELI_BAR, GREEN_BAR, PIT, PIZZA, BIG, ROOMS, SHELVES, STREET, TABLES, TAPS, WRECK, type Room } from "./plan";

export const PINK = 0xff5aa8, GREEN = 0x5af08a, AMBER = 0xffa83c, CYAN = 0x62e6f2, RED = 0xff5a3c, VIOLET = 0xb46aff, WARM = 0xffd9a0;
const DARK = 0x1f1c22, STEEL = 0x7d8488, RUST = 0x7a4a34, WOOD = 0x5a3c2c;
/** A pool of coloured light on the ground: x, z, width, depth, colour, strength. */
export type Pool = [number, number, number, number, number, number];
export type Build = { u: Kits; pools: Pool[]; scene: THREE.Scene; /** Lights on their way out, in groups that stutter together. */ bad: Kit[] };
const H = 3.5;

/** A floor drawn at 24 dots a metre. */
export function ground(scene: THREE.Scene, { x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }, y: number, material: (map: THREE.Texture) => THREE.Material, draw: (c: CanvasRenderingContext2D, w: number, d: number, s: number) => void) {
  const s = 24, w = (x1 - x0) * s, d = (z1 - z0) * s, m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2), material(drawnOnce(canvasTexture(w, d, (c) => draw(c, w, d, s)))));
  m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
  m.receiveShadow = true;
  scene.add(m);
}

/** A run of strip light that hasn't been looked after: some tubes work, some stutter and some are dead. */
function strip({ u: { k, lit }, bad }: Build, from: [number, number, number], along: "x" | "z", long: number, c: number, seed: number) {
  const rnd = seeded(seed), n = Math.max(1, Math.round(long / 1.15)), l = long / n;
  for (let i = 0; i < n; i++) {
    const r = rnd(), to = r < 0.46 ? lit : r < 0.62 ? bad[i % bad.length] : k, at: [number, number, number] = [...from], d = (i + 0.5) * l, tilt = r > 0.9 ? 0.14 : 0;
    at[along === "x" ? 0 : 2] += d;
    to.box(along === "x" ? l - 0.1 : 0.05, 0.05, along === "x" ? 0.05 : l - 0.1, to === k ? 0x3a3a3c : c, { at, turn: along === "x" ? [0, 0, tilt] : [tilt, 0, 0] });
  }
}

/** Two full walls at the back, two low ones towards the camera, and a doorway with a lit frame. */
function room(build: Build, r: Room, wall: number, trim: number, frame = true) {
  const { u: { k, lit } } = build, { x0, x1, z0, z1, door, half } = r, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2, low = 0.95;
  k.box(x1 - x0, H, 0.3, wall, { at: [xm, H / 2, z0 + 0.1] }).box(0.3, H, z1 - z0, wall, { at: [x0 + 0.1, H / 2, zm] }).box(0.3, low, z1 - z0, wall, { at: [x1 - 0.05, low / 2, zm] });
  for (const [a, b] of [[x0, door - half], [door + half, x1]]) { k.box(b - a, low, 0.3, wall, { at: [(a + b) / 2, low / 2, z1] }).box(b - a, 0.08, 0.38, STEEL, { at: [(a + b) / 2, low, z1] }); strip(build, [a + 0.1, 0.8, z1 + 0.17], "x", b - a - 0.2, trim, Math.round(a * 7 + 400)); }
  k.box(0.38, 0.08, z1 - z0, STEEL, { at: [x1 - 0.05, low, zm] }).box(x1 - x0 + 0.2, 0.16, 0.44, STEEL, { at: [xm, H, z0 + 0.1] }).box(0.44, 0.16, z1 - z0, STEEL, { at: [x0 + 0.1, H, zm] });
  strip(build, [x0 + 0.3, H - 0.35, z0 + 0.28], "x", x1 - x0 - 0.6, trim, Math.round(x0 * 3 + 200)); strip(build, [x0 + 0.28, H - 0.35, z0 + 0.3], "z", z1 - z0 - 0.6, trim, Math.round(x0 * 5 + 300));
  if (!frame) return;
  for (const s of [-1, 1]) { k.box(0.2, 2.5, 0.36, DARK, { at: [door + s * (half + 0.1), 1.25, z1] }); lit.box(0.06, 2.4, 0.05, trim, { at: [door + s * (half + 0.02), 1.2, z1 + 0.19] }); }
  k.box(half * 2 + 0.4, 0.2, 0.36, DARK, { at: [door, 2.55, z1] }); lit.box(half * 2, 0.06, 0.05, trim, { at: [door, 2.44, z1 + 0.19] });
}

/** A name in lights over the front, on two posts. */
function marquee({ u: { k, lit }, bad }: Build, text: string, x: number, y: number, z: number, dot: number, c: number, rim = c, board = DARK, sick = "") {
  const lines = text.split("\n"), w = dotsWide(text) * dot + 0.7, h = dotsTall(text) * dot + 0.5;
  k.add(box(w, h, 0.22, 0.05), board, { at: [x, y, z] });
  for (const s of [-1, 1]) { k.box(0.1, y - h / 2, 0.1, STEEL, { at: [x + s * (w / 2 - 0.2), (y - h / 2) / 2, z - 0.02] }); lit.box(w - 0.1, 0.05, 0.05, rim, { at: [x, y + s * (h / 2 - 0.05), z + 0.13] }).box(0.05, h - 0.1, 0.05, rim, { at: [x + s * (w / 2 - 0.05), y, z + 0.13] }); }
  // `sick` marks letters that stutter (~) or have gone out (x).
  let n = 0;
  lines.forEach((line, row) => { for (const [i, ch] of [...line].entries()) { const s = sick[n], to = s === "x" ? k : s === "~" ? bad[n % bad.length] : lit; n++; letters(to, ch, x + (i * 6 + 2.5 - (line.length * 6 - 1) / 2) * dot, y + ((lines.length - 1) / 2 - row) * 9 * dot, z + 0.14, dot, s === "x" ? 0x8a8288 : c); } });
}
/** Runs of thick strokes, for signs that are pictures. */
const strokes = (k: Kit, pts: [number, number][], z: number, r: number, c: number, side = false) => { for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]].map(([p, q]): [number, number, number] => (side ? [z, q, -p] : [p, q, z])); k.bar(a, b, r, r, c, 5); } };

function cabinet({ u: { k, lit } }: Build, x: number, z: number, turned: number, c: number, glowing: number, seed: number) {
  const q = new Kit(), l = new Kit();
  q.box(0.84, 0.95, 0.8, c, { at: [0, 0.48, -0.05] }).box(0.84, 1.1, 0.42, c, { at: [0, 1.4, -0.24] }).box(0.88, 0.32, 0.62, DARK, { at: [0, 2.06, -0.12] }).box(0.84, 0.08, 0.5, DARK, { at: [0, 0.98, 0.18], turn: [0.24, 0, 0] });
  for (const s of [-1, 1]) q.box(0.05, 1.3, 0.62, DARK, { at: [s * 0.43, 1.42, -0.12] }); q.box(0.5, 0.5, 0.02, DARK, { at: [0, 0.48, 0.36] });
  l.box(0.74, 0.2, 0.03, glowing, { at: [0, 2.06, 0.2] }); for (let i = 0; i < 3; i++) glyph(l, seed + i * 3, -0.22 + i * 0.22, 2.06, 0.215, 0.034, DARK);
  l.add(new THREE.SphereGeometry(0.05, 7, 5), RED, { at: [-0.22, 1.12, 0.26] }).box(0.07, 0.04, 0.07, WARM, { at: [0.1, 1.03, 0.27] }).box(0.07, 0.04, 0.07, CYAN, { at: [0.25, 1.03, 0.27] }).box(0.1, 0.05, 0.02, AMBER, { at: [0, 0.62, 0.37] });
  k.take(q, { at: [x, 0, z], turn: [0, turned * Math.PI / 2, 0] }); lit.take(l, { at: [x, 0, z], turn: [0, turned * Math.PI / 2, 0] });
}

export function wonderville(b: Build) {
  const { u: { k, lit }, pools, scene } = b, r = ROOMS.arcade, rnd = seeded(5);
  ground(scene, { ...r, z1: r.z1 + 0.1 }, 0.02, (map) => new THREE.MeshToonMaterial({ map }), (c, w, d, s) => { for (let y = 0; y < d; y += 7) for (let x = -rnd() * 60; x < w; x += 58) { c.fillStyle = ["#3a2a36", "#41303a", "#34263a", "#3d2c33"][Math.floor(rnd() * 4)]; c.fillRect(x, y, 57, 6); } c.fillStyle = "rgba(180,106,255,.18)"; c.beginPath(); c.arc(8 * s, 6.5 * s, 3 * s, 0, 7); c.fill(); });
  room(b, r, 0x231d2a, VIOLET);
  // A neon joystick on the back wall, and the name out front.
  strokes(lit, [[-4.6, 1.75], [-2, 1.75], [-2, 2.2], [-4.6, 2.2], [-4.6, 1.75]], r.z0 + 0.42, 0.07, VIOLET); strokes(lit, [[-3.6, 2.2], [-3.35, 3]], r.z0 + 0.42, 0.07, 0xffffff);
  lit.add(new THREE.SphereGeometry(0.2, 10, 7), RED, { at: [-3.32, 3.08, r.z0 + 0.42] }).add(new THREE.SphereGeometry(0.1, 8, 6), AMBER, { at: [-2.7, 2.3, r.z0 + 0.42] }).add(new THREE.SphereGeometry(0.1, 8, 6), CYAN, { at: [-2.35, 2.3, r.z0 + 0.42] });
  marquee(b, "WONDERVILLE", -6.9, 3.55, 0.16, 0.098, 0xffffff, VIOLET, DARK, "   ~     ~ ");
  // Bar along the back, with bottles, taps and stools.
  const { x0, x1, z0, z1 } = TAPS, xm = (x0 + x1) / 2;
  k.add(box(x1 - x0, 1.05, z1 - z0, 0.04), 0x3a2a44, { at: [xm, 0.53, (z0 + z1) / 2] }).add(box(x1 - x0 + 0.2, 0.08, z1 - z0 + 0.2, 0.03), WOOD, { at: [xm, 1.09, (z0 + z1) / 2] }); lit.box(x1 - x0 - 0.2, 0.06, 0.05, PINK, { at: [xm, 0.86, z1 + 0.03] });
  for (let y = 0; y < 3; y++) { k.box(x1 - x0, 0.06, 0.34, WOOD, { at: [xm, 1.4 + y * 0.55, r.z0 + 0.42] }); for (let i = 0; i < 16; i++) lit.add(new THREE.CylinderGeometry(0.05, 0.06, 0.26 + (i % 3) * 0.05, 6), [0x9a5ad0, 0xd98a3c, 0x4fa88a, 0xd05a7a][(i * 3 + y) % 4], { at: [x0 + 0.25 + i * 0.33, 1.57 + y * 0.55, r.z0 + 0.42] }); }
  for (let i = 0; i < 4; i++) k.bar([x0 + 0.7 + i * 1.3, 0, z1 + 0.62], [x0 + 0.7 + i * 1.3, 0.68, z1 + 0.62], 0.05, 0.05, STEEL, 6).add(new THREE.CylinderGeometry(0.22, 0.2, 0.09, 12), 0x8a3f6a, { at: [x0 + 0.7 + i * 1.3, 0.72, z1 + 0.62] });
  for (let i = 0; i < 3; i++) k.bar([x0 + 2 + i * 0.22, 1.1, -9.6], [x0 + 2 + i * 0.22, 1.5, -9.6], 0.03, 0.03, 0xd0a040, 5);
  CABINETS.forEach((c, i) => cabinet(b, c.x, c.z, c.turn, c.c, c.lit, i * 2));
  // Scrap Rush: two wide cabinets joined at a slight angle, one for each crew.
  for (const s of [-1, 1]) {
    const q = new Kit(), l = new Kit(), ink = s < 0 ? 0xc8703a : 0x2f9f98, glowing = s < 0 ? 0xffb070 : 0x6ff0dc;
    q.box(2.2, 0.95, 1, ink, { at: [0, 0.48, 0] }).box(2.2, 1.5, 0.5, ink, { at: [0, 1.6, -0.25] }).box(2.26, 0.5, 0.78, DARK, { at: [0, 2.55, -0.1] }).box(2.2, 0.1, 0.62, DARK, { at: [0, 1, 0.3], turn: [0.2, 0, 0] }).box(0.08, 1.5, 0.8, DARK, { at: [-1.1, 1.6, -0.1] }).box(0.08, 1.5, 0.8, DARK, { at: [1.1, 1.6, -0.1] });
    l.box(2.1, 0.38, 0.03, glowing, { at: [0, 2.55, 0.3] }).box(2, 0.05, 0.05, glowing, { at: [0, 0.1, 0.52] }); letters(l, "SCRAP RUSH", 0, 2.55, 0.32, 0.034, DARK);
    for (let i = 0; i < 5; i++) { l.add(new THREE.SphereGeometry(0.05, 7, 5), i === 2 ? 0xffffff : glowing, { at: [-0.84 + i * 0.42, 1.17, 0.4] }); l.box(0.06, 0.04, 0.06, WARM, { at: [-0.7 + i * 0.42, 1.05, 0.46] }); }
    for (let i = 0; i < 3; i++) q.add(new THREE.CylinderGeometry(0.26, 0.26, 0.03, 6), i % 2 ? DARK : glowing, { at: [-0.6 + i * 0.6, 0.5, 0.51], turn: [Math.PI / 2, 0, 0] });
    const place = { at: [BIG.x + s * 1.16, 0, BIG.z] as [number, number, number], turn: [0, -s * 0.12, 0] as [number, number, number] };
    k.take(q, place); lit.take(l, place);
  }
  for (const t of TABLES) { k.bar([t.x, 0, t.z], [t.x, 0.95, t.z], 0.06, 0.06, STEEL, 6).add(new THREE.CylinderGeometry(0.46, 0.46, 0.06, 16), WOOD, { at: [t.x, 0.98, t.z] }); lit.add(new THREE.CylinderGeometry(0.05, 0.04, 0.16, 7), AMBER, { at: [t.x + 0.14, 1.09, t.z] }).add(new THREE.CylinderGeometry(0.05, 0.04, 0.16, 7), PINK, { at: [t.x - 0.16, 1.09, t.z + 0.1] }); }
  for (let i = 0; i < 6; i++) { k.box(0.03, 0.62, 0.46, [0xd9583c, 0xe9b04a, 0x3f8f8d, 0xc05ae0, 0xf0e2c8, 0x4f9fb8][i], { at: [r.x0 + 0.28, 2.05 + (i % 2) * 0.62, -8.6 + Math.floor(i / 2) * 2.6] }); }
  pools.push([-3.2, -6, 13, 10, VIOLET, 0.26], [BIG.x, -9.6, 5.6, 2.6, 0x7a9aff, 0.4], [-9.4, -5.6, 2.6, 8, PINK, 0.26], [xm, -8, 6, 2.6, PINK, 0.28], [-3.2, 1.6, 9, 3.6, VIOLET, 0.34]);
}

export function dispensary(b: Build) {
  const { u: { k, lit }, pools, scene } = b, r = ROOMS.green, rnd = seeded(8), xm = (r.x0 + r.x1) / 2;
  ground(scene, { ...r, z1: r.z1 + 0.1 }, 0.02, (map) => new THREE.MeshToonMaterial({ map }), (c, w, d) => { for (let x = 0; x < w; x += 9) { c.fillStyle = ["#6e5a40", "#786246", "#644f38"][Math.floor(rnd() * 3)]; c.fillRect(x, 0, 8, d); } });
  room(b, r, 0x33443a, GREEN);
  marquee(b, "JUNGLE HAZE", 32.4, 3.5, 0.16, 0.085, 0xeafff0, GREEN, 0x1c2a22, " ~       ~ ");
  // The green cross everyone looks for.
  k.box(0.1, 0.1, 0.9, STEEL, { at: [28.6, 4.9, 0.3] }).add(box(1.7, 1.7, 0.2, 0.08), DARK, { at: [28.6, 4.9, 0.75] }); lit.box(1.3, 0.42, 0.06, GREEN, { at: [28.6, 4.9, 0.88] }).box(0.42, 1.3, 0.06, GREEN, { at: [28.6, 4.9, 0.88] }); k.box(0.12, 4.1, 0.12, STEEL, { at: [28.6, 2.05, 0.66] });
  // Jars, floor to ceiling.
  k.box(6, 2.6, 0.08, 0x5a3c2c, { at: [32.2, 1.6, r.z0 + 0.3] });
  for (let y = 0; y < 4; y++) { k.box(6, 0.06, 0.4, 0x8a6242, { at: [32.2, 0.5 + y * 0.64, r.z0 + 0.5] }); for (let i = 0; i < 13; i++) { const x = 29.45 + i * 0.46; lit.add(new THREE.CylinderGeometry(0.13, 0.13, 0.3, 8), [0x4fae5a, 0x7ac85a, 0x9a7ad0, 0x5ac8a0][(i + y * 2) % 4], { at: [x, 0.69 + y * 0.64, r.z0 + 0.5] }); k.add(new THREE.CylinderGeometry(0.14, 0.14, 0.07, 8), 0xd8d2c4, { at: [x, 0.87 + y * 0.64, r.z0 + 0.5] }); } }
  const { x0, x1, z0, z1 } = GREEN_BAR, bx = (x0 + x1) / 2, bz = (z0 + z1) / 2;
  k.add(box(x1 - x0, 1, z1 - z0, 0.04), 0x8a6242, { at: [bx, 0.5, bz] }).add(box(x1 - x0 + 0.16, 0.07, z1 - z0 + 0.16, 0.02), 0xe6dcc4, { at: [bx, 1.03, bz] }).box(0.5, 0.36, 0.3, DARK, { at: [x1 - 0.6, 1.24, bz] }); lit.box(x1 - x0 - 0.2, 0.42, 0.04, 0x8af0a0, { at: [bx, 0.55, z1 + 0.02] }).box(0.4, 0.22, 0.02, CYAN, { at: [x1 - 0.6, 1.27, bz + 0.16] });
  for (let i = 0; i < 6; i++) k.add(puff(0.09), LEAF[i % 4], { at: [x0 + 0.5 + i * 0.36, 0.62, z1 + 0.05] });
  // Plants under a grow light by the right-hand wall.
  for (let i = 0; i < 3; i++) { const z = -7.6 + i * 1.7, x = 36.6; k.add(new THREE.CylinderGeometry(0.3, 0.22, 0.4, 10), 0xb5653f, { at: [x, 0.2, z] }).bar([x, 0.4, z], [x, 1.5, z], 0.04, 0.02, LEAF[3], 5); for (let j = 0; j < 12; j++) { const a = j * 2.4, h = 0.6 + (j / 12) * 0.95, w = 0.46 * (1.15 - j / 13); k.bar([x, h, z], [x + Math.cos(a) * w, h + 0.1, z + Math.sin(a) * w], 0.05, 0.012, LEAF[j % 3], 4); } k.box(0.7, 0.07, 0.4, DARK, { at: [x, 2.3, z] }); lit.box(0.6, 0.04, 0.3, 0xffd0e4, { at: [x, 2.25, z] }); }
  pools.push([xm, -3.4, 9, 6, 0x6af08a, 0.26], [xm, 1.7, 9, 3.8, GREEN, 0.36]);
}

export function deli(b: Build) {
  const { u: { k, lit }, pools, scene } = b, r = ROOMS.deli, rnd = seeded(12);
  ground(scene, { ...r, z1: r.z1 + 0.1 }, 0.02, (map) => new THREE.MeshToonMaterial({ map }), (c, w, d, s) => { for (let i = 0; i * s * 0.5 < w; i++) for (let j = 0; j * s * 0.5 < d; j++) { c.fillStyle = (i + j) % 2 ? "#7d7664" : "#4a4539"; c.fillRect(i * s * 0.5, j * s * 0.5, s * 0.5, s * 0.5); if (rnd() < 0.16) { c.fillStyle = "rgba(50,46,30,.35)"; c.fillRect(i * s * 0.5 + rnd() * 6, j * s * 0.5, 7, 4); } } });
  room(b, r, 0x4e4c3c, 0xffe27a);
  // A striped awning over the window, with the name on it.
  for (let i = 0; i < 12; i++) k.box(0.55, 0.07, 1.2, i % 2 ? 0xe0ac38 : 0xb8332c, { at: [-23.2 + i * 0.55, 2.75, 0.5], turn: [0.42, 0, 0] });
  marquee(b, "SKYLINE\nGOURMET", -20.2, 3.92, 0.12, 0.09, 0xfff3d2, 0xffe27a, 0xa82c28, "     ~  ");
  k.add(box(1.7, 0.6, 0.12, 0.04), DARK, { at: [-15.4, 2.05, 0.16] }).box(0.08, 2.3, 0.08, STEEL, { at: [-14.6, 1.15, 0.1] }); letters(b.bad[1], "OPEN", -15.4, 2.05, 0.24, 0.055, RED); lit.box(1.55, 0.04, 0.03, CYAN, { at: [-15.4, 2.3, 0.24] }).box(1.55, 0.04, 0.03, CYAN, { at: [-15.4, 1.8, 0.24] });
  // Drinks fridges across the back.
  for (let i = 0; i < 4; i++) { const x = -21.6 + i * 1.8; k.box(1.7, 2.5, 0.7, 0x8a8f94, { at: [x, 1.25, r.z0 + 0.6] }); lit.box(1.45, 2.05, 0.03, 0xbfe0ea, { at: [x, 1.3, r.z0 + 0.96] }); for (let y = 0; y < 4; y++) { k.box(1.45, 0.05, 0.06, 0x6a7076, { at: [x, 0.45 + y * 0.52, r.z0 + 0.99] }); for (let j = 0; j < 6; j++) k.add(new THREE.CylinderGeometry(0.07, 0.08, 0.32, 7), i === 1 ? 0x4f9fe0 : [0xd9583c, 0x5a9a4a, 0xe9b04a, 0xf0ece2, 0x8a5ac0][(i * 2 + j + y) % 5], { at: [x - 0.58 + j * 0.23, 0.64 + y * 0.52, r.z0 + 1.01] }); } }
  const d = DELI_BAR, dx = (d.x0 + d.x1) / 2, dz = (d.z0 + d.z1) / 2;
  k.add(box(d.x1 - d.x0, 1, d.z1 - d.z0, 0.03), 0x7a5a44, { at: [dx, 0.5, dz] }).box(d.x1 - d.x0 + 0.12, 0.06, d.z1 - d.z0 + 0.12, 0xc9c2b0, { at: [dx, 1.03, dz] }).box(0.44, 0.34, 0.5, DARK, { at: [dx, 1.22, dz + 0.9] }); lit.box(0.03, 0.18, 0.34, GREEN, { at: [dx + 0.24, 1.26, dz + 0.9] });
  for (let i = 0; i < 16; i++) k.box(0.05, 0.16, 0.15, [0xd9583c, 0xe9b04a, 0x3f8f8d, 0xc05a9a, 0x5a9a4a][i % 5], { at: [d.x1 + 0.03, 0.35 + Math.floor(i / 8) * 0.3, d.z0 + 0.4 + (i % 8) * 0.44] });
  // The one who really runs the place, asleep by the till.
  const cat = { x: dx - 0.05, z: dz - 0.6 }; k.add(new THREE.SphereGeometry(0.24, 10, 7), 0xc98a4a, { at: [cat.x, 1.2, cat.z], scale: [0.9, 0.72, 1.3] }).add(new THREE.SphereGeometry(0.15, 9, 6), 0xd99a5a, { at: [cat.x + 0.1, 1.26, cat.z + 0.32] }); for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(0.08, 0.24, 4), 0xc98a4a, { at: [cat.x + 0.1 + s * 0.12, 1.42, cat.z + 0.3], turn: [0, 0, -s * 0.5] }); k.bar([cat.x, 1.14, cat.z - 0.28], [cat.x + 0.26, 1.1, cat.z - 0.1], 0.05, 0.04, 0xa8703a, 5);
  for (const s of SHELVES) { const x = (s.x0 + s.x1) / 2; k.box(0.12, 1.5, s.z1 - s.z0, STEEL, { at: [x, 0.75, (s.z0 + s.z1) / 2] }); for (let y = 0; y < 3; y++) { k.box(s.x1 - s.x0, 0.05, s.z1 - s.z0, 0xb0b4b8, { at: [x, 0.28 + y * 0.48, (s.z0 + s.z1) / 2] }); for (let i = 0; i < 12; i++) for (const e of [-1, 1]) k.box(0.2, 0.2 + ((i * 7) % 3) * 0.05, 0.2, [0xd9583c, 0xe9b04a, 0x3f7f96, 0xf0e2c8, 0x5a9a4a, 0x8a4a6a][(i * 5 + y + e) % 6 < 0 ? 0 : (i * 5 + y + e) % 6], { at: [x + e * 0.32, 0.43 + y * 0.48, s.z0 + 0.2 + i * 0.29] }); } }
  // Fruit and flowers by the door.
  for (let i = 0; i < 3; i++) { k.box(0.58, 0.5, 0.7, 0x8a6242, { at: [-23.7 + i * 0.62, 0.25, 0.5] }); for (let j = 0; j < 9; j++) k.add(new THREE.IcosahedronGeometry(0.1, 0), [0xf08a3c, 0x9ac84a, 0xd9402e][i], { at: [-23.88 + i * 0.62 + (j % 3) * 0.18, 0.55 + (j === 4 ? 0.07 : 0), 0.3 + Math.floor(j / 3) * 0.19] }); }
  lit.box(3, 0.05, 0.3, 0xe8f4e0, { at: [-20, 3.1, -4.4] }); k.box(3.1, 0.06, 0.36, STEEL, { at: [-20, 3.15, -4.4] });
  pools.push([-19, -3.6, 9, 6.4, 0xe8f0b0, 0.2], [-19, 1.6, 9, 3.4, 0xffe08a, 0.34]);
}

export function slice(b: Build) {
  const { u: { k, lit }, pools } = b, { x0, x1, z0 } = PIZZA, x = (x0 + x1) / 2, C = 0x7a3a34;
  // Solid at the back, with a deep window at the front.
  slab(k, [x0, x1, z0, -2.4], 0, 5.2, 0.4, C); for (const e of [x0 + 0.6, x1 - 0.6]) k.box(1.2, 5.2, 2.5, C, { at: [e, 2.6, -1.2] }); k.box(x1 - x0, 1.5, 2.4, C, { at: [x, 4.45, -1.2] }).box(x1 - x0 - 2.4, 1, 0.5, 0xd8d2c4, { at: [x, 0.5, -0.2] }).box(x1 - x0 - 2.3, 0.08, 0.95, STEEL, { at: [x, 1.05, -0.05] }); lit.box(x1 - x0 - 2.4, 2.2, 0.05, 0xffc27a, { at: [x, 2.3, -2.36] }).box(x1 - x0 - 2.4, 0.05, 1.5, WARM, { at: [x, 3.66, -1.2] });
  k.box(1.6, 1.2, 0.5, 0x5b5e66, { at: [x + 0.8, 2, -2.1] }); lit.box(1.2, 0.3, 0.03, 0xff7a2e, { at: [x + 0.8, 1.9, -1.83] });
  // Pies on the counter, each short a slice or two.
  for (let i = 0; i < 3; i++) { const p = x - 1.1 + i * 1.05; k.add(new THREE.CylinderGeometry(0.42, 0.42, 0.03, 20), 0xc8ccd2, { at: [p, 1.11, 0] }).add(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 18, 1, false, i, 5.2 - i * 0.7), 0xd9923c, { at: [p, 1.14, 0] }); lit.add(new THREE.CylinderGeometry(0.32, 0.32, 0.055, 18, 1, false, i + 0.03, 5.14 - i * 0.7), 0xf0b83c, { at: [p, 1.145, 0] }); for (let j = 0; j < 6; j++) k.add(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 7), 0xb8332c, { at: [p + Math.sin(i + 0.4 + j * 0.62) * 0.2, 1.185, Math.cos(i + 0.4 + j * 0.62) * 0.2] }); }
  marquee(b, "$1 SLICE", x, 4.5, 0.2, 0.1, 0xfff3d2, 0xffe27a, 0x8a2a26, "   ~    ");
  for (let i = 0; i < 10; i++) k.box(0.36, 0.06, 0.9, i % 2 ? 0xf0ece2 : 0xb8332c, { at: [x - 1.62 + i * 0.36, 3.55, 0.34], turn: [0.4, 0, 0] });
  // A slice of pizza in neon.
  strokes(lit, [[x1 - 0.95, 3], [x1 - 0.2, 3], [x1 - 0.58, 1.9], [x1 - 0.95, 3]], 0.12, 0.04, 0xffb03c); for (const [px, py] of [[0.72, 2.8], [0.44, 2.75], [0.58, 2.4]]) lit.add(new THREE.SphereGeometry(0.06, 7, 5), RED, { at: [x1 - px, py, 0.12] });
  pools.push([x, 1.4, 6, 3.4, 0xffb45a, 0.5]);
}

/** Heaped-up towers behind everything, mostly dark, with the odd light on. */
function heap({ u }: Build, at: R4, to: number, c: number, rnd: () => number, from = 0) {
  const { k, lit } = u, [x0, x1, z0, z1] = at;
  let y = from, [a0, a1] = [x0, x1];
  while (y < to) {
    const h = 2.6 + rnd() * 2.8, front = z1 - rnd() * 0.7, side = a1;
    slab(k, [a0, a1, z0, front], y, y + h, 0.25, new THREE.Color(c).multiplyScalar(0.8 + rnd() * 0.45).getHex()); slab(k, [a0 - 0.12, a1 + 0.12, z0, front + 0.15], y + h - 0.22, y + h, 0.25, 0x2c3230);
    for (let x = a0 + 0.8; x < a1 - 0.6; x += 1.15) if (rnd() < 0.34) lit.box(0.6, 0.7, 0.05, [0x9a8a3c, 0x5a9a6a, 0xc98a3c, 0x4f8f8a][Math.floor(rnd() * 4)], { at: [x, y + h * 0.5, front + 0.02] });
    for (let z = z0 + 0.8; z < front - 0.6; z += 1.15) if (rnd() < 0.3) lit.box(0.05, 0.7, 0.6, [0x9a8a3c, 0x5a9a6a, 0xc98a3c][Math.floor(rnd() * 3)], { at: [side + 0.02, y + h * 0.5, z] });
    if (rnd() < 0.6) k.add(box(1.2, 0.9, 0.7, 0.05), 0x5b615e, { at: [a0 + 1 + rnd() * (a1 - a0 - 2), y + 1, front + 0.3] });
    y += h; a0 = x0 + rnd() * 1.1; a1 = x1 - rnd() * 1.1;
  }
  for (let i = 0; i < 4; i++) { const x = x0 + 0.6 + rnd() * (x1 - x0 - 1.2); k.bar([x, from, z1 + 0.2], [x, to, z1 + 0.2], 0.11, 0.11, i % 2 ? RUST : STEEL, 6); }
}

/** The street itself, the towers over it, the drop beside it and the junk along it. */
export function lane(b: Build) {
  const { u, pools, scene } = b, { k, lit } = u, rnd = seeded(23), { x0, x1, z0, z1 } = STREET;
  ground(scene, { x0: x0 - 3, x1: x1 + 0.4, z0: -15.4, z1: z1 + 0.2 }, 0, (map) => new THREE.MeshToonMaterial({ map }), (c, w, d, s) => {
    c.fillStyle = "#232624"; c.fillRect(0, 0, w, d);
    for (let j = 0; j * 2 * s < d; j++) for (let i = -1; i * 2.4 * s < w; i++) { c.fillStyle = ["#454842", "#3d4042", "#4b473e", "#383c39", "#433d38"][Math.floor(rnd() * 5)]; c.fillRect((i * 2.4 + (j % 2) * 1.2) * s + 1, j * 2 * s + 1, 2.4 * s - 2, 2 * s - 2); }
    for (let i = 0; i < 340; i++) { c.fillStyle = i % 5 ? `rgba(12,14,11,${0.14 + rnd() * 0.3})` : `rgba(78,52,26,${0.1 + rnd() * 0.2})`; c.beginPath(); c.ellipse(rnd() * w, rnd() * d, 8 + rnd() * 34, 5 + rnd() * 16, 0, 0, 7); c.fill(); }
    // Cracks, and puddles with a skin of oil on them.
    c.strokeStyle = "#151716"; c.lineWidth = 2; for (let i = 0; i < 70; i++) { let x = rnd() * w, y = (15.6 + rnd() * 8.8) * s; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 5; j++) { x += (rnd() - 0.5) * 34; y += (rnd() - 0.3) * 18; c.lineTo(x, y); } c.stroke(); }
    for (let i = 0; i < 22; i++) { const x = rnd() * w, y = (16 + rnd() * 8) * s, r = 12 + rnd() * 26; for (const [f, ink] of [[1, "#141a1b"], [0.8, "#27363a"], [0.45, "#3a3a4a"], [0.22, "#4a5a4a"]] as const) { c.fillStyle = ink; c.beginPath(); c.ellipse(x + (1 - f) * 6, y, r * f, r * f * 0.5, 0.1, 0, 7); c.fill(); } }
    const mid = (4.9 + 15.4) * s; c.fillStyle = "#232927"; c.fillRect(0, mid, w, 9); c.fillStyle = "#454840"; for (let x = 0; x < w; x += 10) c.fillRect(x, mid + 1, 5, 7);
    c.fillStyle = "#6a5828"; for (let x = 0; x < w; x += 34) if (rnd() < 0.7) c.fillRect(x, d - 16, 6 + rnd() * 14, 5);
  });
  k.box(x1 - x0 + 4, 1.4, 25, 0x2a302e, { at: [(x0 + x1) / 2 - 1.3, -0.75, -3.2] });
  heap(b, [-31, -13.2, -20, -8.4], 24, 0x4a5650, rnd); heap(b, [-13, 6.4, -26, -13.5], 27, 0x4c4a56, rnd); heap(b, [7.6, 26.6, -27, -15.5], 23, 0x5a4c46, rnd); heap(b, [27.8, 40, -22, -10], 26, 0x46564c, rnd);
  heap(b, [-44, -35, -9, 14], 20, 0x4e5450, rnd); heap(b, [-34.8, -31, -20, -0.4], 11, 0x55504a, rnd);
  heap(b, [-31, -28.4, -7, -2.6], 9, 0x5a5048, rnd, 5.2);
  // Stacks of signs in letters nobody up top uses any more.
  for (const [x, y, z, n, c, seed] of [[-31.5, 4.4, 1, 4, PINK, 2], [-24, 6.4, -1.4, 3, AMBER, 5], [-13.9, 3.3, -3.4, 4, CYAN, 1], [-12.5, 5.6, -3.4, 5, PINK, 7], [6.4, 6.2, -13.2, 5, AMBER, 4], [7.6, 8.4, -14.6, 4, GREEN, 8], [26.4, 6.4, -15, 5, CYAN, 3], [27.9, 6.8, -9.6, 4, RED, 6], [38.4, 6.4, -9.6, 5, PINK, 9]] as const) sign(u, x, y + 1, z, n, c, seed);
  for (const [x, y, z, c] of [[-26, 8.6, -7.6, AMBER], [-3, 9, -12.8, PINK], [17, 9.4, -14.8, CYAN], [33, 8, -9.4, GREEN]] as const) { k.add(box(6.4, 1.9, 0.3, 0.08), DARK, { at: [x, y, z] }); lit.box(6.2, 0.08, 0.05, c, { at: [x, y + 0.86, z + 0.16] }).box(6.2, 0.08, 0.05, c, { at: [x, y - 0.86, z + 0.16] }); for (let i = 0; i < 6; i++) glyph(lit, i * 7 + Math.round(y), x - 2.4 + i * 0.96, y, z + 0.18, 0.2, c); }
  for (let i = 0; i < 3; i++) glyph(lit, 4 + i * 2, -34.95, 11 - i * 1.6, 9, 0.3, AMBER, true);
  // Alleys between the buildings.
  for (const x of [-13, 6.75, 27]) { k.box(3.2, 3.4, 0.3, 0x3f4442, { at: [x, 1.7, -3.4] }); for (const e of [-0.9, 0.1, 0.5]) k.bar([x + e, 0, -3.1], [x + e, 3.4, -3.1], 0.09, 0.09, e > 0.4 ? RUST : STEEL, 6); k.box(0.86, 2.2, 0.08, RUST, { at: [x + 1.05, 1.1, -3.22] }).box(0.66, 2.04, 0.1, 0x070909, { at: [x + 1.05, 1.02, -3.2] }); }
  k.add(box(1.8, 1.1, 1.2, 0.06), 0x3f6a5a, { at: [-13.6, 0.6, -1.5] }).add(box(1.86, 0.12, 1.26, 0.04), 0x2c4a40, { at: [-13.6, 1.2, -1.5], turn: [0.1, 0, 0] }).add(box(1.1, 1, 1.1, 0.08), RUST, { at: [26.8, 0.5, -1.8] });
  for (let i = 0; i < 4; i++) k.add(new THREE.SphereGeometry(0.28, 8, 6), 0x26262c, { at: [-13.9 + (i % 2) * 0.3, 0.2 + (i > 2 ? 0.3 : 0), -0.62 + i * 0.12], scale: [1, 0.8, 1] });
  // Rail along the drop, open where the pit's terrace joins on.
  for (let x = x0; x <= x1; x += 1.6) if (x < PIT.x - 5.4 || x > PIT.x + 5.4) { k.box(0.1, 1, 0.1, STEEL, { at: [x, 0.5, z1 - 0.02] }); if (Math.round(x / 1.6) % 4 === 0) lit.box(0.14, 0.12, 0.14, AMBER, { at: [x, 1.06, z1 - 0.02] }); }
  for (const [a, c] of [[x0, PIT.x - 5.4], [PIT.x + 5.4, x1]]) for (const y of [0.5, 0.95]) k.box(c - a, 0.07, 0.07, y > 0.6 ? 0xa8883a : STEEL, { at: [(a + c) / 2, y, z1 - 0.02] });
  k.box(0.4, 1.3, z1 - z0, 0x4a504c, { at: [x1 + 0.1, 0.65, (z0 + z1) / 2] }); for (let i = 0; i < 8; i++) lit.box(0.06, 0.24, 0.5, i % 2 ? 0x2a2420 : 0xffc23c, { at: [x1 - 0.12, 0.9, 0.7 + i * 1.08] });
  // Roofs and lights a long way further down.
  for (let i = 0; i < 46; i++) { const w = 4 + rnd() * 7, d = 4 + rnd() * 6, x = -58 + rnd() * 122, z = 14 + rnd() * 44, y = -26 + rnd() * 15; slab(k, [x, x + w, z, z + d], y - 12, y, 0.3, [0x3a4440, 0x444038, 0x384442][i % 3]); for (let j = 0; j < 5; j++) lit.box(0.7, 0.6, 0.05, [0xc99a3c, 0x5ab07a, 0xc85a7a, 0x4fa0a0][(i + j) % 4], { at: [x + 0.6 + rnd() * (w - 1.2), y - 1 - rnd() * 6, z + d + 0.03] }); if (i % 4 === 0) lit.box(w * 0.7, 0.1, 0.1, [PINK, CYAN, AMBER][i % 3], { at: [x + w / 2, y + 0.1, z + d] }); }
  for (const [x, z, c] of [[-22.6, 8.4, 0xa8f0b0], [-10.6, 8.4, 0xffc070], [9.6, 8.4, 0xa8f0b0], [30, 8.4, 0xffc070]]) { k.box(0.12, 3.4, 0.12, 0x3a403e, { at: [x, 1.7, z] }).box(0.12, 0.12, 1.1, 0x3a403e, { at: [x, 3.4, z - 0.5] }); lit.box(0.24, 0.08, 0.6, c, { at: [x, 3.32, z - 0.8] }); pools.push([x, z - 1, 5, 4, c, 0.3]); }
  // The bounty board.
  { const { x, z } = BOARD; for (const s of [-1, 1]) k.box(0.12, 2.9, 0.12, RUST, { at: [x + s * 1.25, 1.45, z] }); k.box(2.6, 1.9, 0.14, 0x2c2a2e, { at: [x, 1.85, z] }).box(2.8, 0.14, 0.4, RUST, { at: [x, 2.92, z + 0.06] }); for (let i = 0; i < 8; i++) { const px = x - 0.93 + (i % 4) * 0.62, py = 2.28 - Math.floor(i / 4) * 0.84; lit.box(0.5, 0.68, 0.03, [0xe8c88a, 0xd8b878][i % 2], { at: [px, py, z + 0.09], turn: [0, 0, (i % 3 - 1) * 0.04] }); k.box(0.3, 0.3, 0.02, [0x7a4a3a, 0x3f5a6a, 0x5a6a4a, 0x6a3f5a][i % 4], { at: [px, py + 0.1, z + 0.12] }).box(0.34, 0.05, 0.02, 0x4a3428, { at: [px, py - 0.2, z + 0.12] }); } lit.box(2.4, 0.06, 0.1, WARM, { at: [x, 2.82, z + 0.2] }); pools.push([x, 1, 3.4, 2.4, WARM, 0.4]); }
  // A speeder that came down hard.
  { const q = new Kit(), l = new Kit(); q.add(box(3.4, 0.5, 1.5, 0.2), 0xb8873a, { at: [0, 0.4, 0] }).add(box(1.3, 0.34, 1.2, 0.12), DARK, { at: [-0.2, 0.68, 0] }).add(box(0.9, 0.3, 1.36, 0.1), 0x8a5a2c, { at: [1.5, 0.36, 0] }).box(0.06, 0.4, 1.1, 0x9ac0c8, { at: [0.5, 0.84, 0], turn: [0, 0, 0.5] }); for (const s of [-1, 1]) q.add(new THREE.CylinderGeometry(0.24, 0.3, 1.3, 10), STEEL, { at: [-1.5, 0.55, s * 0.62], turn: [0, 0, Math.PI / 2] }); l.box(0.05, 0.1, 0.3, RED, { at: [-1.76, 0.4, 0] }); const place = { at: [WRECK.x, 0.06, WRECK.z] as [number, number, number], turn: [0.1, 0.5, -0.13] as [number, number, number] }; k.take(q, place); lit.take(l, place); }
  pools.push([-29.8, 5, 5, 5, 0xffa860, 0.4], [-13, 1, 3, 3, CYAN, 0.3], [27, 1.4, 3.2, 3, CYAN, 0.26], [PIT.x, PIT.z - 7.4, 8, 3, AMBER, 0.26], [37, 5, 5, 6, PINK, 0.24], [2, 6.4, 6, 3, PINK, 0.14], [-19, 6.8, 6, 3, GREEN, 0.14]);
}
