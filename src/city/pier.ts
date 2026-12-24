import * as THREE from "three";
import { letters, sided } from "./letters";
import { slab } from "./blocks";
import { BIG_TOP, BOARDING, BOULEVARD, DROP_TOWER, GATE, PIER_SHOPS, PIER_TABLES, QUAYS, RESTAURANT, RIDES, TELESCOPES, WHEEL, bigTopPosts } from "./layout";
import type { Rect } from "./movement";
import { AMBER, CYAN, DARK, PALE, TRIM, box, floor, pieces } from "./parts";
import { coasterMotion, towerMotion, wheelMotion, type Motion, type Ridable, type RideId } from "./rides";
import { Kit, canvasTexture, glow } from "./toon";

// The pier, after Del Perro Pier in GTA V: neon gate, fairground on one side, and a wide clear way down to
// the restaurant. It hangs out over the city instead of the sea.
type Lamps = { value: number };
type P3 = [number, number, number];
type Update = (t: number, dt: number) => void;

/** Lets the visitor onto something that moves, sitting at this point of the part they ride in. */
function rideable(motion: Motion, at: P3) {
  const seat = new THREE.Object3D();
  seat.position.set(...at);
  return Object.assign(motion, { seat }) as Ridable;
}

const WHITE = 0xf1ebe2, STEEL = 0xd5d8da, INK = 0x2a1826, PINK = 0xff4f9e, NEON = 0xfff2ea, GOLD = 0xffc23d, RAIL = 0xe9e4ea, BLUE = 0x2b5fa3, NAVY = 0x27324f;
const WOOD = 0x5c5668, TAU = Math.PI * 2;

/** How far down the great columns go before the haze swallows them. */
const DEEP = -64;

/** A deck hanging over the city: planks, a lit edge all the way round, and columns climbing out of the depths to hold it up. */
export function overhang(scene: THREE.Scene, k: Kit, lit: Kit, p: Rect, columns: [number, number][]) {
  const w = p.x1 - p.x0, d = p.z1 - p.z0, x = (p.x0 + p.x1) / 2, z = (p.z0 + p.z1) / 2;
  scene.add(floor(new THREE.PlaneGeometry(w, d), canvasTexture(w * 24, d * 24, (c) => {
    for (let j = 0; j * 0.4 < w; j++) { c.fillStyle = ["#857d8c", "#7d7585", "#8b8391"][(j * 7 + (j >> 2)) % 3]; c.fillRect(j * 9.6, 0, 9.6, d * 24); c.fillStyle = "#625b6d"; c.fillRect(j * 9.6, 0, 1.2, d * 24); }
  }), x, 0.01, z));
  k.box(w + 0.5, 0.4, d + 0.5, PALE, { at: [x, -0.21, z] }).box(w, 1.7, d, DARK, { at: [x, -1.25, z] }).box(w + 0.5, 0.35, d + 0.5, TRIM, { at: [x, -2.25, z] });
  for (const s of [-1, 1]) {
    for (let a = p.x0 + 1.3; a < p.x1 - 0.7; a += 2.08) lit.box(1.3, 0.9, 0.1, 0xf09a3e, { at: [a, -1.25, z + s * (d / 2 + 0.02)] });
    for (let a = p.z0 + 1.3; a < p.z1 - 0.7; a += 2.08) lit.box(0.1, 0.9, 1.3, 0xf09a3e, { at: [x + s * (w / 2 + 0.02), -1.25, a] });
  }
  for (const [a, b] of columns) {
    k.bar([a, DEEP, b], [a, -6, b], 2, 1.3, 0x5f4c55, 12).add(new THREE.CylinderGeometry(3.2, 1.3, 3.8, 12), 0x75606a, { at: [a, -4.2, b] });
    for (const y of [-7, -17, -27, -37]) { k.add(new THREE.CylinderGeometry(1.75, 1.75, 0.7, 12), TRIM, { at: [a, y, b] }); lit.add(new THREE.CylinderGeometry(1.8, 1.8, 0.2, 12, 1, true), CYAN, { at: [a, y, b] }); }
    // Windows of the lifts inside.
    for (let y = -10; y > -46; y -= 2.6) for (const [ox, oz] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) lit.box(ox ? 0.1 : 0.5, 1.3, oz ? 0.1 : 0.5, 0xffbe6a, { at: [a + ox * 1.62, y, b + oz * 1.62] });
  }
}

