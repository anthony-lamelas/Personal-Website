import * as THREE from "three";
import { dress } from "./dress";
import { ROAD, SHOPS, SQUARE, STREET, TABLES, TRUCKS } from "./layout";
import { letters } from "./letters";
import type { Vec } from "./movement";
import { AMBER, CORAL, COPPER, CYAN, DARK, LEAF, PALE, STONE, TEAL, TRIM, box, deck, openings, paving, pieces, rear } from "./parts";
import { Kit, glow, painted, seeded } from "./toon";

const CREAM = 0xf0e2c8;
const shade = (c: number, by: number) => new THREE.Color(c).multiplyScalar(by).getHex();

function shop(k: Kit, lit: Kit, { x0, x1, z0, z1, h, c, kind }: (typeof SHOPS)[number], rnd: () => number) {
  const w = x1 - x0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, d = z1 - z0, dark = shade(c, 0.62), cinema = kind === "cinema";
  k.box(w - 0.1, h, d, c, { at: [x, h / 2, z] }).box(w, 0.35, d + 0.1, dark, { at: [x, 0.17, z] }).add(box(w + 0.1, 0.35, d + 0.5, 0.06), PALE, { at: [x, h, z] }).box(w - 0.3, 0.3, 0.3, dark, { at: [x, h - 0.32, z1 + 0.05] });
  // Shop window, door and what's on show.
  lit.box(w - 2.6, 1.5, 0.06, 0xffc878, { at: [x - 0.75, 1.35, z1 + 0.02] }).box(0.8, 1.1, 0.06, 0xffdca0, { at: [x1 - 1.05, 1.5, z1 + 0.06] });
  k.box(1.1, 2.1, 0.1, dark, { at: [x1 - 1.05, 1.05, z1 + 0.02] }).box(w - 2.4, 0.16, 0.4, COPPER, { at: [x - 0.75, 0.55, z1 + 0.15] });
  for (let i = 0; i <= 3; i++) k.box(0.09, 1.6, 0.12, dark, { at: [x0 + 0.55 + (i * (w - 2.6)) / 3, 1.35, z1 + 0.06] });
  for (let i = 0; i < Math.floor((w - 2.8) / 0.55); i++) {
    const px = x0 + 0.95 + i * 0.55, tint = [CORAL, TEAL, 0xd9a84a, CREAM, 0x8a5d74][Math.floor(rnd() * 5)];
    if (kind === "flowers") k.add(new THREE.ConeGeometry(0.16, 0.3, 7), COPPER, { at: [px, 0.82, z1 + 0.32], turn: [Math.PI, 0, 0] }).add(new THREE.IcosahedronGeometry(0.21, 1), i % 2 ? [0xff8f6b, 0xffd9a0, 0xe98aa8][i % 3] : LEAF[i % 4], { at: [px, 1.08, z1 + 0.32] });
    else if (kind === "books") k.box(0.4, 0.3 + rnd() * 0.25, 0.2, tint, { at: [px, 0.82, z1 + 0.28] });
    else if (kind === "records") k.add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 14), i % 2 ? 0x2a2429 : tint, { at: [px, 1.35 + (i % 2) * 0.4, z1 + 0.09], turn: [Math.PI / 2, 0, 0] });
    else k.add(box(0.32, 0.22 + rnd() * 0.16, 0.26, 0.04), tint, { at: [px, 0.78, z1 + 0.28] });
  }
  if (cinema) {
    // Marquee with running bulbs.
    k.add(box(w - 0.6, 1.3, 1.9, 0.08), DARK, { at: [x, 3.3, z1 + 0.95] });
    k.box(w - 1, 0.95, 0.06, 0x8a2f2a, { at: [x, 3.3, z1 + 1.92] }).box(0.06, 0.95, 1.6, 0x8a2f2a, { at: [x1 - 0.27, 3.3, z1 + 0.95] });
    letters(lit, "NOW PLAYING", x, 3.3, z1 + 1.98, 0.1, 0xffe9b8);
    for (let i = 0; i < 14; i++) for (const y of [2.72, 3.88]) lit.box(0.12, 0.12, 0.08, i % 2 ? AMBER : 0xfff0c8, { at: [x - (w - 1) / 2 + (i * (w - 1)) / 13, y, z1 + 1.93] });
    k.add(box(1.5, 7.4, 0.5, 0.08), 0x7a2f2a, { at: [x, 7.6, z1 + 0.5] });
    [..."CINEMA"].forEach((ch, i) => letters(lit, ch, x, 10.3 - i * 1.12, z1 + 0.8, 0.14, 0xffd890));
  } else {
    const n = Math.round(w / 0.62);
    for (let i = 0; i < n; i++) k.box(w / n + 0.01, 0.08, 1.5, i % 2 ? CREAM : dark, { at: [x0 + ((i + 0.5) * w) / n, 2.62, z1 + 0.68], turn: [0.36, 0, 0] }).box(w / n + 0.01, 0.24, 0.05, i % 2 ? CREAM : dark, { at: [x0 + ((i + 0.5) * w) / n, 2.26, z1 + 1.38] });
    const name = kind.toUpperCase();
    k.box(name.length * 0.78 + 0.5, 1.15, 0.14, 0x33222e, { at: [x, 3.55, z1 + 0.1] });
    letters(lit, name, x, 3.55, z1 + 0.2, 0.13, 0xffd890);
  }
  // Rooms above, seen from the street and from the end of the row.
  for (let y = 5; y < h - 0.6; y += 1.9) for (let a = x0 + 1.1; a < x1 - 0.5; a += 1.5) { const on = rnd() > 0.35; if (cinema && Math.abs(a - x) < 1.4) continue; (on ? lit : k).box(0.8, 1.05, 0.06, on ? 0xffb35a : 0x43353f, { at: [a, y, z1 + 0.02] }); k.box(0.95, 0.12, 0.26, PALE, { at: [a, y - 0.6, z1 + 0.1] }); if (rnd() > 0.5) for (let j = 0; j < 3; j++) k.add(new THREE.IcosahedronGeometry(0.14, 0), j % 2 ? 0xff8f6b : LEAF[j], { at: [a - 0.25 + j * 0.25, y - 0.46, z1 + 0.18] }); }
  for (let y = 1.7; y < h - 0.6; y += 1.9) for (let a = z0 + 1.6; a < z1 - 1; a += 2) (rnd() > 0.4 ? lit : k).box(0.06, 1, 0.85, 0xf09a45, { at: [x1 - 0.03, y, a] });
  rear(k, lit, { x0: x0 + 0.04, x1, z0, z1 }, { from: 1.7, to: h - 0.9, frame: PALE });
  k.add(box(1.2, 0.7, 1, 0.06), 0x8d8589, { at: [x - w * 0.2, h + 0.5, z] }).bar([x + w * 0.25, h, z - 1], [x + w * 0.25, h + 1.5, z - 1], 0.17, 0.17, COPPER, 8);
}

