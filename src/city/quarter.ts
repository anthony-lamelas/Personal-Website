import * as THREE from "three";
import { HOUSES, MYSTERY, QUARTER, QUARTER_CLUTTER } from "./layout";
import { CORAL, COPPER, CYAN, DARK, TEAL, box, deck, openings, pieces, weather, rear } from "./parts";
import { Kit, canvasTexture, glow, seeded } from "./toon";

/** Uneven, dark cobbles. */
function cobbles(w: number, d: number) {
  const s = 48, rnd = seeded(101);
  return canvasTexture(w * s, d * s, (c) => {
    c.fillStyle = "#4e4450"; c.fillRect(0, 0, w * s, d * s);
    for (let j = 0; j * 0.55 < d; j++) for (let i = -1; i * 0.8 < w; i++) {
      c.fillStyle = ["#75656b", "#6c5d66", "#7d6c6e", "#655764"][Math.floor(rnd() * 4)];
      c.beginPath(); c.roundRect((i * 0.8 + (j % 2) * 0.4 + 0.03) * s, (j * 0.55 + 0.03) * s, 0.73 * s, 0.49 * s, 7); c.fill();
    }
    // Gutter down the middle of the alley.
    c.fillStyle = "#43394a"; c.fillRect((1.9 - QUARTER.x0 - 0.2) * s, 0, 0.4 * s, d * s);
  });
}