/** Railings round every edge that has a drop beyond it. */
function rails(k: Kit, lit: Kit, decks: Rect[], land: number) {
  const dry = (x: number, z: number) => x > land || decks.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  for (const r of decks) for (const [ax, az, bx, bz, ox, oz] of [[r.x0, r.z0, r.x1, r.z0, 0, -1], [r.x0, r.z1, r.x1, r.z1, 0, 1], [r.x0, r.z0, r.x0, r.z1, -1, 0], [r.x1, r.z0, r.x1, r.z1, 1, 0]]) {
    const n = Math.round(Math.hypot(bx - ax, bz - az)), at = (i: number): [number, number] => [ax + ((bx - ax) * i) / n - ox * 0.12, az + ((bz - az) * i) / n - oz * 0.12];
    for (let i = 0; i < n; i++) {
      const [x, z] = at(i), [x1, z1] = at(i + 1);
      if (dry((x + x1) / 2 + ox * 0.5, (z + z1) / 2 + oz * 0.5) || (oz < 0 && r.z0 === QUAYS[2].z0 && x < BOARDING.x1 && x1 > BOARDING.x0)) continue;
      if (i % 2 === 0) k.bar([x, 0, z], [x, 1, z], 0.09, 0.05, STEEL, 5);
      k.bar([x, 1.02, z], [x1, 1.02, z1], 0.07, 0.07, WHITE, 5); lit.bar([x, 0.62, z], [x1, 0.62, z1], 0.03, 0.03, CYAN, 4);
    }
  }
}

const line = (k: Kit, pts: P3[], r: number, c: number, loop = false) => { for (let i = 0; i < pts.length - (loop ? 0 : 1); i++) k.bar(pts[i], pts[(i + 1) % pts.length], r, r, c, 5); };

/** The way in: two neon surfboards holding up a ribbon and a shield. Lit on both sides, so it reads on the way out too. */
function gate(scene: THREE.Scene, lamps: Lamps, k: Kit, gx: number, gz: number, half: number) {
  const lit = new Kit(), x = 0, z = 0, front = 0.24;
  for (const s of [-1, 1]) {
    const bz = z + s * half, H = 7, edge = (i: number): P3 => { const a = (i / 28) * TAU, y = Math.cos(a); return [front, 0.7 + (H / 2) * (1 + y), bz + Math.sin(a) * 0.95 * (1 - 0.12 * y)]; };
    k.add(new THREE.SphereGeometry(1, 20, 14), INK, { at: [gx, 0.7 + H / 2, gz + bz], scale: [0.2, H / 2, 0.95] }).box(0.8, 0.8, 1.1, DARK, { at: [gx, 0.4, gz + bz] });
    line(lit, Array.from({ length: 28 }, (_, i) => edge(i)), 0.075, PINK, true);
    line(lit, Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * TAU, r = i % 2 ? 0.24 : 0.56; return [front + 0.06, 5.7 + Math.cos(a) * r, bz + Math.sin(a) * r] as P3; }), 0.05, NEON, true);
    // The ribbon sweeps up from the shield, over the board and hangs in a swallowtail.
    const mid = (u: number): [number, number] => [7 + Math.sin(u * Math.PI) * -0.55 + (1 - u) * 0.25, z + s * (3.1 + u * (half - 3.1 + 0.6))];
    for (let i = 0; i < 12; i++) {
      const [y0, z0] = mid(i / 12), [y1, z1] = mid((i + 1) / 12);
      k.box(0.3, 1.15, Math.abs(z1 - z0) + 0.06, 0x4a1c2c, { at: [gx, (y0 + y1) / 2, gz + (z0 + z1) / 2], turn: [-Math.atan2(y1 - y0, z1 - z0) + (s < 0 ? Math.PI : 0), 0, 0] });
      for (const e of [-0.58, 0.58]) lit.bar([front, y0 + e, z0], [front, y1 + e, z1], 0.055, 0.055, NEON, 5);
    }
    const tz = z + s * (half + 0.95);
    k.box(0.3, 2, 0.8, 0x4a1c2c, { at: [gx, 5.9, gz + tz], turn: [s * 0.25, 0, 0] });
    line(lit, [[front, 7.4, tz - s * 0.25], [front, 6.4, tz + s * 0.45], [front, 4.9, tz + s * 0.75], [front, 5.4, tz + s * 0.2], [front, 4.9, tz - s * 0.2], [front, 6.2, tz - s * 0.3]], 0.05, NEON);
  }
  // Shield, wider at the top, with a peak in the middle.
  const rim: [number, number][] = [[-3.7, 9.6], [-1.8, 9.25], [0, 10], [1.8, 9.25], [3.7, 9.6], [2.95, 5], [-2.95, 5]], shape = new THREE.Shape(rim.map(([a, y]) => new THREE.Vector2(a, y)));
  k.add(new THREE.ExtrudeGeometry(shape, { depth: 0.56, bevelEnabled: false }).rotateY(Math.PI / 2), INK, { at: [gx - 0.28, 0, gz] });
  line(lit, rim.map(([a, y]) => [x + 0.36, y, z - a] as P3), 0.08, PINK, true);
  k.box(0.76, 1.5, 8.3, 0x4a1c2c, { at: [gx, 7.25, gz] });
  for (const y of [6.5, 8]) lit.box(0.08, 0.09, 8.3, NEON, { at: [x + 0.4, y, z] });
  letters(lit, "LOS SANTOS", x + 0.4, 8.62, z, 0.1, 0xff9ccb, true);
  letters(lit, "DEL PERRO", x + 0.44, 7.25, z, 0.145, NEON, true);
  letters(lit, "PIER", x + 0.36, 5.78, z, 0.13, NEON, true);
  const neon = lit.geometry();
  for (const front of [true, false]) {
    const mesh = new THREE.Mesh(neon, sided((s) => s[0] > 0 === front));
    mesh.position.set(gx, 0, gz);
    if (!front) mesh.rotation.y = Math.PI;
    scene.add(mesh);
  }
}

