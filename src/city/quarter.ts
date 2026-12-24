import * as THREE from "three";
import { glyph, slab, tower } from "./blocks";
import { HOUSES, MYSTERY, QUARTER, QUARTER_CLUTTER } from "./layout";
import { CORAL, CYAN, DARK, box, deck, openings, pieces, weather } from "./parts";
import { kits } from "./stores";
import { Kit, canvasTexture, glow, seeded } from "./toon";

/** Dark, damp deck plates, with a lit gutter down the middle of the alley. */
function plates(w: number, d: number) {
  const s = 40, rnd = seeded(101);
  return canvasTexture(w * s, d * s, (c) => {
    c.fillStyle = "#3d3946"; c.fillRect(0, 0, w * s, d * s);
    for (let j = 0; j * 2 < d; j++) for (let i = -1; i * 2.6 < w; i++) { c.fillStyle = ["#5d5764", "#57515f", "#635c68"][Math.floor(rnd() * 3)]; c.fillRect((i * 2.6 + (j % 2) * 1.3) * s + 1, j * 2 * s + 1, 2.6 * s - 2, 2 * s - 2); }
    c.fillStyle = "#322e3b"; c.fillRect((1.9 - QUARTER.x0 - 0.25) * s, 0, 0.5 * s, d * s);
  });
}

