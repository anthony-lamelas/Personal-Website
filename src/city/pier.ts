import * as THREE from "three";
import { letters, sided } from "./letters";
import { BIG_TOP, BOARDING, BOULEVARD, DROP_TOWER, GATE, PIER_SHOPS, PIER_TABLES, QUAYS, RESTAURANT, RIDES, TELESCOPES, WHEEL, bigTopPosts } from "./layout";
import type { Rect } from "./movement";
import { AMBER, CYAN, DARK, PALE, box, floor, pieces } from "./parts";
import { coasterMotion, towerMotion, wheelMotion, type Motion, type Ridable, type RideId } from "./rides";
import { Kit, canvasTexture, glow } from "./toon";

// The pier, after Del Perro Pier in GTA V: neon gate, fairground on one side, and a wide clear way down to the restaurant.
type Lamps = { value: number };
type P3 = [number, number, number];
type Update = (t: number, dt: number) => void;

/** Lets the visitor onto something that moves, sitting at this point of the part they ride in. */
function rideable(motion: Motion, at: P3) {
  const seat = new THREE.Object3D();
  seat.position.set(...at);
  return Object.assign(motion, { seat }) as Ridable;
}

const WHITE = 0xf1ebe2, STEEL = 0xd5d8da, INK = 0x2a1826, PINK = 0xff4f9e, NEON = 0xfff2ea, GOLD = 0xffc23d, RAIL = 0xe8931f, BLUE = 0x2b5fa3, NAVY = 0x27324f;
const SEA = -1.1, WOOD = 0x7a5138, POST = 0x5f4335, TAU = Math.PI * 2;

/** A planked deck on posts. */
function planks(scene: THREE.Scene, k: Kit, p: Rect, rnd: () => number, y = 0) {
  const w = p.x1 - p.x0, d = p.z1 - p.z0, x = (p.x0 + p.x1) / 2, z = (p.z0 + p.z1) / 2;
  scene.add(floor(new THREE.PlaneGeometry(w, d), canvasTexture(w * 24, d * 24, (c) => {
    for (let j = 0; j * 0.4 < w; j++) { c.fillStyle = ["#b08c66", "#a5815d", "#ba9670"][(j * 7 + (j >> 2)) % 3]; c.fillRect(j * 9.6, 0, 9.6, d * 24); c.fillStyle = "#7d5c45"; c.fillRect(j * 9.6, 0, 1.2, d * 24); }
    c.fillStyle = "rgba(60,36,28,.22)"; for (let j = 0; j < w * d * 0.12; j++) c.fillRect(rnd() * w * 24, rnd() * d * 24, 10, 2);
  }), x, y + 0.01, z));
  k.box(w, 0.4, d, WOOD, { at: [x, y - 0.21, z] });
  for (let a = p.x0 + 0.6; a < p.x1; a += 3.4) for (const c of [p.z0 + 0.3, p.z1 - 0.3]) k.bar([a, SEA - 0.8, c], [a, y - 0.3, c], 0.24, 0.22, POST, 7);
}