/** The big wheel: white steel, long cyan lights along the spokes, and dark tubs under white canopies. */
function wheel(scene: THREE.Scene, lamps: Lamps, k: Kit, lit: Kit, x: number, z: number, R: number): { ride: Ridable; update: Update } {
  const hub = R + 2.4, s2 = Math.SQRT1_2, N = 16, turning = new THREE.Group(), whole = new THREE.Group(), a = new Kit(), e = new Kit();
  k.add(new THREE.CylinderGeometry(4.2, 4.3, 0.3, 28), 0x8d8a90, { at: [x, 0.15, z] }).add(new THREE.CylinderGeometry(3.9, 3.9, 0.06, 28), PALE, { at: [x, 0.33, z] });
  for (const s of [-1, 1]) for (const b of [-1, 1]) k.bar([x + s2 * (s * 1.5 + b * 3.7), 0, z + s2 * (s * 1.5 - b * 3.7)], [x + s2 * s * 1.05, hub, z + s2 * s * 1.05], 0.34, 0.24, WHITE, 8);
  for (let i = 0; i < 16; i++) lit.box(0.3, 0.12, 0.3, i % 2 ? GOLD : CYAN, { at: [x + Math.cos((i / 16) * TAU) * 4.2, 0.2, z + Math.sin((i / 16) * TAU) * 4.2] });
  for (const s of [-0.8, 0.8]) {
    a.add(new THREE.TorusGeometry(R, 0.17, 6, 56), WHITE, { at: [0, 0, s] }).add(new THREE.TorusGeometry(R * 0.9, 0.08, 5, 48), STEEL, { at: [0, 0, s] }).add(new THREE.TorusGeometry(R * 0.36, 0.08, 5, 30), STEEL, { at: [0, 0, s] });
    for (let i = 0; i < N * 2; i++) { const t = (i / (N * 2)) * TAU; a.bar([0, 0, s], [Math.cos(t) * R, Math.sin(t) * R, s], 0.06, 0.05, STEEL, 4); }
  }
  for (let i = 0; i < N; i++) { const t = (i / N) * TAU; a.bar([Math.cos(t) * R, Math.sin(t) * R, -0.8], [Math.cos(t) * R, Math.sin(t) * R, 0.8], 0.08, 0.08, WHITE, 5); }
  // Colour runs outwards along each spoke, as it does at night.
  for (let i = 0; i < N * 2; i++) {
    const t = (i / (N * 2)) * TAU, tint = [CYAN, CYAN, 0x9ff5ea, i % 4 ? GOLD : PINK];
    for (let j = 0; j < 4; j++) { if (i % 2 && j < 1) continue; const d = R * (0.2 + j * 0.2); e.box(R * 0.15, 0.15, 0.12, tint[j], { at: [Math.cos(t) * d, Math.sin(t) * d, 0.9], turn: [0, 0, t] }); }
  }
  a.bar([0, 0, -1.4], [0, 0, 1.4], 0.75, 0.75, WHITE, 16);
  e.add(new THREE.CylinderGeometry(0.62, 0.62, 0.1, 16), 0xbffaff, { at: [0, 0, 1.44], turn: [Math.PI / 2, 0, 0] });
  turning.add(pieces(a, e, lamps));
  const cabins = Array.from({ length: N }, () => {
    const c = new Kit();
    c.add(new THREE.SphereGeometry(0.78, 12, 6, 0, TAU, Math.PI / 2, Math.PI / 2), NAVY, { at: [0, -1, 0], scale: [1, 0.8, 1] }).add(new THREE.TorusGeometry(0.78, 0.07, 5, 16), STEEL, { at: [0, -1, 0], turn: [Math.PI / 2, 0, 0] });
    c.bar([0, -1.5, 0], [0, 0.45, 0], 0.06, 0.06, STEEL, 5).add(new THREE.ConeGeometry(0.95, 0.42, 12), WHITE, { at: [0, 0.42, 0] });
    const m = c.mesh();
    whole.add(m);
    return m;
  });
  whole.add(turning);
  whole.position.set(x, hub, z);
  whole.rotation.y = Math.PI / 4;
  scene.add(whole);
  // In front of the pole, looking out.
  const motion = wheelMotion(N), ride = rideable(motion, [0, -1.72, 0.3]);
  return { ride, update(t, dt) {
    motion.update(dt);
    turning.rotation.z = motion.angle;
    cabins.forEach((c, i) => { const n = motion.angle + (i / N) * TAU; c.position.set(Math.cos(n) * R, Math.sin(n) * R, 0); c.rotation.z = Math.sin(t * 0.9 + i) * 0.05; });
    if (motion.state !== "idle") cabins[motion.cabin].add(ride.seat);
  } };
}

