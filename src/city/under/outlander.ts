import * as THREE from "three";
import { facing, SIDES } from "../facing";
import type { Folk } from "../folk";
import { letters } from "../letters";
import { ALWAYS } from "../lighting";
import { ease, turn, type Vec } from "../movement";
import type { Arm, People, Person } from "../people";
import { box, pieces } from "../parts";
import { Kit, canvasTexture, drawnOnce, glow, seeded, toon } from "../toon";
import { BALCONY, BAR, BOOTHS, CLUB, CLUB_DOOR, HALL, SEATING } from "./plan";
import type { Build } from "./rooms";

// The Outlander Club, after the one in Attack of the Clones: a round bar glowing in the middle of a round room, red on
// one side and purple on the other, with a balcony to watch the races from.
const TAU = Math.PI * 2, BEAT = 112 / 60;
const DARK = 0x231d2a, METAL = 0x4a4654, BROWN = 0x8a5f42, CREAM = 0xffe9c0, RED = 0xff3a2c, PURPLE = 0xb04aff, CYAN = 0x58d8ff, ORANGE = 0xff8a3a;
const DRINKS = [CYAN, ORANGE, 0x5cf09a, 0xff4ab8, 0xe2f04a];
type At = [number, number, number];
const on = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];
/** Which way to face to look at the middle from this far round. */
const inward = (a: number) => Math.atan2(-Math.cos(a), -Math.sin(a));

/** A light tube between two metal caps. */
function tube(k: Kit, lit: Kit, x: number, z: number, y0: number, y1: number, c: number, r = 0.09) {
  lit.add(new THREE.CylinderGeometry(r, r, y1 - y0, 7), c, { at: [x, (y0 + y1) / 2, z] });
  for (const y of [y0, y1]) k.add(new THREE.CylinderGeometry(r * 1.8, r * 1.8, 0.18, 8), METAL, { at: [x, y, z] });
}

