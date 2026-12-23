import * as THREE from "three";
import { SHIP } from "./layout";
import { seeded, type Kit } from "./toon";

const HULL = 0xd9d2c6, PALE = 0xe8e2d6, WORN = 0xb9b0a6, GREY = 0x8b8589, DARK = 0x453f48, RUST = 0xa8503a, GLASS = 0x26384c;
const R = SHIP.r;

/** Height of the saucer's upper and lower skin at distance r from its centre. */
const top = (r: number) => 2.28 + 0.72 * (1 - (r / R) ** 2);
const bottom = (r: number) => 1.62 - 0.5 * (1 - (r / R) ** 2);

/**
 * The Millennium Falcon, scaled to fit the pad and built from simple shapes. The nose points along -z toward
 * the bridge, which puts the cockpit, ramp and engines on the sides the camera sees.
 */
export function falcon(k: Kit, lit: Kit) {
  const rnd = seeded(1977), at = (x: number, y: number, z: number): [number, number, number] => [SHIP.x + x, y, SHIP.z + z];
  const lathe = (pts: number[][], color: number) =>
    k.add(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48), color, { at: at(0, 0, 0) });
  const radii = [0, 1, 2, 3, 3.8, 4.4, R];
  lathe(radii.map((r) => [r, bottom(r)]), GREY);
  lathe([[R - 0.12, 1.62], [R - 0.12, 2.28]], DARK);
  lathe([...radii].reverse().map((r) => [r, top(r)]), HULL);
  lathe([[R, 1.62], [R + 0.02, 1.76], [R - 0.12, 1.76]], WORN);
  lathe([[R - 0.12, 2.14], [R + 0.02, 2.14], [R, 2.28]], PALE);

  // Curved hull plates in slightly different shades, a few painted red.
  const plate = (r0: number, r1: number, a0: number, a1: number, color: number, lift = 0.035) => {
    const g = new THREE.RingGeometry(r0, r1, 8, 2, a0, a1 - a0), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i);
      p.setXYZ(i, x, top(Math.hypot(x, y)) + lift, -y);
    }
    g.computeVertexNormals();
    k.add(g, color, { at: at(0, 0, 0) });
  };
  for (const [r0, r1, n] of [[1.35, 2.35, 9], [2.45, 3.45, 14], [3.55, 4.55, 20]]) {
    for (let i = 0; i < n; i++) {
      const w = (Math.PI * 2) / n, a = i * w, roll = rnd();
      if (roll < 0.12) continue;
      plate(r0, r1, a + 0.02, a + w - 0.02, roll > 0.93 ? RUST : roll > 0.68 ? WORN : roll > 0.38 ? HULL : PALE);
    }
  }
  // Surface clutter: vents, pipes and boxes.
  for (let i = 0; i < 90; i++) {
    const a = rnd() * 7, r = 1.3 + rnd() * 3.1, s = 0.08 + rnd() * 0.2;
    k.box(s * (1 + rnd() * 2), 0.09, s, [GREY, WORN, DARK, PALE][i % 4], { at: at(Math.cos(a) * r, top(r) + 0.05, Math.sin(a) * r), turn: [0, -a, 0] });
  }
  for (let i = 0; i < 110; i++) {
    const a = rnd() * 7, h = 0.1 + rnd() * 0.24;
    k.box(0.12, h, 0.08 + rnd() * 0.3, [GREY, WORN, DARK][i % 3], { at: at(Math.cos(a) * (R - 0.09), 1.82 + rnd() * 0.24, Math.sin(a) * (R - 0.09)), turn: [0, -a, 0] });
  }

  // Front mandibles with a gap between them.
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape([[0.42, 3.6], [2.15, 3.6], [1.75, 6.6], [1.2, 7], [0.62, 7]].map(([x, z]) => new THREE.Vector2(s * x, z)));
    const slab = (y: number, h: number, color: number, inset = 1) =>
      k.add(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }), color, { at: at(0, y, (1 - inset) * -5), turn: [-Math.PI / 2, 0, 0], scale: [inset === 1 ? 1 : 0.97, inset, 1] });
    slab(1.62, 0.16, WORN);
    slab(1.76, 0.36, DARK, 0.985);
    slab(2.12, 0.18, HULL);
    for (let i = 0; i < 7; i++) k.box(0.2 + rnd() * 0.5, 0.07, 0.16 + rnd() * 0.3, i === 2 ? RUST : [PALE, WORN, GREY][i % 3], { at: at(s * (0.85 + rnd() * 0.65), 2.33, -4.3 - i * 0.36) });
    for (let i = 0; i < 9; i++) k.box(0.1, 0.12 + rnd() * 0.16, 0.18, i % 2 ? GREY : WORN, { at: at(s * (2.02 - i * 0.045), 1.94, -4 - i * 0.3), turn: [0, s * 0.13, 0] });
    lit.box(0.16, 0.1, 0.05, 0xffe7b0, { at: at(s * 0.95, 1.95, -7.02) });
    // Docking rings on both flanks.
    k.bar(at(s * 4.1, 1.95, 0.2), at(s * 4.95, 1.95, 0.2), 0.62, 0.62, WORN, 16);
    k.bar(at(s * 4.94, 1.95, 0.2), at(s * 5.02, 1.95, 0.2), 0.48, 0.48, DARK, 16);
  }

  // Cockpit pod on the starboard side.
  k.bar(at(2.7, 2.05, -2.2), at(3.75, 2.05, -3.3), 0.62, 0.6, HULL, 14);
  k.bar(at(3.72, 2.05, -2.7), at(3.72, 2.05, -4.5), 0.62, 0.62, HULL, 14);
  k.bar(at(3.72, 2.05, -3.1), at(3.72, 2.05, -3.3), 0.65, 0.65, RUST, 14);
  k.bar(at(3.72, 2.05, -4.5), at(3.72, 2.05, -5.35), 0.6, 0.27, GLASS, 14);
  k.bar(at(3.72, 2.05, -5.3), at(3.72, 2.05, -5.42), 0.29, 0.25, WORN, 14);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    k.bar(at(3.72 + c * 0.62, 2.05 + s * 0.62, -4.48), at(3.72 + c * 0.29, 2.05 + s * 0.29, -5.36), 0.03, 0.03, PALE, 4);
  }

  // Quad turret, round dish and the big rear vents.
  k.add(new THREE.CylinderGeometry(0.78, 0.92, 0.2, 20), WORN, { at: at(0, top(0) + 0.08, 0) });
  k.add(new THREE.CylinderGeometry(0.42, 0.5, 0.26, 12), GREY, { at: at(0, top(0) + 0.26, 0) });
  for (const x of [-0.14, 0.14]) k.bar(at(x, 3.42, 0), at(x, 3.6, -1.15), 0.04, 0.03, DARK, 6);
  k.bar(at(-2.3, top(3), -1.9), at(-2.3, 3.35, -1.9), 0.1, 0.08, DARK, 8);
  k.add(new THREE.SphereGeometry(0.85, 18, 6, 0, 7, 0, 1), WORN, { at: at(-2.3, 3.05, -1.95), turn: [Math.PI + 0.75, 0, 0], scale: [1, 0.75, 1] });
  for (let i = 0; i < 6; i++) {
    const a = 0.62 + (i / 5) * 1.9, x = Math.cos(a) * 3.1, z = Math.sin(a) * 3.1;
    k.add(new THREE.CylinderGeometry(0.36, 0.36, 0.12, 14), GREY, { at: at(x, top(3.1) + 0.06, z) });
    k.add(new THREE.CylinderGeometry(0.27, 0.27, 0.05, 14), DARK, { at: at(x, top(3.1) + 0.13, z) });
  }
  // Engine strip across the stern.
  for (let i = 0; i < 26; i++) {
    const a = Math.PI / 2 - 0.78 + (i / 25) * 1.56;
    lit.box(0.05, 0.26, 0.3, 0x7fd4ff, { at: at(Math.cos(a) * (R + 0.02), 1.95, Math.sin(a) * (R + 0.02)), turn: [0, -a, 0] });
  }

  // Landing legs and boarding ramp.
  for (const [x, z] of [[-1.4, -4.6], [1.4, -4.6], [-2.7, 1.6], [2.4, 2.7], [0, 3.4]]) {
    k.box(0.34, 1.4, 0.34, GREY, { at: at(x, 0.85, z) }).box(0.95, 0.16, 1.1, DARK, { at: at(x, 0.08, z) });
  }
  k.box(3.2, 0.12, 1.35, GREY, { at: at(4.75, 0.72, 1.1), turn: [0, 0, -0.44] });
  for (let i = 0; i < 7; i++) k.box(0.07, 0.06, 1.2, DARK, { at: at(3.55 + i * 0.4, 1.33 - i * 0.189, 1.1), turn: [0, 0, -0.44] });
  for (const s of [-1, 1]) lit.box(3.1, 0.05, 0.06, 0xffb347, { at: at(4.77, 0.8, 1.1 + s * 0.62), turn: [0, 0, -0.44] });
}