/** Railings round every edge that has water beyond it. */
function rails(k: Kit, decks: Rect[], land: number) {
  const dry = (x: number, z: number) => x > land || decks.some((r) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1);
  for (const r of decks) for (const [ax, az, bx, bz, ox, oz] of [[r.x0, r.z0, r.x1, r.z0, 0, -1], [r.x0, r.z1, r.x1, r.z1, 0, 1], [r.x0, r.z0, r.x0, r.z1, -1, 0], [r.x1, r.z0, r.x1, r.z1, 1, 0]]) {
    const n = Math.round(Math.hypot(bx - ax, bz - az)), at = (i: number): [number, number] => [ax + ((bx - ax) * i) / n - ox * 0.12, az + ((bz - az) * i) / n - oz * 0.12];
    for (let i = 0; i < n; i++) {
      const [x, z] = at(i), [x1, z1] = at(i + 1);
      if (dry((x + x1) / 2 + ox * 0.5, (z + z1) / 2 + oz * 0.5) || (oz < 0 && r.z0 === QUAYS[2].z0 && x < BOARDING.x1 && x1 > BOARDING.x0)) continue;
      if (i % 2 === 0) k.box(0.14, 1.05, 0.14, 0x8a6a50, { at: [x, 0.52, z] });
      k.bar([x, 1.02, z], [x1, 1.02, z1], 0.07, 0.07, 0xa07a58, 5).bar([x, 0.55, z], [x1, 0.55, z1], 0.035, 0.035, 0x8a6a50, 4);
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
    const mesh = new THREE.Mesh(neon, sided(lamps, (s) => s[0] > 0 === front));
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
/** The coaster: fat orange track with bulbs along it, standing in the water beside the pier so the deck stays clear. */
function coaster(scene: THREE.Scene, k: Kit, lit: Kit, pts: P3[], station: { x: number; z: number; long: number }): { ride: Ridable; update: Update } {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true, "centripetal"), long = curve.getLength(), N = Math.round(long * 1.5);
  const at = (i: number, s: number, dy = 0): P3 => { const u = (((i % N) + N) % N) / N, p = curve.getPointAt(u), side = curve.getTangentAt(u).cross(UP).normalize(); return [p.x + side.x * s, p.y + dy, p.z + side.z * s]; };
  for (let i = 0; i < N; i++) {
    for (const s of [-0.5, 0.5]) k.bar(at(i, s), at(i + 1, s), 0.12, 0.12, RAIL, 6);
    k.bar(at(i, 0, -0.34), at(i + 1, 0, -0.34), 0.16, 0.16, 0xb8651c, 6);
    if (i % 2 === 0) { k.bar(at(i, -0.5), at(i, 0, -0.34), 0.06, 0.06, 0x7a3f1c, 4).bar(at(i, 0.5), at(i, 0, -0.34), 0.06, 0.06, 0x7a3f1c, 4); lit.box(0.17, 0.17, 0.17, [GOLD, PINK, 0x7dff8a, CYAN][(i / 2) % 4], { at: at(i, 0.7, -0.05) }); }
    if (i % 8) continue;
    const [x, y, z] = at(i, 0, -0.4);
    const split = Math.min(y, 3);
    k.bar([x, SEA - 0.8, z], [x, split, z], 0.24, 0.24, BLUE, 8);
    if (y > split) k.bar([x, split, z], [x, y, z], 0.22, 0.2, WHITE, 8);
    k.add(new THREE.CylinderGeometry(0.5, 0.6, 0.7, 8), 0x7d6a6a, { at: [x, SEA + 0.1, z] });
  }
  // Boarding platform with its sloping blue roof, and tentacles round the sign.
  const { x, z, long: l } = station;
  k.box(l, 0.8, 1.3, WOOD, { at: [x, 0.4, z] }).box(l, 0.4, 0.38, 0x8f6446, { at: [x, 0.2, z + 0.84] }).box(l + 0.6, 0.16, 3.6, 0x3f7fc4, { at: [x, 4, z - 0.9], turn: [0.16, 0, 0] });
  for (const s of [-1, 1]) for (const d of [0.5, -2.4]) k.bar([x + (s * l) / 2, 0, z + d], [x + (s * l) / 2, 3.9, z + d], 0.09, 0.09, BLUE, 6);
  k.add(box(l + 0.8, 1.9, 0.22, 0.05), 0x1f4a86, { at: [x, 5.1, z + 0.8] });
  letters(lit, "LEVIATHAN", x, 5.15, z + 0.98, Math.min(0.15, l / 58), 0xd6f6ff);
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const f = (j: number): P3 => [x + s * (l / 2 + 0.2 + Math.sin(j * 0.9) * 0.55), 3.6 + j * 0.34, z + 1]; k.bar(f(i), f(i + 1), 0.26 - i * 0.02, 0.24 - i * 0.02, RAIL, 7); }

  const cars = [0, 1, 2, 3].map((i) => {
    const c = new Kit().add(box(1.15, 0.6, 1.7, 0.14), i ? 0xf0b429 : 0xd8372f, { at: [0, 0.5, 0] }).box(0.9, 0.4, 0.22, 0xc62f2a, { at: [0, 0.95, -0.6] }).box(0.9, 0.4, 0.22, 0xc62f2a, { at: [0, 0.95, 0.15] });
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

/** The Pleasure Pier entrance: a striped big top on a ring of blue columns, with gold letters round the front. */
function bigTop(k: Kit, lit: Kit, x: number, z: number, R: number) {
  const top = 4.3, tints = [0xd9366b, 0x1fa39a, 0xf4bb2e, 0x46ad58];
  for (const p of bigTopPosts) k.bar([p.x, 0, p.z], [p.x, top, p.z], 0.26, 0.26, BLUE, 8);
  for (const y of [top - 0.35, top + 0.35]) k.add(new THREE.TorusGeometry(R + 0.35, 0.12, 6, 40), BLUE, { at: [x, y, z], turn: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 24; i++) { const a = (i / 24) * TAU, b = ((i + 1) / 24) * TAU, r = R + 0.35; k.bar([x + Math.cos(a) * r, top - 0.35, z + Math.sin(a) * r], [x + Math.cos(b) * r, top + 0.35, z + Math.sin(b) * r], 0.05, 0.05, BLUE, 4); lit.add(new THREE.SphereGeometry(0.12, 6, 5), i % 2 ? GOLD : NEON, { at: [x + Math.cos(a) * (r + 0.12), top - 0.4, z + Math.sin(a) * (r + 0.12)] }); }
  for (let i = 0; i < 16; i++) k.add(new THREE.CylinderGeometry(0.06, R + 0.2, R * 0.72, 1, 1, true, (i / 16) * TAU, TAU / 16 + 0.01), tints[i % 4], { at: [x, top + 0.3 + R * 0.36, z] });
  const peak = top + 0.3 + R * 0.72;
  k.add(new THREE.SphereGeometry(0.22, 8, 6), GOLD, { at: [x, peak, z] });
  flag(k, x, peak, z, 2.6);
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

function flag(k: Kit, x: number, y: number, z: number, h: number) {
  k.bar([x, y, z], [x, y + h, z], 0.06, 0.05, WHITE, 6);
  for (let i = 0; i < 7; i++) k.box(1.7, 0.14, 0.05, i % 2 ? WHITE : 0xc23a3a, { at: [x + 0.88, y + h - 0.1 - i * 0.14, z] });
  k.box(0.72, 0.56, 0.08, 0x2d4a8a, { at: [x + 0.4, y + h - 0.31, z] });
}

/** A black and yellow tower with a ring of red seats that creeps up and drops. */
function dropTower(scene: THREE.Scene, k: Kit, lit: Kit, x: number, z: number, H: number): { ride: Ridable; update: Update } {
  k.box(DROP_TOWER.s, 0.5, DROP_TOWER.s, 0x8d8a90, { at: [x, 0.25, z] }).box(0.95, H, 0.95, 0x3a3436, { at: [x, H / 2, z] }).add(box(1.9, 1.3, 1.9, 0.08), 0xe3a92a, { at: [x, H + 0.4, z] }).box(2.1, 0.2, 2.1, 0xb23a2e, { at: [x, H - 0.3, z] });
  for (const a of [-1, 1]) for (const b of [-1, 1]) { k.box(0.24, H, 0.24, 0xe3a92a, { at: [x + a * 0.5, H / 2, z + b * 0.5] }); for (let y = 1.4; y < H - 0.6; y += 1.1) lit.box(0.16, 0.34, 0.16, [GOLD, PINK][Math.round(y / 1.1) % 2], { at: [x + a * 0.6, y, z + b * 0.6] }); }
  const c = new Kit();
  c.box(1.7, 0.5, 1.7, 0xe3a92a, { at: [0, 0.6, 0] });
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
function shop(k: Kit, lit: Kit, x0: number, x1: number, z0: number, z1: number, h: number, c: number, name: string, peak: boolean, tint = NEON) {
  const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2;
  k.box(w, h, d, c, { at: [x, h / 2, z] }).box(w - 0.7, 1.9, 0.1, 0x2b1d24, { at: [x, 1.15, z1 + 0.01] });
  if (peak) k.add(new THREE.CylinderGeometry(w * 0.577, w * 0.577, d + 0.4, 3).rotateX(Math.PI / 2).rotateZ(Math.PI), c, { at: [x, h + w * 0.13, z], scale: [1, 0.45, 1] });
  else for (let i = 0; i < 12; i++) k.box(w / 12 + 0.02, 0.8 + Math.sin(i * 0.9) * 0.4, d, c, { at: [x0 + ((i + 0.5) * w) / 12, h + 0.2, z] });
  for (let i = 0; i < Math.floor(w / 1.4); i++) lit.box(0.95, 1.35, 0.06, 0xffcf86, { at: [x0 + 0.95 + i * ((w - 1.9) / Math.max(1, Math.floor(w / 1.4) - 1)), 1.25, z1 + 0.06] });
  const dot = Math.min(0.13, (w - 0.8) / (name.length * 6 - 1));
  k.box(name.length * 6 * dot + 0.4, dot * 7 + 0.4, 0.14, INK, { at: [x, h - 0.45, z1 + 0.08] });
  letters(lit, name, x, h - 0.45, z1 + 0.2, dot, tint);
  for (let i = 0; i < w; i++) k.box(1, 0.07, 0.8, i % 2 ? WHITE : 0xc8583a, { at: [x0 + i + 0.5, 2.25, z1 + 0.4], turn: [0.35, 0, 0] });
}

/** The seafood restaurant at the far end, under its wide blue roof. */
function restaurant(k: Kit, lit: Kit, { x0, x1, z0, z1 }: Rect) {
  const x = (x0 + x1) / 2, z = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, q = Math.PI / 4, eave = 10, top = 4.6, flat = 0.74, ex = eave * Math.SQRT1_2, tx = top * Math.SQRT1_2;
  k.box(w, 3.4, d, 0x4d6470, { at: [x, 1.7, z] });
  for (let i = 0; i < 7; i++) if (i !== 3) lit.box(1.05, 1.7, 0.08, 0xffcf86, { at: [x - 4.5 + i * 1.5, 1.8, z1 + 0.02] });
  k.box(1.5, 2.5, 0.12, 0x2b3a44, { at: [x, 1.25, z1 + 0.03] });
  lit.box(1.1, 2, 0.06, 0xffe2ae, { at: [x, 1.15, z1 + 0.1] });
  for (let i = 0; i < 4; i++) lit.box(0.08, 1.7, 1.05, 0xffcf86, { at: [x1 + 0.02, 1.8, z - 2.25 + i * 1.5] });
  k.add(new THREE.CylinderGeometry(top, eave, 2.2, 4).rotateY(q), 0x4a78b8, { at: [x, 4.5, z], scale: [1, 1, flat] }).add(new THREE.CylinderGeometry(eave, eave, 0.24, 4).rotateY(q), WHITE, { at: [x, 3.36, z], scale: [1, 1, flat] });
  for (let i = -6; i <= 6; i++) k.bar([x + i, 3.5, z + ex * flat], [x + (i * tx) / ex, 5.62, z + tx * flat], 0.06, 0.05, 0x7aa3d4, 4);
  for (let i = -4; i <= 4; i++) k.bar([x + ex, 3.5, z + i], [x + tx, 5.62, z + (i * tx) / ex], 0.06, 0.05, 0x7aa3d4, 4);
  k.box(5.6, 1.7, 3.8, 0xcfd3cc, { at: [x, 6.1, z] }).box(6, 0.2, 4.2, WHITE, { at: [x, 7, z] }).add(new THREE.CylinderGeometry(1.3, 1.3, 0.2, 24), BLUE, { at: [x + 2.9, 6.5, z], turn: [0, 0, Math.PI / 2] }).box(5.4, 1.25, 0.16, 0x1f4a86, { at: [x, 6.15, z + 1.96] });
  letters(lit, "PEARLS", x, 6.15, z + 2.1, 0.14, 0xd6f6ff);
  lit.add(new THREE.TorusGeometry(1.3, 0.07, 6, 26), CYAN, { at: [x + 3.02, 6.5, z], turn: [0, Math.PI / 2, 0] });
  // A pearl in its shell, on the round sign.
  for (let i = -3; i <= 3; i++) k.bar([x + 3.02, 5.8, z], [x + 3.02, 5.8 + Math.cos(i * 0.36) * 1.15, z + Math.sin(i * 0.36) * 1.15], 0.06, 0.12, WHITE, 5);
  lit.add(new THREE.SphereGeometry(0.24, 10, 7), NEON, { at: [x + 3.12, 5.95, z] });
  k.bar([x - 1.4, 7, z - 0.8], [x - 1.4, 11.4, z - 0.8], 0.09, 0.05, WHITE, 6).bar([x - 2.5, 10, z - 0.8], [x - 0.3, 10, z - 0.8], 0.05, 0.05, WHITE, 5);
  lit.add(new THREE.SphereGeometry(0.16, 7, 5), 0xff5f4a, { at: [x - 1.4, 11.5, z - 0.8] });
  PIER_TABLES.forEach((t, i) => {
    k.add(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 14), PALE, { at: [t.x, 0.78, t.z] }).bar([t.x, 0, t.z], [t.x, 2.4, t.z], 0.06, 0.05, WHITE, 6).add(new THREE.ConeGeometry(1.45, 0.6, 10), [0xf4bb2e, 0x4a78b8, 0xd8372f][i % 3], { at: [t.x, 2.55, t.z] });
    for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.24, 0.2, 0.46, 9), WOOD, { at: [t.x + s * 0.95, 0.23, t.z] });
  });
}

/** Coin telescopes, pointed out to sea. */
function telescope(k: Kit, x: number, z: number) {
  k.add(new THREE.CylinderGeometry(0.24, 0.3, 0.12, 10), DARK, { at: [x, 0.06, z] }).bar([x, 0, z], [x, 1.15, z], 0.08, 0.07, STEEL, 8).add(box(0.28, 0.34, 0.3, 0.05), 0x2f7a8a, { at: [x, 1.25, z] }).bar([x + 0.38, 1.4, z], [x - 0.5, 1.52, z], 0.11, 0.17, STEEL, 10);
}

const TRACK: P3[] = [
  [-72, 1.5, 10.1], [-79, 1.5, 10.1], [-85, 2.6, 9.8], [-92, 6.5, 8.8], [-97.4, 9.4, 4.6], [-97.2, 10, -1.4], [-91.4, 9.2, -5.4], [-84, 7.5, -5], [-76.5, 6.4, -4.6], [-72.2, 5.8, -1], [-72.6, 5.3, 3.2],
  [-77.4, 4.9, 5.4], [-84, 5.2, 4.8], [-88.6, 5.6, 1.4], [-85.6, 5, -1.7], [-79.6, 3.7, -1.2], [-75, 2.6, 1.4], [-71.4, 1.9, 5], [-69.6, 1.6, 8.4],
];

/** Builds the pier into the harbour's model and returns what moves on it. */
export function pier(scene: THREE.Scene, k: Kit, lit: Kit, lamps: Lamps, rnd: () => number): { rides: Record<RideId, Ridable>; update: Update } {
  const decks = QUAYS.slice(2), [fair, , end] = decks, way = BOULEVARD;
  for (const d of decks) planks(scene, k, d, rnd);
  rails(k, decks, QUAYS[0].x0 - 0.5);
  // Red brick down the middle of the way, from the gate to the restaurant.
  const long = way.x1 - way.x0, wide = way.z1 - way.z0 - 1.4;
  scene.add(floor(new THREE.PlaneGeometry(long, wide), canvasTexture(long * 8, wide * 12, (c) => {
    c.fillStyle = "#8f5548"; c.fillRect(0, 0, long * 8, wide * 12);
    for (let y = 0; y < wide * 12; y += 4) for (let x = (y / 4) % 2 ? 0 : -5; x < long * 8; x += 10) { c.fillStyle = ["#9c5f50", "#87493f", "#a3685a"][Math.floor(rnd() * 3)]; c.fillRect(x, y, 9, 3); }
  }), (way.x0 + way.x1) / 2, 0.03, (way.z0 + way.z1) / 2));
  gate(scene, lamps, k, GATE.x, GATE.z, GATE.half);
  // Bulbs strung along the seaward rail.
  for (let x = fair.x1 - 1; x > end.x1 - 1; x -= 6) {
    const z = fair.z1 - 0.12;
    k.bar([x, 0, z], [x, 4.4, z], 0.08, 0.06, DARK, 6);
    if (x - 6 > end.x1 - 1) for (let j = 1; j < 9; j++) lit.add(new THREE.SphereGeometry(0.12, 6, 5), j % 2 ? 0xffe0a0 : NEON, { at: [x - (6 * j) / 9, 4.3 - Math.sin((j / 9) * Math.PI) * 0.7, z] });
  }
  PIER_SHOPS.forEach((s, i) => shop(k, lit, s.x0, s.x1, s.z0, s.z1, 3.8, i ? 0x3a8a55 : 0x2f7a4a, s.name, !i, i ? GOLD : 0xd6f6ff));
  bigTop(k, lit, BIG_TOP.x, BIG_TOP.z, BIG_TOP.r);
  restaurant(k, lit, RESTAURANT);
  for (const t of TELESCOPES) telescope(k, t.x, t.z);
  const all = {
    wheel: wheel(scene, lamps, k, lit, WHEEL.x, WHEEL.z, WHEEL.r), tower: dropTower(scene, k, lit, DROP_TOWER.x, DROP_TOWER.z, DROP_TOWER.h),
    coaster: coaster(scene, k, lit, TRACK, { x: (BOARDING.x0 + BOARDING.x1) / 2, z: (BOARDING.z0 + BOARDING.z1) / 2 - 0.2, long: BOARDING.x1 - BOARDING.x0 }),
  };
  return { rides: { wheel: all.wheel.ride, tower: all.tower.ride, coaster: all.coaster.ride }, update(t, dt) { for (const f of Object.values(all)) f.update(t, dt); } };
}