const UP = new THREE.Vector3(0, 1, 0);
/** The coaster: smooth white track with lights along it, running out over the drop beside the pier so the deck stays clear. Its legs go all the way down. */
function coaster(scene: THREE.Scene, k: Kit, lit: Kit, pts: P3[], station: { x: number; z: number; long: number }): { ride: Ridable; update: Update } {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true, "centripetal"), long = curve.getLength(), N = Math.round(long * 1.5);
  const at = (i: number, s: number, dy = 0): P3 => { const u = (((i % N) + N) % N) / N, p = curve.getPointAt(u), side = curve.getTangentAt(u).cross(UP).normalize(); return [p.x + side.x * s, p.y + dy, p.z + side.z * s]; };
  for (let i = 0; i < N; i++) {
    for (const s of [-0.5, 0.5]) k.bar(at(i, s), at(i + 1, s), 0.12, 0.12, RAIL, 6);
    k.bar(at(i, 0, -0.34), at(i + 1, 0, -0.34), 0.16, 0.16, 0x6d7086, 6);
    if (i % 2 === 0) { k.bar(at(i, -0.5), at(i, 0, -0.34), 0.06, 0.06, 0x6d7086, 4).bar(at(i, 0.5), at(i, 0, -0.34), 0.06, 0.06, 0x6d7086, 4); lit.box(0.17, 0.17, 0.17, i % 4 ? PINK : CYAN, { at: at(i, 0.7, -0.05) }); }
    if (i % 12) continue;
    const [x, y, z] = at(i, 0, -0.4);
    const split = Math.min(y, 3);
    k.bar([x, DEEP, z], [x, split, z], 0.62, 0.26, 0x6d7086, 8);
    if (y > split) k.bar([x, split, z], [x, y, z], 0.22, 0.2, WHITE, 8);
    k.add(new THREE.CylinderGeometry(0.62, 0.62, 0.5, 8), TRIM, { at: [x, -3, z] }); lit.add(new THREE.CylinderGeometry(0.65, 0.65, 0.14, 8, 1, true), CYAN, { at: [x, -3, z] });
  }
  // Boarding platform with its sloping blue roof.
  const { x, z, long: l } = station;
  k.box(l, 0.8, 1.3, WOOD, { at: [x, 0.4, z] }).box(l, 0.4, 0.38, 0x6d7086, { at: [x, 0.2, z + 0.84] }).box(l + 0.6, 0.16, 3.6, WHITE, { at: [x, 4, z - 0.9], turn: [0.1, 0, 0] });
  for (const s of [-1, 1]) for (const d of [0.5, -2.4]) k.bar([x + (s * l) / 2, 0, z + d], [x + (s * l) / 2, 3.9, z + d], 0.09, 0.09, BLUE, 6);
  lit.box(l + 0.6, 0.07, 0.05, CYAN, { at: [x, 3.86, z + 0.9] });
  k.add(box(l + 0.8, 1.9, 0.22, 0.12), NAVY, { at: [x, 5.1, z + 0.8] });
  letters(lit, "LEVIATHAN", x, 5.15, z + 0.98, Math.min(0.15, l / 58), 0xd6f6ff);

  const cars = [0, 1, 2, 3].map((i) => {
    const c = new Kit().add(box(1.15, 0.6, 1.7, 0.14), i % 2 ? WHITE : 0xd8372f, { at: [0, 0.5, 0] }).box(0.9, 0.4, 0.22, 0xc62f2a, { at: [0, 0.95, -0.6] }).box(0.9, 0.4, 0.22, 0xc62f2a, { at: [0, 0.95, 0.15] });
    if (!i) c.add(new THREE.SphereGeometry(0.5, 10, 7), 0xf0b429, { at: [0, 0.5, 0.85], scale: [1.05, 0.62, 0.8] });
    // The front seats are kept for the visitor.
    for (const s of [-0.26, 0.26]) for (const d of i ? [-0.35, 0.4] : [-0.35]) c.add(new THREE.SphereGeometry(0.17, 8, 6), [0xd99a6c, 0x8a5637, 0xe0ab80, 0xb97a52][(i + (s > 0 ? 1 : 0) + (d > 0 ? 2 : 0)) % 4], { at: [s, 1.36, d] }).box(0.32, 0.42, 0.24, [0x4b918b, WHITE, 0x5b5872, 0xe06a45][(i * 2 + (d > 0 ? 1 : 0) + (s > 0 ? 2 : 0)) % 4], { at: [s, 1.02, d] });
    const m = c.mesh();
    scene.add(m);
    return m;
  });
  const ahead = new THREE.Vector3();
  // The front car pulls up where the steps are.
  const near = (u: number) => { const p = curve.getPointAt(u); return Math.hypot(p.x - RIDES.coaster.spot.x, p.y - pts[0][1], p.z - pts[0][2]); };
  const stop = Array.from({ length: 1000 }, (_, i) => i / 1000).reduce((a, b) => (near(b) < near(a) ? b : a));
  const motion = coasterMotion(long, stop, (u) => curve.getPointAt(u, ahead).y), ride = rideable(motion, [0, 0.14, 0.34]);
  cars[0].add(ride.seat);
  return { ride, update(_t, dt) {
    motion.update(dt);
    cars.forEach((c, i) => { const u = (motion.at - (i * 1.9) / long + 1) % 1; curve.getPointAt(u, c.position); c.lookAt(ahead.copy(c.position).add(curve.getTangentAt(u))); });
  } };
}