function truck(k: Kit, lit: Kit, { x, z, c }: (typeof TRUCKS)[number], i: number) {
  k.add(box(4.6, 2, 2.1, 0.22), c, { at: [x, 1.55, z] }).add(box(4.64, 0.5, 2.14, 0.1), CREAM, { at: [x, 0.95, z] }).add(box(1, 1.1, 1.9, 0.2), shade(c, 0.7), { at: [x + 2.35, 1.2, z] });
  k.box(4.3, 0.24, 1.8, DARK, { at: [x, 0.5, z] });
  lit.box(3.9, 0.08, 0.24, CYAN, { at: [x, 0.34, z + 0.7] }).box(2.6, 0.95, 0.05, 0xffd48a, { at: [x - 0.4, 1.85, z + 1.06] });
  k.box(2.9, 0.09, 0.55, 0xb98a5a, { at: [x - 0.4, 1.3, z + 1.3] });
  for (let j = 0; j < 7; j++) k.box(0.44, 0.07, 1.25, j % 2 ? CREAM : c, { at: [x - 1.72 + j * 0.44, 2.6, z + 1.6], turn: [0.25, 0, 0] });
  // What they sell, standing on the roof.
  if (i === 0) k.add(new THREE.CylinderGeometry(0.75, 0.5, 0.5, 14), CREAM, { at: [x - 0.4, 2.85, z] }).add(new THREE.SphereGeometry(0.62, 12, 6, 0, 7, 0, 1.6), 0xe0ab50, { at: [x - 0.4, 3.02, z], scale: [1, 0.4, 1] }).bar([x - 0.2, 3.1, z], [x + 0.7, 3.9, z - 0.2], 0.05, 0.04, 0x7a4c33, 5);
  if (i === 1) { k.add(new THREE.ConeGeometry(0.42, 1.1, 12), 0xd9a84a, { at: [x - 0.4, 3.15, z], turn: [Math.PI, 0, 0] }); [0xf5c9b8, CREAM, 0x8fd0b8].forEach((t, j) => k.add(new THREE.SphereGeometry(0.4 - j * 0.05, 12, 8), t, { at: [x - 0.4, 3.85 + j * 0.42, z] })); }
  if (i === 2) k.add(new THREE.SphereGeometry(0.7, 14, 6, 0, 7, 0, 1.6), 0xd08a40, { at: [x - 0.4, 3.15, z], scale: [1, 0.7, 1] }).add(new THREE.CylinderGeometry(0.76, 0.76, 0.16, 14), LEAF[2], { at: [x - 0.4, 3.12, z] }).add(new THREE.CylinderGeometry(0.72, 0.72, 0.2, 14), 0x7a3f2a, { at: [x - 0.4, 2.95, z] }).add(new THREE.CylinderGeometry(0.7, 0.6, 0.24, 14), 0xd08a40, { at: [x - 0.4, 2.76, z] });
}