/** From the street: a low dark front with a lit sign, and a great ring of light round the way in. */
export function front({ u: { k, lit }, pools, scene }: Build) {
  const { x0, x1, z0 } = CLUB, X = CLUB_DOOR.x, F = -0.15, H = 5.4, GAP = 2.45, BACK = -5.2, BLACK = 0x1e1a24, WALL = 0x2a2530, BRONZE = 0xa8713c;
  for (const [a, b] of [[x0, X - GAP], [X + GAP, x1]]) {
    const w = b - a, m = (a + b) / 2;
    k.add(box(w, H, F - z0, 0.25), WALL, { at: [m, H / 2, (F + z0) / 2] }).box(w, 0.8, 0.5, 0x3a333f, { at: [m, 0.4, F + 0.05] }).box(w, 0.13, 0.6, BRONZE, { at: [m, 0.86, F + 0.05] });
    for (let i = 0; i < 3; i++) lit.box(w - 0.7, 0.09, 0.05, i ? RED : CREAM, { at: [m, 3.75 - i * 0.24, F + 0.03] });
  }
  k.box(GAP * 2, H - 4.3, F - BACK, WALL, { at: [X, (H + 4.3) / 2, (F + BACK) / 2] }).box(GAP * 2, H, BACK - z0, WALL, { at: [X, H / 2, (BACK + z0) / 2] });
  k.add(new THREE.CylinderGeometry(0.5, 0.5, x1 - x0, 12).rotateZ(Math.PI / 2), BLACK, { at: [(x0 + x1) / 2, H - 0.05, F - 0.25] }).add(new THREE.CylinderGeometry(3.6, 4, 2.4, 26), 0x3a333f, { at: [18.8, H + 0.9, -8] });
  lit.add(new THREE.CylinderGeometry(3.86, 3.9, 0.12, 28, 1, true), RED, { at: [18.8, H + 0.6, -8] });
  for (const [x, c] of [[10, RED], [20.6, RED], [22.6, PURPLE], [24.5, PURPLE]]) {
    k.add(new THREE.CylinderGeometry(0.62, 0.62, 0.2, 20).rotateX(Math.PI / 2), BRONZE, { at: [x, 2.2, F + 0.02] });
    lit.add(new THREE.CircleGeometry(0.5, 20), c, { at: [x, 2.2, F + 0.13] });
    for (const s of [-0.16, 0.16]) k.box(0.06, 1, 0.05, DARK, { at: [x + s, 2.2, F + 0.15] });
    pools.push([x, 1.1, 2.2, 2, c, 0.24]);
  }
  for (const x of [11.6, 19.2]) for (const s of [-0.16, 0.16]) tube(k, lit, x + s, F + 0.16, 1.2, 3.1, CYAN, 0.06);

  // The way in: a round hole in a black wall, and a tunnel of rings behind it.
  const face = new THREE.Shape();
  face.moveTo(-GAP, 0); face.lineTo(GAP, 0); face.lineTo(GAP, 4.4); face.lineTo(-GAP, 4.4); face.lineTo(-GAP, 0);
  const hole = new THREE.Path(); hole.moveTo(-1.9, 0.02); hole.lineTo(-1.9, 1.95); hole.absarc(0, 1.95, 1.9, Math.PI, 0, true); hole.lineTo(1.9, 0.02); hole.lineTo(-1.9, 0.02); face.holes.push(hole);
  k.add(new THREE.ExtrudeGeometry(face, { depth: 0.3, bevelEnabled: false, curveSegments: 14 }), BLACK, { at: [X, 0, F - 0.25] });
  k.add(new THREE.TorusGeometry(2.25, 0.4, 9, 40, Math.PI * 1.24), BLACK, { at: [X, 1.95, F + 0.12], turn: [0, 0, -Math.PI * 0.12] });
  // The crescent stops short on one side, as if somebody had taken a bite out of it.
  lit.add(new THREE.TorusGeometry(2.25, 0.2, 8, 44, Math.PI * 1.1), 0xfff0b0, { at: [X, 1.95, F + 0.46], turn: [0, 0, -Math.PI * 0.12] }).add(new THREE.TorusGeometry(1.88, 0.05, 6, 40, Math.PI), RED, { at: [X, 1.95, F + 0.1] });
  k.box(GAP * 2, 0.06, F - BACK + 0.9, 0x2f2836, { at: [X, 0.03, (F + BACK) / 2 + 0.45] });
  for (const s of [-1, 1]) { lit.box(0.07, 0.05, F - BACK, CREAM, { at: [X + s * 1.55, 0.08, (F + BACK) / 2] }); lit.box(0.05, 1.95, 0.06, RED, { at: [X + s * 1.88, 0.98, F + 0.1] }); }
  for (let i = 0; i < 4; i++) { const z = F - 1 - i * 1.05, c = i % 2 ? RED : PURPLE; k.add(new THREE.TorusGeometry(2.2, 0.16, 6, 24, Math.PI), METAL, { at: [X, 1.7, z] }); lit.add(new THREE.TorusGeometry(1.98, 0.05, 5, 24, Math.PI), c, { at: [X, 1.7, z] }); for (const s of [-1, 1]) lit.box(0.06, 1.7, 0.06, c, { at: [X + s * 1.98, 0.85, z] }); }
  const party = canvasTexture(96, 84, (c) => {
    const g = c.createLinearGradient(0, 0, 96, 0), rnd = seeded(12); g.addColorStop(0, "#e2483a"); g.addColorStop(0.5, "#e88a6a"); g.addColorStop(1, "#8a48d8"); c.fillStyle = g; c.fillRect(0, 0, 96, 84);
    c.fillStyle = "#fff0d8"; c.fillRect(20, 50, 56, 4); c.fillStyle = "#1c1220";
    for (let i = 0; i < 13; i++) { const x = 2 + i * 7.4 + rnd() * 3, h = 34 + rnd() * 9; c.fillRect(x, 84 - h, 8, h); c.fillRect(x + 1.5, 84 - h - 7, 5, 6); if (i % 4 === 1) c.fillRect(x + 7, 84 - h - 8, 2, 12); }
  });
  party.magFilter = THREE.NearestFilter;
  // Light from the room lies along the wall of the tunnel, brightest at the far end.
  const spill = canvasTexture(64, 32, (c) => { const f = c.createLinearGradient(0, 0, 64, 0); f.addColorStop(0, "#d23a5c"); f.addColorStop(0.45, "#7a2a86"); f.addColorStop(1, "#2a1636"); c.fillStyle = f; c.fillRect(0, 0, 64, 32); c.fillStyle = "rgba(255,190,220,.35)"; for (const y of [6, 13, 20]) c.fillRect(0, y, 64, 1); });
  { const w = new THREE.Mesh(new THREE.PlaneGeometry(F - BACK, 4.3), glow({ value: 0.55 }, 0xffffff, { map: spill, side: THREE.DoubleSide })); w.position.set(X - GAP + 0.03, 2.15, (F + BACK) / 2); w.rotation.y = -Math.PI / 2; scene.add(w); }
  const beyond = new THREE.Mesh(new THREE.PlaneGeometry(GAP * 2, 4.3), glow({ value: 0.6 }, 0xffffff, { map: party }));
  beyond.position.set(X, 2.15, BACK + 0.05); scene.add(beyond);

  // The sign, with the name in letters anybody can read.
  k.add(box(10.3, 1.75, 0.7, 0.3), BLACK, { at: [X, 5.95, F + 0.3] }); lit.add(box(9.95, 1.4, 0.1, 0.05), 0xc4d034, { at: [X, 5.95, F + 0.65] }); letters(k, "THE OUTLANDER CLUB", X, 5.95, F + 0.73, 0.088, 0x0a0610);
  for (let i = 0; i < 3; i++) lit.box(5.4 - i * 0.9, 0.1, 0.1, CYAN, { at: [X, 7.1 + i * 0.28, F + 0.25] });
  for (const s of [-1, 1]) k.bar([X + s * 2.2, 6.7, F + 0.15], [X + s * 1.6, 7.75, F + 0.15], 0.06, 0.06, METAL, 5);
  pools.push([X, 2.2, 7, 5, 0xc8b850, 0.42]);
}