/** The Pleasure Pier entrance: a round pavilion under a layered disc, with gold letters round the front. */
function bigTop(k: Kit, lit: Kit, x: number, z: number, R: number) {
  const top = 4.3, disc = (r1: number, r0: number, h: number, y: number, c: number) => k.add(new THREE.CylinderGeometry(r1, r0, h, 36), c, { at: [x, y, z] }), ring = (r: number, h: number, y: number, c: number) => lit.add(new THREE.CylinderGeometry(r, r, h, 36, 1, true), c, { at: [x, y, z] });
  for (const p of bigTopPosts) { k.bar([p.x, 0, p.z], [p.x, top, p.z], 0.3, 0.2, WHITE, 8); lit.add(new THREE.CylinderGeometry(0.29, 0.31, 0.12, 8, 1, true), PINK, { at: [p.x, 0.5, p.z] }); }
  disc(R + 0.4, R + 0.1, 0.5, top, 0x6d7086); ring(R + 0.42, 0.1, top + 0.12, PINK);
  disc(R + 0.2, R + 0.45, 0.3, top + 1.75, WHITE); disc(R * 0.62, R * 0.86, 0.8, top + 2.3, 0xc8553a); ring(R * 0.8, 0.12, top + 2.05, GOLD); disc(R * 0.26, R * 0.48, 0.6, top + 2.95, WHITE); ring(R * 0.44, 0.1, top + 2.78, PINK);
  k.bar([x, top + 3.2, z], [x, top + 6, z], 0.2, 0.03, STEEL, 6);
  // A dark band all the way round behind the letters, with an inside face too, so the ones on the far side never show through backwards.
  k.add(new THREE.LatheGeometry([[0.5, -0.65], [0.5, 0.65], [0.42, 0.65], [0.42, -0.65]].map(([out, y]) => new THREE.Vector2(R + out, y)), 40), NAVY, { at: [x, top + 0.95, z] });
  const text = "PLEASURE PIER", dot = 0.13, r = R + 0.65;
  for (const middle of [Math.PI / 4, Math.PI * 1.25]) [...text].forEach((ch, i) => {
    if (ch === " ") return;
    const a = middle + ((i - (text.length - 1) / 2) * dot * 6.4) / r;
    lit.add(oneLetter(ch, dot), GOLD, { at: [x + Math.sin(a) * r, top + 0.95, z + Math.cos(a) * r], turn: [0, a, 0] });
  });
}
const oneLetter = (ch: string, dot: number) => { const k = new Kit(); letters(k, ch, 0, 0, 0, dot, 0xffffff); return k.geometry(); };