/** The old quarter: a lantern-lit alley where showers blow through, and a box somebody left behind. */
export function quarter(scene: THREE.Scene, lamps: { value: number }, air: { value: THREE.Color }, time: { value: number }) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(103);
  deck(scene, k, lit, QUARTER, openings(QUARTER), cobbles(QUARTER.x1 - QUARTER.x0, QUARTER.z1 - QUARTER.z0), rnd);

  for (const { x0, x1, z0, z1, h, c } of HOUSES) {
    const w = x1 - x0, d = z1 - z0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, dark = new THREE.Color(c).multiplyScalar(0.68).getHex();
    k.box(w, h, d, c, { at: [x, h / 2, z] }).box(w + 0.1, 0.8, d + 0.1, dark, { at: [x, 0.4, z] });
    if (w < 2) { k.box(w + 0.3, 0.2, d + 0.2, dark, { at: [x, h, z] }); continue; }
    // Tiled roof, sloping toward the alley.
    for (let i = 0; i < 6; i++) k.box(w / 6 + 0.14, 0.16, d + 0.7, i % 2 ? 0x8a4a3a : 0x7a4034, { at: [x0 + (w / 6) * (i + 0.5) + 0.12, h + 0.55 - i * 0.12, z], turn: [0, 0, -0.14] });
    // Lit paper windows, shutters and pipes on both visible faces.
    for (let y = 2.3; y < h - 0.7; y += 2.1) {
      for (let a = z0 + 1.2; a < z1 - 0.6; a += 1.9) {
        const on = rnd() > 0.3;
        (on ? lit : k).box(0.06, 1.05, 0.95, on ? [0xffb050, 0xff9a45, 0xffcf8a][Math.floor(rnd() * 3)] : 0x3a3038, { at: [x1 + 0.03, y, a] });
        k.box(0.1, 0.07, 1.1, dark, { at: [x1 + 0.06, y + 0.55, a] }).box(0.16, 0.09, 1.15, dark, { at: [x1 + 0.08, y - 0.57, a] }).box(0.09, 1.05, 0.05, dark, { at: [x1 + 0.06, y, a] });
      }
      for (let a = x0 + 1.2; a < x1 - 0.6; a += 1.9) { (rnd() > 0.4 ? lit : k).box(0.95, 1.05, 0.06, 0xf09a45, { at: [a, y, z1 + 0.03] }); k.box(0.05, 1.05, 0.09, dark, { at: [a, y, z1 + 0.06] }); }
    }
    rear(k, lit, { x0, x1, z0, z1 }, { from: 2.3, to: h - 0.7, every: 2.1, frame: dark });
    k.bar([x1 + 0.12, 0, z1 - 0.3], [x1 + 0.12, h, z1 - 0.3], 0.07, 0.07, COPPER, 6);
    k.box(0.8, 0.55, 0.5, 0x8d8589, { at: [x1 + 0.3, h - 1.2, z0 + 0.6] });
  }
  // Doors, awnings and signs. The marks on the signs are only shapes.
  const door = (x: number, z: number, c: number) => { k.box(0.1, 1.95, 1.05, 0x4a3028, { at: [x + 0.04, 0.98, z] }).box(0.9, 0.08, 1.7, c, { at: [x + 0.45, 2.2, z], turn: [0, 0, -0.3] }); lit.box(0.05, 0.3, 0.7, 0xffc070, { at: [x + 0.1, 1.55, z] }); };
  door(-4, 27.2, CORAL); door(-5, 33.4, TEAL); door(-5, 36.8, 0xc98a3c);
  const sign = (x: number, y: number, z: number, h: number, c: number) => {
    k.box(0.75, 0.08, 0.08, DARK, { at: [x + 0.3, y + h / 2 + 0.05, z] }).box(0.62, h, 0.16, DARK, { at: [x + 0.55, y, z] });
    lit.box(0.52, h - 0.1, 0.19, c, { at: [x + 0.55, y, z] });
    for (let i = 0; i < h / 0.5 - 0.6; i++) { const yy = y + h / 2 - 0.35 - i * 0.5; k.box(0.32, 0.06, 0.22, 0x2c2430, { at: [x + 0.55, yy, z] }).box(0.06, 0.26, 0.22, 0x2c2430, { at: [x + 0.5 + (i % 2) * 0.1, yy - 0.05, z] }); }
  };
  sign(-4, 3.9, 30.5, 2.3, CORAL); sign(-5, 5, 35, 2.8, CYAN); sign(-5, 3.6, 37.6, 1.7, 0xffb04a);
  // Noodle counter in the low shop.
  k.add(box(5.4, 0.95, 0.7, 0.05), 0x8a5a3a, { at: [10.6, 0.48, 30.5] });
  for (let i = 0; i < 7; i++) k.box(0.76, 0.07, 1.3, i % 2 ? 0xf0e2c8 : 0xb8433f, { at: [8.32 + i * 0.76, 2.55, 30.6], turn: [0.28, 0, 0] });
  for (const x of [8.6, 10, 11.4]) k.add(new THREE.CylinderGeometry(0.2, 0.13, 0.16, 10), 0xf0e2c8, { at: [x, 1.04, 30.55] }).add(new THREE.CylinderGeometry(0.17, 0.17, 0.4, 10), 0xb8433f, { at: [x + 0.4, 0.2, 31.5] });
  lit.box(5, 1, 0.05, 0xffb860, { at: [10.6, 1.7, 30.03] });
  // Two covered carts, plus barrels and crates.
  QUARTER_CLUTTER.forEach(({ x, z, s }, i) => {
    if (s > 2) {
      const c = i ? 0x3f7f96 : 0xc98a3c;
      k.add(box(1.9, 0.8, 1.9, 0.05), 0x7a5138, { at: [x, 0.55, z] });
      for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.09, 2.1, 0.09, DARK, { at: [x + a * 1, 1.05, z + b * 1] });
      for (let j = 0; j < 5; j++) k.box(2.6, 0.08, 0.53, j % 2 ? 0xf0e2c8 : c, { at: [x, 2.2, z - 1.04 + j * 0.52], turn: [0, 0, 0.14] });
      for (let j = 0; j < 9; j++) k.add(new THREE.SphereGeometry(0.16, 8, 6), [0xe0703c, 0x8aa84a, 0xb8433f][j % 3], { at: [x - 0.5 + (j % 3) * 0.5, 1.05, z - 0.5 + Math.floor(j / 3) * 0.5] });
      lit.box(0.2, 0.28, 0.2, 0xffb75c, { at: [x - 1.1, 1.85, z + 0.9] });
    } else if (i % 2) k.add(new THREE.CylinderGeometry(s * 0.42, s * 0.36, s, 12), 0x8a5a3a, { at: [x, s / 2, z] }).add(new THREE.CylinderGeometry(s * 0.43, s * 0.43, 0.08, 12), DARK, { at: [x, s * 0.7, z] });
    else k.add(box(s * 0.95, s * 0.8, s * 0.95, 0.04), 0xa9764a, { at: [x, s * 0.4, z], turn: [0, 0.2, 0] }).box(s * 0.98, 0.1, s * 0.98, 0x7a5138, { at: [x, s * 0.55, z], turn: [0, 0.2, 0] });
  });
  // Lantern strings across the alley.
  for (const [z, x0, x1, y] of [[29, -4, 7.4, 4.2], [34.5, -5, 11.6, 4], [40, -11.4, 11.6, 3.6]]) {
    const n = Math.round((x1 - x0) / 1.9), p = (t: number): [number, number, number] => [x0 + (x1 - x0) * t, y - Math.sin(t * Math.PI) * 0.8 - t * 1, z + t * 0.6];
    if (x1 > 11) k.bar([x1, 0, z + 0.6], [x1, y - 0.9, z + 0.6], 0.07, 0.06, DARK, 6);
    for (let i = 0; i < n; i++) {
      k.bar(p(i / n), p((i + 1) / n), 0.02, 0.02, DARK, 4);
      if (!i) continue;
      const [lx, ly, lz] = p(i / n);
      lit.add(new THREE.SphereGeometry(0.22, 9, 7), [0xff7a4a, 0xffb04a, 0xff9060][i % 3], { at: [lx, ly - 0.32, lz], scale: [1, 0.85, 1] });
      k.add(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 8), DARK, { at: [lx, ly - 0.12, lz] });
    }
  }
  // The box, alone under one warm lamp.
  const { x, z } = MYSTERY;
  k.add(box(0.75, 0.62, 0.75, 0.02), 0xb98a58, { at: [x, 0.31, z], turn: [0, 0.3, 0] }).box(0.16, 0.02, 0.77, 0xe0c890, { at: [x, 0.63, z], turn: [0, 0.3, 0] }).box(0.16, 0.2, 0.02, 0xe0c890, { at: [x + 0.11, 0.53, z + 0.37], turn: [0, 0.3, 0] });
  k.bar([-11.4, 3.4, z], [x, 3.6, z], 0.05, 0.05, DARK, 6).add(new THREE.ConeGeometry(0.42, 0.34, 12, 1), DARK, { at: [x, 3.45, z] });
  lit.add(new THREE.SphereGeometry(0.17, 8, 6), 0xffcf80, { at: [x, 3.24, z] });
  scene.add(pieces(k, lit, lamps));

  // Puddles catching the lantern light.
  const shine = canvasTexture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(0.7, "rgba(255,255,255,.3)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const spots = [[0.5, 28.4, 2.4, 0xff8a50], [3.6, 34, 3, 0xffa550], [-1, 40.4, 3.4, 0xff9a55], [6.6, 39.4, 2.6, 0x62c8d8], [-5.4, 42.6, 2.4, 0xffb866], [4.6, 45, 2.8, 0xffa550], [-9.2, 42.2, 4.6, 0xffb050], [10, 32.6, 3.4, 0xffa550]];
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