/** The old quarter: a neon-lit alley where showers blow through, and a box somebody left behind. */
export function quarter(scene: THREE.Scene, lamps: { value: number }, air: { value: THREE.Color }, time: { value: number }) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(103);
  deck(scene, k, lit, QUARTER, openings(QUARTER), plates(QUARTER.x1 - QUARTER.x0, QUARTER.z1 - QUARTER.z0), rnd);

  const u = kits();
  HOUSES.forEach(({ x0, x1, z0, z1, h, c }, i) => {
    if (i === 2) { slab(k, [x0, x1, z0, z1], 0, h, 0.4, c); slab(lit, [x0 - 0.02, x1 + 0.02, z0 - 0.02, z1 + 0.02], h - 0.7, h - 0.6, 0.42, 0xffb050); return; }
    if (i === 3) return;
    tower(u, { at: [x0, x1, z0, z1], from: 0, to: h, r: 1.2, c, crown: i ? "drum" : undefined }, rnd);
  });
  k.take(u.k); lit.take(u.lit);
  // Doors with a lit frame, and tall signs in letters nobody here can read.
  const door = (x: number, z: number, c: number) => { k.box(0.12, 2.1, 1.3, 0x2c2933, { at: [x + 0.05, 1.05, z] }); lit.box(0.05, 0.07, 1.3, c, { at: [x + 0.13, 2.1, z] }); for (const e of [-1, 1]) lit.box(0.05, 2.1, 0.07, c, { at: [x + 0.13, 1.05, z + e * 0.63] }); };
  door(-4, 27.6, CORAL); door(-5, 34.6, CYAN);
  const sign = (x: number, y: number, z: number, n: number, c: number) => {
    const h = n * 0.86 + 0.3;
    k.add(box(1, h, 0.26, 0.06), 0x2c2933, { at: [x + 0.75, y, z] }); for (const e of [-1, 1]) { k.box(0.5, 0.08, 0.08, 0x9aa0ab, { at: [x + 0.2, y + e * h * 0.3, z] }); lit.box(0.06, h - 0.1, 0.05, c, { at: [x + 0.75 + e * 0.43, y, z + 0.13] }); }
    for (let i = 0; i < n; i++) glyph(lit, n + i * 3, x + 0.75, y + h / 2 - 0.58 - i * 0.86, z + 0.15, 0.13, c);
  };
  sign(-4, 4, 30, 3, CORAL); sign(-5, 5.6, 36.8, 4, CYAN);
  // Noodle bar: a drum of light under a wide disc.
  { const h = HOUSES[3], x = (h.x0 + h.x1) / 2, z = (h.z0 + h.z1) / 2;
    slab(k, [h.x0, h.x1, h.z0, h.z1], 0, 2.6, 1.6, h.c); slab(k, [h.x0 - 0.1, h.x1 + 0.1, h.z0 - 0.1, h.z1 + 0.1], 0, 0.95, 1.6, 0x8a3f34); slab(k, [h.x0 - 0.3, h.x1 + 0.3, h.z0 - 0.3, h.z1 + 1.1], 0.95, 1.06, 1.8, 0xe6d2b0);
    slab(lit, [h.x0 + 0.9, h.x1 - 0.9, h.z1 - 0.2, h.z1 + 0.06], 1.25, 2.4, 0.1, 0xffc272);
    slab(k, [h.x0 - 0.5, h.x1 + 0.4, h.z0 - 0.3, h.z1 + 1.3], 2.7, 3, 2, 0xc2563e); slab(lit, [h.x0 - 0.54, h.x1 + 0.44, h.z0 - 0.34, h.z1 + 1.34], 2.8, 2.88, 2, 0xffd59a); slab(k, [x - 2, x + 2, z - 1.2, z + 1.2], 3, 3.4, 1, 0x8a3f34);
    for (const e of [-1.6, 0, 1.6]) k.add(new THREE.CylinderGeometry(0.24, 0.16, 0.5, 10), 0x6d7086, { at: [x + e, 0.25, h.z1 + 1.5] }); }
  // Two hover carts, and a few canisters.
  QUARTER_CLUTTER.forEach(({ x, z, s }, i) => {
    if (s > 2) {
      const c = i ? 0x3f7f96 : 0xc98a3c;
      k.add(box(2, 0.7, 1.7, 0.2), 0x5b5e70, { at: [x, 0.7, z] }).bar([x + 0.8, 1, z], [x + 0.8, 2.3, z], 0.08, 0.06, DARK, 6).add(new THREE.CylinderGeometry(1.35, 1.25, 0.12, 20), c, { at: [x, 2.34, z] });
      lit.add(new THREE.CylinderGeometry(1.33, 1.33, 0.05, 20, 1, true), 0xffc070, { at: [x, 2.28, z] }).box(1.6, 0.05, 1.3, CYAN, { at: [x, 0.33, z] });
      for (let j = 0; j < 4; j++) k.add(new THREE.SphereGeometry(0.2, 8, 6), [0xe0703c, 0x8aa84a, 0xe0ac38][j % 3], { at: [x - 0.6 + j * 0.4, 1.12, z + (j % 2) * 0.3 - 0.1] });
    } else if (i < 5 || i === 7) { k.add(new THREE.CylinderGeometry(s * 0.4, s * 0.4, s, 12), i % 2 ? 0x8a5144 : 0x5b5e70, { at: [x, s / 2, z] }); lit.add(new THREE.CylinderGeometry(s * 0.41, s * 0.41, 0.06, 12, 1, true), 0xffb050, { at: [x, s * 0.72, z] }); }
    else k.add(box(s * 0.95, s * 0.8, s * 0.95, 0.12), 0x5b5e70, { at: [x, s * 0.4, z], turn: [0, 0.2, 0] });
  });
  // Two ribs of light over the alley.
  for (const [z, x0, x1, y] of [[32, -4.4, 7.6, 4.4], [40.4, -11.4, 11.6, 5.3]]) {
    const n = 12, p = (i: number): [number, number, number] => [x0 + ((x1 - x0) * i) / n, y + Math.sin((i / n) * Math.PI) * 0.9, z];
    k.bar([x1, 0, z], [x1, y, z], 0.12, 0.08, DARK, 6);
    for (let i = 0; i < n; i++) { const [ax, ay] = p(i), [bx, by] = p(i + 1); k.bar([ax, ay, z], [bx, by, z], 0.1, 0.1, DARK, 6); lit.bar([ax, ay - 0.12, z], [bx, by - 0.12, z], 0.045, 0.045, 0xffa860, 4); }
  }
  // The box, alone under one warm lamp on a bent pole.
  const { x, z } = MYSTERY;
  k.add(box(0.75, 0.62, 0.75, 0.05), 0xb98a58, { at: [x, 0.42, z], turn: [0, 0.3, 0] }).box(0.16, 0.02, 0.76, 0xe0c890, { at: [x, 0.74, z], turn: [0, 0.3, 0] }).add(new THREE.CylinderGeometry(0.62, 0.7, 0.07, 16), DARK, { at: [x, 0.04, z] });
  lit.add(new THREE.CylinderGeometry(0.64, 0.64, 0.04, 16, 1, true), 0xffc070, { at: [x, 0.09, z] });
  k.bar([x - 0.8, 0, z - 0.8], [x - 0.8, 3.4, z - 0.8], 0.07, 0.05, DARK, 6).bar([x - 0.8, 3.4, z - 0.8], [x, 3.6, z], 0.05, 0.05, DARK, 6).add(new THREE.ConeGeometry(0.42, 0.34, 12, 1), DARK, { at: [x, 3.45, z] });
  lit.add(new THREE.SphereGeometry(0.17, 8, 6), 0xffcf80, { at: [x, 3.24, z] });
  scene.add(pieces(k, lit, lamps));

  // Puddles catching the light.
  const shine = canvasTexture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(0.7, "rgba(255,255,255,.3)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const spots = [[0.5, 28.4, 2.4, 0xff8a50], [3.6, 34, 3, 0xffa550], [-1, 40.4, 3.4, 0xff9a55], [6.6, 39.4, 2.6, 0x62c8d8], [-5.4, 42.6, 2.4, 0xffb866], [4.6, 45, 2.8, 0xffa550], [x, z + 0.2, 4.6, 0xffb050], [10, 32.6, 3.4, 0xffa550]];
  const puddles = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow(lamps, 0xffffff, { map: shine, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), spots.length), m = new THREE.Matrix4(), c = new THREE.Color();
  spots.forEach(([px, pz, s, color], i) => { puddles.setMatrixAt(i, m.makeScale(s, 1, s * 0.6).setPosition(px, 0.03, pz)); puddles.setColorAt(i, c.set(color)); });
  const wet = { value: 0 }, falling = { value: 0 }, rain = weather(time, air, QUARTER, "rain", 520, 7, falling);
  puddles.material = glow(wet, 0xffffff, { map: shine, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(puddles, rain);
  return {
    /** How hard it's raining, from 0 to 1. */
    falling,
    /** A shower passes over every minute and a half. Puddles fill while it lasts, then slowly dry. */
    update(dt: number) {
      const t = (time.value + 62) % 90, r = Math.min(1, Math.max(0, t < 45 ? (t - 1) / 4 : 0)) * Math.min(1, Math.max(0, (26 - t) / 5));
      falling.value = r;
      rain.visible = r > 0;
      wet.value += (Math.min(1, r * 1.5) - wet.value) * (1 - Math.exp(-(r > 0 ? 0.35 : 0.045) * dt));
      wet.value = Math.min(lamps.value, wet.value);
    },
  };
}