/** A slim white tower with a ring of red seats that creeps up and drops. */
function dropTower(scene: THREE.Scene, k: Kit, lit: Kit, x: number, z: number, H: number): { ride: Ridable; update: Update } {
  k.add(box(DROP_TOWER.s, 0.5, DROP_TOWER.s, 0.2), 0x6d7086, { at: [x, 0.25, z] }).add(new THREE.CylinderGeometry(0.5, 0.62, H, 14), WHITE, { at: [x, H / 2, z] }).add(new THREE.CylinderGeometry(1.7, 0.9, 0.7, 20), 0x6d7086, { at: [x, H + 0.1, z] }).add(new THREE.CylinderGeometry(0.7, 1.6, 0.6, 20), 0xd8372f, { at: [x, H + 0.75, z] }).bar([x, H + 1, z], [x, H + 3.4, z], 0.16, 0.03, STEEL, 6);
  lit.add(new THREE.CylinderGeometry(1.68, 1.68, 0.12, 20, 1, true), PINK, { at: [x, H + 0.4, z] });
  for (const a of [-1, 1]) for (const b of [-1, 1]) lit.box(0.1, H - 1.4, 0.1, a === b ? PINK : CYAN, { at: [x + a * 0.42, H / 2 + 0.3, z + b * 0.42] });
  const c = new Kit();
  c.add(new THREE.CylinderGeometry(1, 1.2, 0.5, 16), 0x6d7086, { at: [0, 0.6, 0] });
  for (let i = 0; i < 4; i++) for (const s of [-0.62, 0, 0.62]) {
    const a = (i / 4) * TAU, p = (d: number, y: number): P3 => [Math.sin(a) * d + Math.cos(a) * s, y, Math.cos(a) * d - Math.sin(a) * s];
    c.box(0.52, 0.16, 0.52, 0xd8372f, { at: p(1.12, 0.36), turn: [0, a, 0] }).box(0.52, 0.8, 0.14, 0xd8372f, { at: p(0.92, 0.8), turn: [0, a, 0] });
    // The middle seat on the near side is kept for the visitor.
    if (i || s) c.box(0.32, 0.42, 0.2, [0x4b918b, WHITE, 0x5b5872][i % 3], { at: p(1.08, 0.7), turn: [0, a, 0] }).add(new THREE.SphereGeometry(0.16, 7, 5), [0xd99a6c, 0x8a5637, 0xe0ab80][(i + (s ? 1 : 0)) % 3], { at: p(1.08, 1.05) });
  }
  const seats = c.mesh();
  scene.add(seats);
  const motion = towerMotion(), ride = rideable(motion, [0, 0.14, 1.16]);
  seats.add(ride.seat);
  return { ride, update(_t, dt) { motion.update(dt); seats.position.set(x, 0.6 + motion.up * (H - 2.6), z); } };
}

/** A shop with its name in lights, open towards +z. */
function shop(k: Kit, lit: Kit, x0: number, x1: number, z0: number, z1: number, h: number, c: number, name: string, tint = NEON) {
  const w = x1 - x0, x = (x0 + x1) / 2, n = Math.floor(w / 1.4), dot = Math.min(0.13, (w - 1.4) / (name.length * 6 - 1));
  slab(k, [x0, x1, z0, z1], 0, h, 0.8, c); slab(k, [x0 - 0.06, x1 + 0.06, z0, z1 + 0.06], 0, 0.45, 0.8, 0x3a3644);
  for (let i = 0; i < n; i++) lit.box(1.05, 1.5, 0.06, 0xffcf86, { at: [x + (i - (n - 1) / 2) * 1.2, 1.35, z1 + 0.04] });
  slab(k, [x0 - 0.2, x1 + 0.2, z0, z1 + 1], 2.4, 2.64, 1.2, WHITE); slab(lit, [x0 - 0.23, x1 + 0.23, z0, z1 + 1.03], 2.48, 2.55, 1.2, 0xffd59a);
  slab(k, [x0 + 0.5, x1 - 0.5, z0 + 0.3, z1 - 0.3], h, h + 0.4, 0.8, 0x6d7086);
  k.add(box(name.length * 6 * dot + 0.4, dot * 7 + 0.4, 0.16, 0.06), INK, { at: [x, h - 0.5, z1 + 0.1] });
  letters(lit, name, x, h - 0.5, z1 + 0.22, dot, tint);
}