/** Podracers going through a canyon. `t` runs from 0 at the start to 1 at the line. */
function race(c: CanvasRenderingContext2D, t: number, seconds: number, order: number[]) {
  const far = seconds * 26, near = seconds * 150, wrap = (v: number, w: number) => ((v % w) + w) % w;
  c.fillStyle = "#c8542a"; c.fillRect(0, 0, 160, 26); c.fillStyle = "#e07a3c"; c.fillRect(0, 26, 160, 14); c.fillStyle = "#ffb45a"; c.fillRect(0, 40, 160, 12);
  c.fillStyle = "#6a3a22";
  for (let i = 0; i < 7; i++) { const x = wrap(i * 34 - far, 238) - 34, h = 14 + ((i * 37) % 23); c.beginPath(); c.moveTo(x - 14, 53); c.lineTo(x - 7, 53 - h); c.lineTo(x + 7, 51 - h); c.lineTo(x + 17, 53); c.fill(); }
  c.fillStyle = "#d89a5a"; c.fillRect(0, 51, 160, 39); c.fillStyle = "#b87442";
  for (let i = 0; i < 22; i++) c.fillRect(wrap(i * 53 - near * (0.6 + (i % 5) * 0.14), 200) - 30, 54 + ((i * 17) % 34), 22, 1.5);
  if (t > 0.965) for (let i = 0; i < 20; i++) { c.fillStyle = i % 2 ? "#fff" : "#1a1418"; const x = 150 - (t - 0.965) * 2600; c.fillRect(x + (i % 2) * 4, 52 + Math.floor(i / 2) * 4, 4, 4); c.fillRect(x + ((i + 1) % 2) * 4, 54 + Math.floor(i / 2) * 4, 4, 2); }
  const inks = ["#e8503a", "#58a8e8", "#f0c84a"];
  inks.forEach((ink, i) => {
    const place = order.indexOf(i), end = 104 - place * 34, x = 62 + Math.sin(seconds * 0.9 + i * 2.1) * 26 * (1 - t) + (end - 62) * t * t, y = 57 + i * 10 + Math.sin(seconds * 5 + i) * 1.2;
    for (const o of [0, 7]) { c.fillStyle = "#2a2028"; c.fillRect(x, y + o, 13, 4); c.fillStyle = ink; c.fillRect(x + 11, y + o, 4, 4); c.fillStyle = Math.floor(seconds * 16 + i + o) % 2 ? "#ffe8a0" : "#ff9a4a"; c.fillRect(x - 7, y + o + 1, 7, 2); }
    c.strokeStyle = "#f0e4d8"; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x - 14, y + 5); c.moveTo(x, y + 9); c.lineTo(x - 14, y + 6); c.stroke();
    c.fillStyle = ink; c.fillRect(x - 21, y + 3, 8, 5); c.fillStyle = "#2a2028"; c.fillRect(x - 19, y + 1, 3, 3);
  });
  c.fillStyle = "#140e1c"; c.fillRect(0, 0, 160, 11); c.fillStyle = "#ffe08a"; for (let i = 0; i < 12; i++) if ((i * 7) % 5) c.fillRect(5 + i * 6, 3, 4, 5);
  c.fillStyle = "#4a3a44"; c.fillRect(90, 5, 64, 2); [...order].reverse().forEach((i) => { c.fillStyle = inks[i]; c.fillRect(88 + 62 * Math.min(1, t * (1 - order.indexOf(i) * 0.05)), 3, 4, 6); });
}

/** A match of something played with a ball that floats. */
function match(c: CanvasRenderingContext2D, s: number) {
  c.fillStyle = "#0f5a3a"; c.fillRect(0, 0, 160, 90); c.fillStyle = "#157a4c"; for (let i = 0; i < 8; i += 2) c.fillRect(i * 20, 11, 20, 79);
  c.strokeStyle = "#d8ffe0"; c.lineWidth = 2; c.strokeRect(8, 18, 144, 64); c.beginPath(); c.moveTo(80, 18); c.lineTo(80, 82); c.stroke(); c.beginPath(); c.arc(80, 50, 14, 0, 7); c.stroke();
  const bx = 80 + Math.sin(s * 0.9) * 58, by = 50 + Math.sin(s * 1.7 + 1) * 22;
  for (let i = 0; i < 12; i++) { const hx = 24 + (i % 6) * 22, hy = i < 6 ? 34 : 66, near = Math.exp(-Math.hypot(hx - bx, hy - by) / 34), x = hx + (bx - hx) * near * 0.7 + Math.sin(s * 1.3 + i) * 4, y = hy + (by - hy) * near * 0.7 + Math.cos(s * 1.1 + i * 2) * 4; c.fillStyle = i % 2 ? "#ff7a3a" : "#8ad8ff"; c.fillRect(x - 2, y - 4, 5, 8); c.fillStyle = "#f0d0b0"; c.fillRect(x - 1, y - 7, 3, 3); }
  c.fillStyle = "#0a5030"; c.fillRect(bx - 2, by + 5, 6, 2); c.fillStyle = "#fff6c0"; c.beginPath(); c.arc(bx, by - 2, 3, 0, 7); c.fill();
  c.fillStyle = "#0e0a18"; c.fillRect(0, 0, 160, 11); c.fillStyle = "#8affc0"; for (let i = 0; i < 20; i++) if ((i * 11) % 7) c.fillRect(6 + i * 7, 3, 4, 5);
}

type Habit = "drink" | "talk" | "rail" | "sway" | "smoke";
export type Add = (kinds: Folk[] | undefined, x: number, z: number, face: number, y?: number) => Person;