/** High street: a row of shops, a road with hover vans, food trucks and a square with a clock. */
export function street(scene: THREE.Scene, lamps: { value: number }) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(151), W = STREET.x1 - STREET.x0, D = STREET.z1 - STREET.z0, mid = (ROAD.z0 + ROAD.z1) / 2;
  deck(scene, k, lit, STREET, openings(STREET), paving(W, D, 71, (c, s) => {
    const X = (v: number) => (v - STREET.x0) * s, Z = (v: number) => (v - STREET.z0) * s, R = (ROAD.z1 - ROAD.z0) * s;
    c.fillStyle = "#54484f"; c.beginPath(); c.roundRect(X(30.4), Z(ROAD.z0), 83.2 * s, R, 3.6 * s); c.fill();
    c.strokeStyle = "#d8c5b2"; c.lineWidth = 0.3 * s; c.stroke();
    c.fillStyle = "#e0a83c"; for (let x = 35; x < 110; x += 3) c.fillRect(X(x), Z(mid) - 0.09 * s, 1.6 * s, 0.18 * s);
    // Crossings.
    c.fillStyle = "#e8dcc8"; for (const x of [49, 76, 104]) for (let i = 0; i < 7; i++) c.fillRect(X(x), Z(ROAD.z0 + 0.45 + i * 1.02), 3 * s, 0.55 * s);
  }, 32), rnd);
  for (const s of SHOPS) shop(k, lit, s, rnd);
  TRUCKS.forEach((t, i) => truck(k, lit, t, i));
  TABLES.forEach(({ x, z }, i) => {
    k.add(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 14), PALE, { at: [x, 0.78, z] }).bar([x, 0, z], [x, 0.78, z], 0.07, 0.07, DARK, 6).bar([x, 0.8, z], [x, 2.3, z], 0.04, 0.04, DARK, 5);
    for (let j = 0; j < 8; j++) { const a = (j / 8) * 6.283 + 0.39; k.add(new THREE.CylinderGeometry(0.02, 1.25, 0.42, 1, 1, true, a - 0.4, 0.8), j % 2 ? CREAM : [CORAL, TEAL, 0xe0ac38][i % 3], { at: [x, 2.4, z] }); }
    for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.24, 0.2, 0.46, 9), COPPER, { at: [x + s * 0.95, 0.23, z] });
    k.add(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 8), CREAM, { at: [x + 0.25, 0.89, z + 0.1] });
  });
  // Clock tower in the square.
  const { x, z, r } = SQUARE;
  k.add(new THREE.CylinderGeometry(r, r + 0.2, 0.3, 28), STONE, { at: [x, 0.15, z] }).add(new THREE.CylinderGeometry(r - 0.7, r - 0.6, 0.3, 24), PALE, { at: [x, 0.42, z] });
  k.add(box(2.1, 1.4, 2.1, 0.08), TRIM, { at: [x, 1.2, z] }).add(box(1.5, 5, 1.5, 0.08), 0x86696f, { at: [x, 4.2, z] }).add(box(2, 0.3, 2, 0.06), PALE, { at: [x, 6.6, z] }).add(box(1.8, 1.8, 1.8, 0.08), 0x7a6069, { at: [x, 7.6, z] }).add(box(2.2, 0.26, 2.2, 0.06), COPPER, { at: [x, 8.6, z] }).add(new THREE.ConeGeometry(1.5, 2, 4).rotateY(Math.PI / 4), TEAL, { at: [x, 9.7, z] }).bar([x, 10.6, z], [x, 11.6, z], 0.06, 0.02, PALE, 5);
  lit.box(1.35, 1.35, 0.06, 0xffe8b8, { at: [x, 7.6, z + 0.92] }).box(0.06, 1.35, 1.35, 0xffe8b8, { at: [x + 0.92, 7.6, z] });
  k.box(0.1, 0.5, 0.04, DARK, { at: [x, 7.8, z + 0.97] }).box(0.38, 0.1, 0.04, DARK, { at: [x + 0.15, 7.6, z + 0.97] }).box(0.04, 0.5, 0.1, DARK, { at: [x + 0.97, 7.8, z] }).box(0.04, 0.1, 0.38, DARK, { at: [x + 0.97, 7.6, z - 0.15] });
  for (const y of [2.8, 4, 5.2]) lit.box(0.4, 0.7, 0.05, 0xffb35a, { at: [x, y, z + 0.77] }).box(0.05, 0.7, 0.4, 0xffb35a, { at: [x + 0.77, y, z] });
  dress(k, lit, STREET, rnd);
  scene.add(pieces(k, lit, lamps));

  // Hover vans going round and round the road.
  const a = new Kit(), b = new Kit();
  a.add(box(2.9, 1.25, 1.5, 0.22), 0xffffff, { at: [-0.25, 1.05, 0] }).add(box(1.1, 0.85, 1.42, 0.2), 0xe8e0d4, { at: [1.55, 0.85, 0] }).add(box(0.5, 0.5, 1.3, 0.1), 0x3b4356, { at: [1.75, 1.12, 0] }).box(3.6, 0.2, 1.3, 0x55505c, { at: [0.1, 0.4, 0] });
  b.box(3, 0.08, 0.22, 0x9fe8ff, { at: [0, 0.28, 0.45] }).box(3, 0.08, 0.22, 0x9fe8ff, { at: [0, 0.28, -0.45] }).box(0.06, 0.18, 0.3, 0xfff0c8, { at: [2.1, 0.72, 0.45] }).box(0.06, 0.18, 0.3, 0xfff0c8, { at: [2.1, 0.72, -0.45] }).box(0.06, 0.16, 1.1, 0xff5530, { at: [-1.72, 0.75, 0] });
  const tint = [0xd9583c, 0x4f8a86, 0xe0a03c, 0x8a7fae], count = tint.length;
  const body = new THREE.InstancedMesh(a.geometry(), painted({ vertexColors: true }), count), lights = new THREE.InstancedMesh(b.geometry(), glow(lamps, 0xffffff, { vertexColors: true }), count);
  tint.forEach((c, i) => body.setColorAt(i, new THREE.Color(c)));
  body.castShadow = body.receiveShadow = true;
  body.frustumCulled = lights.frustumCulled = false;
  scene.add(body, lights);
  const rad = 1.95, left = 34.4, long = 75, lap = 2 * long + 2 * Math.PI * rad, vans = tint.map((_, i) => ({ s: (i * lap) / count, v: 5, x: 0, z: 0 }));
  const spot = (s: number) => {
    const d = ((s % lap) + lap) % lap, bend = Math.PI * rad;
    if (d < long) return { x: left + d, z: mid + rad, a: 0 };
    if (d < long + bend) { const t = (d - long) / rad; return { x: left + long + Math.sin(t) * rad, z: mid + Math.cos(t) * rad, a: t }; }
    if (d < 2 * long + bend) return { x: left + long - (d - long - bend), z: mid - rad, a: Math.PI };
    const t = (d - 2 * long - bend) / rad; return { x: left - Math.sin(t) * rad, z: mid - Math.cos(t) * rad, a: Math.PI + t };
  };
  const o = new THREE.Object3D();
  return {
    vans: vans as Vec[],
    /** Vans wait for anyone standing in the road ahead. */
    update(t: number, dt: number, people: Vec[]) {
      vans.forEach((v, i) => {
        const now = spot(v.s), ahead = spot(v.s + 3.6), wait = people.some((p) => Math.hypot(p.x - ahead.x, p.z - ahead.z) < 2.1);
        v.v += ((wait ? 0 : 5) - v.v) * (1 - Math.exp(-(wait ? 9 : 2) * dt));
        v.s += v.v * dt; v.x = now.x; v.z = now.z;
        o.position.set(now.x, Math.sin(t * 2.2 + i * 2) * 0.05, now.z);
        o.rotation.y = now.a;
        o.updateMatrix();
        body.setMatrixAt(i, o.matrix); lights.setMatrixAt(i, o.matrix);
      });
      body.instanceMatrix.needsUpdate = lights.instanceMatrix.needsUpdate = true;
    },
  };
}