/** The Rusty Pelican, the seafood restaurant at the far end: a glass drum under a wide blue saucer. */
function restaurant(k: Kit, lit: Kit, { x0, x1, z0, z1 }: Rect) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, d = z1 - z0, disc = (r1: number, r0: number, h: number, y: number, c: number) => k.add(new THREE.CylinderGeometry(r1, r0, h, 40), c, { at: [x, y, z], scale: [1, 1, 0.74] }), ring = (r: number, y: number, c: number) => lit.add(new THREE.CylinderGeometry(r, r, 0.12, 40, 1, true), c, { at: [x, y, z], scale: [1, 1, 0.74] });
  slab(k, [x0, x1, z0, z1], 0, 3.4, 1.6, 0x4d6470); slab(k, [x0 - 0.08, x1 + 0.08, z0 - 0.08, z1 + 0.08], 0, 0.5, 1.6, 0x3a3644);
  for (let i = 0; i < 7; i++) if (i !== 3) lit.box(1.1, 1.8, 0.08, 0xffcf86, { at: [x - 3.9 + i * 1.3, 1.7, z1 + 0.02] });
  k.add(box(1.3, 2.5, 0.14, 0.06), 0x2b3a44, { at: [x, 1.25, z1 + 0.03] }); lit.box(1, 2.1, 0.06, 0xffe2ae, { at: [x, 1.2, z1 + 0.1] });
  for (let i = 0; i < 4; i++) lit.box(0.08, 1.8, 1.05, 0xffcf86, { at: [x1 + 0.02, 1.7, z + (i - 1.5) * ((d - 3.2) / 3)] });
  disc(8.4, 7.4, 0.5, 3.6, WHITE); ring(8.44, 3.72, CYAN); disc(5.4, 8, 1.1, 4.4, 0x4a78b8); disc(4.4, 4.6, 0.9, 5.3, 0xcfd3cc); disc(3.4, 4.9, 0.6, 6, 0x4a78b8); ring(4.86, 5.76, 0xffd59a);
  k.add(box(6, 2.5, 0.2, 0.08), NAVY, { at: [x, 7.6, z + 1.6] }).bar([x - 2, 6.2, z + 1.5], [x - 2, 6.6, z + 1.5], 0.08, 0.08, STEEL, 5).bar([x + 2, 6.2, z + 1.5], [x + 2, 6.6, z + 1.5], 0.08, 0.08, STEEL, 5).bar([x, 6.2, z - 0.6], [x, 10.6, z - 0.6], 0.22, 0.03, STEEL, 6);
  letters(lit, "RUSTY\nPELICAN", x, 7.6, z + 1.74, 0.13, 0xd6f6ff);
  // The pelican on its roof, rust all over, with a fish-sized bill.
  const px = x + 4.1, pz = z + 0.7, RUST = 0xb4562c;
  k.add(new THREE.SphereGeometry(0.62, 14, 10), RUST, { at: [px, 7, pz], scale: [1.25, 0.85, 0.85] }).add(new THREE.SphereGeometry(0.5, 12, 8), 0x8a3f22, { at: [px - 0.22, 7.1, pz], scale: [1.4, 0.7, 1.35] }).bar([px + 0.55, 7.1, pz], [px + 0.72, 7.95, pz], 0.2, 0.15, RUST, 10).add(new THREE.SphereGeometry(0.27, 12, 8), 0xf0dcc0, { at: [px + 0.76, 8.05, pz] });
  k.bar([px + 0.9, 8.02, pz], [px + 1.95, 7.7, pz], 0.11, 0.03, 0xe9a83c, 8).add(new THREE.SphereGeometry(0.3, 12, 8), 0xe9863c, { at: [px + 1.3, 7.76, pz], scale: [1.5, 0.75, 0.55], turn: [0, 0, -0.3] }).add(new THREE.SphereGeometry(0.05, 6, 5), NAVY, { at: [px + 0.86, 8.12, pz + 0.22] });
  for (const s of [-1, 1]) k.bar([px, 6.1, pz + s * 0.2], [px, 6.6, pz + s * 0.2], 0.06, 0.06, 0xe9a83c, 6);
  PIER_TABLES.forEach((t, i) => {
    k.add(new THREE.CylinderGeometry(0.62, 0.55, 0.08, 16), PALE, { at: [t.x, 0.78, t.z] }).bar([t.x, 0, t.z], [t.x, 2.4, t.z], 0.1, 0.05, STEEL, 6).add(new THREE.CylinderGeometry(1.35, 1.25, 0.1, 18), [GOLD, 0x4a78b8, 0xd8372f][i % 3], { at: [t.x, 2.45, t.z] });
    for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.26, 0.16, 0.46, 10), 0x6d7086, { at: [t.x + s * 0.95, 0.23, t.z] });
  });
}