/** The room. */
export function outlander(scene: THREE.Scene, people: People, add: Add) {
  const g = new THREE.Group(), k = new Kit(), lit = new Kit(), { x: X, z: Z, r: R } = HALL, { r: IN, y: UP, mid: M, half: ARC, step: STEP } = BALCONY, D = HALL.door;
  g.position.set(X, 0, Z);
  scene.add(g);
  const o = new THREE.Object3D(), ink = new THREE.Color(), time = { value: 0 };

  // The floor, laid in rings.
  const S = 1024, laid = canvasTexture(S, S, (c) => {
    c.fillStyle = "#3a2f3c"; c.fillRect(0, 0, S, S); c.translate(S / 2, S / 2); c.scale(S / (R * 2), S / (R * 2));
    for (let r = R; r > 0; r -= 1.5) { const n = Math.max(6, Math.round(r * 3)); for (let i = 0; i < n; i++) { c.fillStyle = ["#4a3a48", "#43344a", "#503e4a", "#3f3344"][(i * 7 + Math.round(r)) % 4]; c.beginPath(); c.arc(0, 0, r - 0.04, (i / n) * TAU + 0.01, ((i + 1) / n) * TAU - 0.01); c.arc(0, 0, Math.max(0, r - 1.46), ((i + 1) / n) * TAU - 0.01, (i / n) * TAU + 0.01, true); c.fill(); } }
  });
  const ground = new THREE.Mesh(new THREE.CircleGeometry(R, 72).rotateX(-Math.PI / 2), toon({ map: drawnOnce(laid) })); ground.receiveShadow = true; g.add(ground);
  k.add(new THREE.CylinderGeometry(R + 0.1, R - 0.6, 1.2, 56, 1, true), DARK, { at: [0, -0.62, 0] }); lit.add(new THREE.TorusGeometry(R + 0.05, 0.05, 5, 80), RED, { at: [0, -0.1, 0], turn: [Math.PI / 2, 0, 0] }).add(new THREE.TorusGeometry(8.9, 0.035, 4, 80), RED, { at: [0, 0.03, 0], turn: [Math.PI / 2, 0, 0] });

  // The bar: brown panels, dark ribs, a white counter lit from inside, and tiers of bottles going up the middle.
  { const r = BAR.r - 0.2; const drum = (r1: number, r0: number, h: number, c: number, y: number) => k.add(new THREE.CylinderGeometry(r1, r0, h, 44, 1, true), c, { at: [0, y, 0] });
    drum(r, r - 0.28, 1.05, BROWN, 0.55); drum(r + 0.06, r + 0.02, 0.14, DARK, 0.08); drum(r + 0.2, r + 0.2, 0.12, METAL, 1.05);
    k.add(new THREE.CylinderGeometry(r - 0.95, r - 0.95, 1.05, 40, 1, true).scale(-1, 1, 1), DARK, { at: [0, 0.55, 0] }).add(new THREE.RingGeometry(r - 1, r + 0.2, 48).rotateX(-Math.PI / 2), 0x3a3440, { at: [0, 1.1, 0] });
    lit.add(new THREE.RingGeometry(r - 0.78, r - 0.12, 48).rotateX(-Math.PI / 2), 0xfff0d8, { at: [0, 1.12, 0] }).add(new THREE.CylinderGeometry(r + 0.215, r + 0.215, 0.04, 44, 1, true), RED, { at: [0, 0.97, 0] });
    for (let i = 0; i < 27; i++) { const [x, z] = on((i / 27) * TAU, 1); k.bar([x * (r - 0.24), 0, z * (r - 0.24)], [x * (r + 0.05), 1.05, z * (r + 0.05)], 0.06, 0.08, DARK, 5); }
    for (let i = 0; i < 34; i++) { const [x, z] = on(((i + 0.5) / 34) * TAU, r - 0.3 - (i % 3) * 0.16); lit.add(new THREE.CylinderGeometry(0.06, 0.045, 0.24, 7), DRINKS[i % 5], { at: [x, 1.25, z] }); }
    k.add(new THREE.CylinderGeometry(0.62, 0.8, 7.4, 18), METAL, { at: [0, 3.7, 0] }).add(new THREE.CylinderGeometry(1.5, 0.7, 0.8, 24), DARK, { at: [0, 7.2, 0] });
    for (let t = 0; t < 3; t++) { const y = 1.5 + t * 0.75, w = 1.45 - t * 0.24, n = Math.round(w * 12); k.add(new THREE.CylinderGeometry(w, w, 0.07, 26), DARK, { at: [0, y, 0] }); lit.add(new THREE.CylinderGeometry(w + 0.01, w + 0.01, 0.05, 26, 1, true), CREAM, { at: [0, y - 0.05, 0] }); for (let i = 0; i < n; i++) { const [x, z] = on((i / n) * TAU + t, w - 0.13); lit.add(new THREE.CylinderGeometry(0.055, 0.07, 0.3 + (i % 3) * 0.08, 6), [ORANGE, CREAM, CYAN, 0xffb050, RED, 0x5cf09a][(i * 5 + t) % 6], { at: [x, y + 0.22, z] }); } } }

  // The balcony, in short straight lengths, with a rail along its edge.
  const rail = (a: number, b: number, ya: number, yb: number, c: number) => {
    const [ax, az] = on(a, IN), [bx, bz] = on(b, IN);
    k.bar([ax, ya + 1, az], [bx, yb + 1, bz], 0.045, 0.045, METAL, 5).bar([ax, ya + 0.5, az], [bx, yb + 0.5, bz], 0.025, 0.025, METAL, 4).bar([ax, ya, az], [ax, ya + 1, az], 0.045, 0.045, METAL, 5);
    lit.bar([ax, ya - 0.12, az], [bx, yb - 0.12, bz], 0.05, 0.05, c, 5);
  };
  const N = 32, DEEP = R - IN, from = M - ARC;
  for (let i = 0; i < N; i++) {
    const a0 = from + (2 * ARC * i) / N, a = a0 + ARC / N, w = ((2 * ARC) / N) * (R + 0.2), [x, z] = on(a, (R + IN) / 2), [ex, ez] = on(a, IN + 0.05);
    k.box(DEEP + 0.1, 0.3, w, i % 2 ? 0x574452 : 0x4e3e50, { at: [x, UP - 0.15, z], turn: [0, -a, 0] }).box(0.14, 0.62, w * 0.75, DARK, { at: [ex, UP - 0.2, ez], turn: [0, -a, 0] });
    rail(a0, a0 + (2 * ARC) / N, UP, UP, a < M ? ORANGE : PURPLE);
    if (i % 4 === 2) { const [px, pz] = on(a, IN + 0.5); k.add(new THREE.CylinderGeometry(0.2, 0.26, UP - 0.3, 9), METAL, { at: [px, (UP - 0.3) / 2, pz] }); }
  }
  // Stairs down from either end.
  const STEPS = 10;
  for (const s of [-1, 1]) for (let i = 0; i < STEPS; i++) {
    const a = M + s * (ARC + ((i + 0.5) / STEPS) * STEP), h = UP * (1 - (i + 0.5) / STEPS), w = (STEP / STEPS) * R, [x, z] = on(a, (R + IN) / 2), e = a + s * (STEP / STEPS) * 0.46, [lx, lz] = on(e, (R + IN) / 2);
    k.box(DEEP - 0.1, h, w, i % 2 ? 0x5a4854 : 0x54434f, { at: [x, h / 2, z], turn: [0, -a, 0] }); lit.box(DEEP - 0.5, 0.04, 0.06, ORANGE, { at: [lx, h + 0.01, lz], turn: [0, -e, 0] });
    if (i % 2 === 0) rail(M + s * (ARC + (i / STEPS) * STEP), M + s * (ARC + ((i + 2) / STEPS) * STEP), UP * (1 - i / STEPS), UP * (1 - (i + 2) / STEPS), s < 0 ? ORANGE : PURPLE);
  }

  // Booths in the shade underneath, and tables out on the floor.
  for (const { a, r } of BOOTHS) {
    const q = new Kit(), l = new Kit(), [x, z] = on(a, r), place = { at: [x, 0, z] as At, turn: [0, inward(a), 0] as At };
    q.add(new THREE.TorusGeometry(1.15, 0.3, 8, 18, Math.PI), 0x7a2438, { at: [0, 0.42, 0.1], turn: [-Math.PI / 2, 0, 0] }).add(new THREE.CylinderGeometry(1.5, 1.42, 1.5, 20, 1, true, Math.PI / 2, Math.PI), 0x4a1a2c, { at: [0, 0.75, 0.1] }).add(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 14), DARK, { at: [0, 0.72, 0.35] }).bar([0, 0, 0.35], [0, 0.7, 0.35], 0.14, 0.08, METAL, 6);
    l.add(new THREE.TorusGeometry(1.5, 0.05, 5, 20, Math.PI), a < M ? RED : PURPLE, { at: [0, 1.52, 0.1], turn: [-Math.PI / 2, 0, 0] }).add(new THREE.CylinderGeometry(0.1, 0.13, 0.24, 8), CREAM, { at: [0, 0.88, 0.35] });
    k.take(q, place); lit.take(l, place);
  }
  SEATING.forEach(({ x: wx, z: wz }, i) => {
    const x = wx - X, z = wz - Z, c = i % 2 ? PURPLE : ORANGE;
    k.add(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 16), DARK, { at: [x, 0.78, z] }).bar([x, 0, z], [x, 0.78, z], 0.18, 0.08, METAL, 7); lit.add(new THREE.CylinderGeometry(0.56, 0.56, 0.035, 16, 1, true), c, { at: [x, 0.79, z] }).add(new THREE.CylinderGeometry(0.09, 0.12, 0.22, 8), c, { at: [x, 0.92, z] });
    for (const s of [[0.95, 0.1], [-0.7, 0.8]]) k.add(new THREE.CylinderGeometry(0.24, 0.18, 0.48, 9), 0x5a3440, { at: [x + s[0], 0.24, z + s[1]] });
  });
  // The tunnel back to the street.
  k.box(3.6, 0.3, 6.6, 0x3a2f3c, { at: [D, -0.17, 16.1] }); for (const s of [-1, 1]) { lit.box(0.07, 0.05, 6.2, CREAM, { at: [D + s * 1.55, 0.03, 16.2] }); k.box(0.18, 0.5, 5.4, DARK, { at: [D + s * 1.85, 0.22, 16.6] }); }
  for (let i = 0; i < 4; i++) { const z = 14.7 + i * 1.3, c = i % 2 ? PURPLE : RED; k.add(new THREE.TorusGeometry(2, 0.13, 7, 24, Math.PI), 0x1e1a24, { at: [D, 0.6, z] }); lit.add(new THREE.TorusGeometry(1.86, 0.05, 5, 24, Math.PI), i ? c : 0xfff0b0, { at: [D, 0.6, z] }); }
  g.add(pieces(k, lit, ALWAYS));

  // The wall goes all the way round in twelve lengths. The ones between you and the camera are left out.
  const walls = Array.from({ length: 12 }, (_, n) => {
    const q = new Kit(), l = new Kit(), mid = M + (n * TAU) / 12, H = 9;
    for (let i = 0; i < 5; i++) {
      const a = mid + ((i - 2) / 5) * (TAU / 12), [x, z] = on(a, R), [bx, bz] = on(a - TAU / 120, R - 0.28), [tx, tz] = on(a, R - 0.32), left = Math.sin(a - M) < 0;
      q.box(1.62, H, 0.4, i % 2 ? 0x3a2c3c : 0x30263a, { at: [x, H / 2, z], turn: [0, inward(a), 0] }).add(new THREE.CylinderGeometry(0.16, 0.2, H, 8), METAL, { at: [bx, H / 2, bz] }).box(1.66, 0.3, 0.6, DARK, { at: [on(a, R - 0.05)[0], H - 0.1, on(a, R - 0.05)[1]], turn: [0, inward(a), 0] });
      if ((n * 5 + i) % 3) tube(q, l, tx, tz, 4, 8, (n + i) % 2 ? (left ? RED : PURPLE) : left ? 0xffd8c0 : 0xe8e0ff, 0.1);
    }
    const w: THREE.Object3D = pieces(q, l, ALWAYS); g.add(w);
    return { w, x: Math.cos(mid), z: Math.sin(mid) };
  });

  // What's on: a race either side and a match in the middle.
  const screens = [0, 1].map(() => { const map = canvasTexture(160, 90, () => {}); map.magFilter = THREE.NearestFilter; map.generateMipmaps = false; map.minFilter = THREE.LinearFilter; return { map, c: (map.image as HTMLCanvasElement).getContext("2d")!, mat: glow({ value: 0.62 }, 0xffffff, { map }) }; });
  for (const [turnBy, which, w] of [[-TAU / 8, 0, 5], [0, 1, 5.8], [TAU / 8, 0, 5]]) {
    const a = M + turnBy, [x, z] = on(a, R - 0.75), s = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.5625), screens[which].mat), back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, w * 0.5625 + 0.4, 0.25), toon({ color: DARK }));
    s.position.set(x, 6.4, z); s.rotation.set(0, inward(a), 0); s.rotateX(0.08); back.position.copy(s.position); back.rotation.copy(s.rotation); back.translateZ(-0.16);
    const hung = new THREE.Group(); hung.add(s, back); g.add(hung); walls.push({ w: hung, x: Math.cos(a), z: Math.sin(a) });
  }

  // Spokes of light in the floor, and rings over the bar.
  const SPOKES = 20, spokes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.03, 0.09), glow(ALWAYS, 0xffffff), SPOKES);
  for (let i = 0; i < SPOKES; i++) { const a = (i / SPOKES) * TAU, long = 1.8 + (i % 2) * 0.8, [x, z] = on(a, 5.7 + long / 2); o.position.set(x, 0.03, z); o.rotation.set(0, -a, 0); o.scale.set(long, 1, 1); o.updateMatrix(); spokes.setMatrixAt(i, o.matrix); spokes.setColorAt(i, ink.set(0xffffff)); }
  spokes.frustumCulled = false; g.add(spokes);
  const halos = ([[2.4, 5.9, RED], [3.5, 6.6, RED], [4.3, 7.3, CREAM]] as const).map(([r, y, c]) => { const lamp = { value: 1 }, h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 6, 52).rotateX(Math.PI / 2), glow(lamp, c)); h.position.y = y; g.add(h); return { h, y, lamp }; });
  // Coloured light lying on the floor.
  const soft = canvasTexture(64, 64, (c) => { const f = c.createRadialGradient(32, 32, 0, 32, 32, 32); f.addColorStop(0, "rgba(255,255,255,1)"); f.addColorStop(0.5, "rgba(255,255,255,.35)"); f.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = f; c.fillRect(0, 0, 64, 64); });
  const POOLS = [[-6, 2, 16, 16, RED, 0.42], [6, -5, 18, 16, PURPLE, 0.45], [0, 0, 13, 13, 0xffb070, 0.4], [-10, -8, 12, 12, 0xff5a4a, 0.25], [7, 8, 10, 10, 0xff4ab8, 0.2], [D, 15, 6, 8, 0xffb080, 0.3]];
  const wash = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow(ALWAYS, 0xffffff, { map: soft, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), POOLS.length), m = new THREE.Matrix4();
  POOLS.forEach(([x, z, w, d, c, by], i) => { wash.setMatrixAt(i, m.makeScale(w, 1, d).setPosition(x, 0.05, z)); wash.setColorAt(i, ink.set(c).multiplyScalar(by)); });
  wash.frustumCulled = false; g.add(wash);

  // The regulars.
  const crowd: { who: Person; habit: Habit; face: number; seed: number }[] = [], rnd = seeded(88);
  const put = (habit: Habit, x: number, z: number, face: number, y = 0, kinds?: Folk[]) => { const who = add(kinds, X + x, Z + z, face, y); crowd.push({ who, habit, face, seed: rnd() * 6 }); return who; };
  // Along the bar, with gaps left where you order and where the dealer stands.
  for (let i = 0; i < 15; i++) { const a = 1.35 + i * 0.335, [x, z] = on(a, BAR.r + 0.62); if (a < TAU - 0.02) put(i % 3 === 1 ? "talk" : "drink", x, z, inward(a) + (i % 3 === 1 ? 0.5 : 0), 0, i === 2 ? ["robed"] : undefined); }
  for (let i = 0; i < 15; i++) { const a = M - ARC + 0.16 + i * ((2 * ARC - 0.32) / 14), [x, z] = on(a, IN + 0.52 + (i % 3) * 0.06); put(i % 4 === 2 ? "talk" : "rail", x, z, inward(a), UP); }
  for (const { x, z } of SEATING) { put("drink", x - X + 0.95, z - Z + 0.1, -Math.PI / 2).sit = "seat"; put("talk", x - X - 0.7, z - Z + 0.8, 2.2).sit = "seat"; }
  for (const [i, { a, r }] of BOOTHS.entries()) for (const s of [-0.65, 0.65]) { const f = inward(a), [x, z] = on(a, r); if (i % 3 !== 2 || s > 0) put(s < 0 ? "drink" : "talk", x + Math.cos(f) * s, z - Math.sin(f) * s, f - s * 0.5).sit = "seat"; }
  // Twos and threes standing about.
  for (const [i, [a, r, n]] of ([[0.52, 7.9, 2], [1.62, 7.3, 3], [2.25, 8, 2], [2.85, 8.1, 3], [3.5, 8.3, 2], [4.1, 7.9, 3], [4.75, 8.3, 2], [5.3, 7.9, 3], [5.85, 8, 2], [0.72, 11.2, 2]] as const).entries()) { const [cx, cz] = on(a, r); for (let j = 0; j < n; j++) { const b = a * 3 + (j / n) * TAU, [dx, dz] = on(b, n === 2 ? 0.48 : 0.62); put(i % 4 === 3 && !j ? "smoke" : j ? "talk" : "drink", cx + dx, cz + dz, inward(b)); } }
  for (const [a, r] of [[1.95, 7], [3.2, 6.9], [4.45, 6.95], [5.05, 6.9], [2.55, 6.9]]) { const [x, z] = on(a, r); put("sway", x, z, inward(a) + 0.4); }
  const tenders = [0.35, 3.3].map((a, i) => { const [x, z] = on(a, 2.35); return { who: add([i ? "twilek" : "gold"], X + x, Z + z, inward(a) + Math.PI), a, to: a, wait: 1 + i * 2 }; });
  // A droid going round and round with a tray.
  const waiter = { who: add(["gold"], X, Z, 0), a: 2 }, tray = pieces(new Kit().add(new THREE.CylinderGeometry(0.27, 0.27, 0.03, 14), METAL), new Kit().add(new THREE.CylinderGeometry(0.045, 0.035, 0.16, 6), CYAN, { at: [0.1, 0.1, 0] }).add(new THREE.CylinderGeometry(0.045, 0.035, 0.16, 6), ORANGE, { at: [-0.08, 0.1, 0.08] }), ALWAYS);
  g.add(tray);

  const LAP = 24, CHEER = 4;
  let beat = 0, clock = 8, order = [1, 0, 2], drawn = -1, turnOf = 0, roar = 0;
  const DOWN: Arm = [0.04, 0.14, 0.2], SIP: Arm = [-1.25, 0.1, 2.15];
  return {
    group: g,
    update(dt: number, visitor: Vec) {
      time.value += dt; beat += dt * BEAT; clock += dt;
      const t = time.value, thump = Math.exp(-(beat % 1) * 4);
      if (clock > LAP + CHEER) { clock = 0; order = [[2, 1, 0], [0, 2, 1], [1, 0, 2]][Math.floor(t * 7) % 3]; }
      roar += ((clock > LAP ? 1 : clock > LAP - 4 ? 0.3 : 0) - roar) * ease(5, dt);
      // One screen a time, ten or so pictures a second each.
      if (t - drawn > 0.05) { drawn = t; turnOf = 1 - turnOf; const s = screens[turnOf]; if (turnOf) match(s.c, t); else race(s.c, Math.min(1, clock / LAP), t, order); s.map.needsUpdate = true; }
      people.shine.value = 0.35 + 0.45 * thump;
      halos.forEach(({ h, y, lamp }, i) => { lamp.value = 0.65 + 0.35 * Math.exp(-((beat + 1 - i * 0.2) % 1) * 3.4); h.position.y = y + Math.sin(t * 0.5 + i) * 0.08; });
      for (let i = 0; i < SPOKES; i++) { const run = ((beat * 0.25 - i / SPOKES) % 1 + 1) % 1; spokes.setColorAt(i, ink.set(i % 2 ? PURPLE : 0xfff0e0).multiplyScalar(0.4 + 0.6 * Math.exp(-run * 5) + 0.15 * thump)); }
      spokes.instanceColor!.needsUpdate = true;
      let cx = 0, cz = 0; SIDES.forEach(([x, z], i) => { const w = facing.value.getComponent(i); cx += x * w; cz += z * w; });
      for (const { w, x, z } of walls) w.visible = (x * cx + z * cz) / (Math.hypot(cx, cz) || 1) < 0.1;

      for (const { who, habit, face, seed } of crowd) {
        const q = t + seed, nod = Math.sin(beat * Math.PI + seed) * 0.03, up = habit === "rail" || (habit === "talk" && who.y > 1) ? roar : 0;
        who.lean = 0.03 + nod;
        if (up > 0.5) { who.arms = [[-2.7 + Math.sin(q * 11) * 0.25, 0.2, 0.3], [-2.7 - Math.sin(q * 11) * 0.25, 0.2, 0.3]]; who.y = BALCONY.y + Math.abs(Math.sin(q * 8)) * 0.12; }
        else if (habit === "rail") { who.y = BALCONY.y; who.arms = [[-0.85, 0.1, 0.75], Math.sin(q * 0.6) > 0.75 ? SIP : [-0.85, 0.1, 0.75]]; who.lean = 0.1 + up * 0.2; }
        else if (habit === "drink") who.arms = [DOWN, Math.sin(q * 0.7) > 0.6 ? SIP : [-0.7, 0.05, 1.3]];
        else if (habit === "smoke") who.arms = [DOWN, q % 6 < 1.6 ? SIP : [0.04, 0.14, 0.3]];
        else if (habit === "sway") { const s = Math.sin(beat * Math.PI); who.arms = [[-0.9 + s * 0.3, 0.25, 1.3], [-0.9 - s * 0.3, 0.25, 1.3]]; who.lean = s * 0.06; who.y = Math.sin((beat % 1) * Math.PI) * 0.05; }
        else who.arms = [[-0.4 - Math.max(0, Math.sin(q * 1.3)) * 0.5, 0.2, 1.1], [-0.4 - Math.max(0, Math.cos(q * 1.1)) * 0.4, 0.2, 1.2]];
        const near = Math.hypot(visitor.x - who.x, visitor.z - who.z) < 2;
        if (!who.sit) who.face = turn(who.face, near && habit !== "rail" && who.y < 1 ? Math.atan2(visitor.x - who.x, visitor.z - who.z) : face + (habit === "sway" ? Math.sin(beat * 0.4 + seed) * 0.8 : 0), ease(4, dt));
      }
      for (const b of tenders) {
        const off = b.to - b.a;
        if (Math.abs(off) > 0.03) { const s = Math.sign(off); b.a += s * Math.min(Math.abs(off), dt * 0.5); b.who.speed += (1.1 - b.who.speed) * ease(6, dt); b.who.face = turn(b.who.face, Math.atan2(-Math.sin(b.a) * s, Math.cos(b.a) * s), ease(8, dt)); b.who.arms = null; }
        else { b.who.speed += (0 - b.who.speed) * ease(8, dt); b.who.face = turn(b.who.face, inward(b.a) + Math.PI, ease(6, dt)); const j = Math.sin(t * 5 + b.a) * 0.2; b.who.arms = [[-0.85 + j, 0.05, 0.9], [-0.85 - j, 0.05, 0.9]]; if ((b.wait -= dt) < 0) { b.wait = 3 + rnd() * 4; b.to = b.a + (rnd() - 0.5) * 2.2; } }
        const [x, z] = on(b.a, 2.35); b.who.x = X + x; b.who.z = Z + z;
      }
      // The other bartender is never where this one is going.
      { const gap = Math.atan2(Math.sin(tenders[0].a - tenders[1].a), Math.cos(tenders[0].a - tenders[1].a)); if (Math.abs(gap) < 0.7) { tenders[0].to = tenders[0].a + Math.sign(gap || 1) * 0.4; tenders[1].to = tenders[1].a - Math.sign(gap || 1) * 0.4; } }
      { const { who } = waiter, r = 5.95, ahead = on(waiter.a + 0.2, r), wait = Math.hypot(visitor.x - X - ahead[0], visitor.z - Z - ahead[1]) < 1.15; who.speed += ((wait ? 0 : 1) - who.speed) * ease(6, dt); waiter.a += (who.speed * dt) / r; const [x, z] = on(waiter.a, r); who.x = X + x; who.z = Z + z; who.face = Math.atan2(-Math.sin(waiter.a), Math.cos(waiter.a)); who.arms = [[-0.95, 0.1, 0.62], DOWN]; tray.position.set(x + Math.sin(who.face) * 0.48 + Math.cos(who.face) * 0.26, 1.27, z + Math.cos(who.face) * 0.48 - Math.sin(who.face) * 0.26); }
    },
    /** How loudly the balcony is cheering. */
    get roar() { return roar; },
  };
}