/** Coin telescopes, pointed at the skyline. */
function telescope(k: Kit, x: number, z: number) {
  k.add(new THREE.CylinderGeometry(0.24, 0.3, 0.12, 10), DARK, { at: [x, 0.06, z] }).bar([x, 0, z], [x, 1.15, z], 0.08, 0.07, STEEL, 8).add(box(0.28, 0.34, 0.3, 0.05), 0x2f7a8a, { at: [x, 1.25, z] }).bar([x + 0.38, 1.4, z], [x - 0.5, 1.52, z], 0.11, 0.17, STEEL, 10);
}

const TRACK: P3[] = [
  [-72, 1.5, 10.1], [-79, 1.5, 10.1], [-85, 2.6, 9.8], [-92, 6.5, 8.8], [-97.4, 9.4, 4.6], [-97.2, 10, -1.4], [-91.4, 9.2, -5.4], [-84, 7.5, -5], [-76.5, 6.4, -4.6], [-72.2, 5.8, -1], [-72.6, 5.3, 3.2],
  [-77.4, 4.9, 5.4], [-84, 5.2, 4.8], [-88.6, 5.6, 1.4], [-85.6, 5, -1.7], [-79.6, 3.7, -1.2], [-75, 2.6, 1.4], [-71.4, 1.9, 5], [-69.6, 1.6, 8.4],
];

/** Builds the pier into the beach's model and returns what moves on it. */
export function pier(scene: THREE.Scene, k: Kit, lit: Kit, lamps: Lamps, rnd: () => number): { rides: Record<RideId, Ridable>; update: Update } {
  const decks = QUAYS.slice(2), [fair, , end] = decks, way = BOULEVARD;
  overhang(scene, k, lit, fair, [[-56, 13.2], [-56, 33.4], [-75, 13.2], [-75, 33.4]]); overhang(scene, k, lit, decks[1], []); overhang(scene, k, lit, end, [[-95, 25.4], [-95, 38]]);
  rails(k, lit, decks, QUAYS[0].x0 - 0.5);
  // Red plates down the middle of the way, from the gate to the restaurant.
  const long = way.x1 - way.x0, wide = way.z1 - way.z0 - 1.4;
  scene.add(floor(new THREE.PlaneGeometry(long, wide), canvasTexture(long * 8, wide * 12, (c) => {
    c.fillStyle = "#7e4a50"; c.fillRect(0, 0, long * 8, wide * 12);
    for (let x = 0; x < long * 8; x += 24) for (let y = 0; y < wide * 12; y += 24) { c.fillStyle = ["#9a5d5c", "#935655", "#a16463"][Math.floor(rnd() * 3)]; c.fillRect(x, y, 23, 23); }
  }), (way.x0 + way.x1) / 2, 0.03, (way.z0 + way.z1) / 2));
  gate(scene, lamps, k, GATE.x, GATE.z, GATE.half);
  // Slim lights along the outer rail.
  for (let x = fair.x1 - 1; x > end.x1 - 1; x -= 6) { const z = fair.z1 - 0.12; k.bar([x, 0, z], [x, 2.6, z], 0.1, 0.06, STEEL, 6); lit.bar([x, 1.5, z], [x, 2.5, z], 0.09, 0.09, [PINK, CYAN][Math.round((fair.x1 - x) / 6) % 2], 6); }
  PIER_SHOPS.forEach((s, i) => shop(k, lit, s.x0, s.x1, s.z0, s.z1, 3.8, i ? 0x8a5144 : 0x3f6f7c, s.name, i ? GOLD : 0xd6f6ff));
  bigTop(k, lit, BIG_TOP.x, BIG_TOP.z, BIG_TOP.r);
  restaurant(k, lit, RESTAURANT);
  for (const t of TELESCOPES) telescope(k, t.x, t.z);
  const all = {
    wheel: wheel(scene, lamps, k, lit, WHEEL.x, WHEEL.z, WHEEL.r), tower: dropTower(scene, k, lit, DROP_TOWER.x, DROP_TOWER.z, DROP_TOWER.h),
    coaster: coaster(scene, k, lit, TRACK, { x: (BOARDING.x0 + BOARDING.x1) / 2, z: (BOARDING.z0 + BOARDING.z1) / 2 - 0.2, long: BOARDING.x1 - BOARDING.x0 }),
  };
  return { rides: { wheel: all.wheel.ride, tower: all.tower.ride, coaster: all.coaster.ride }, update(t, dt) { for (const f of Object.values(all)) f.update(t, dt); } };
}
