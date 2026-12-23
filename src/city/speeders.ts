import * as THREE from "three";
import { box, loft } from "./parts";
import type { Kit } from "./toon";

const DARK = 0x2a2a33, STEEL = 0x8d939d, GLASS = 0x26384c, HIDE = 0x6e4630, BLUE = 0x8fe6ff, RED = 0xff4a30;
const shade = (c: number, by: number) => new THREE.Color(c).multiplyScalar(by).getHex();
type Sec = [x: number, w: number, h: number, y: number];
/** A smooth hull nose to tail along x. */
const hull = (k: Kit, secs: Sec[], c: number, z = 0, sides = 12) => {
  const [a, b] = [secs[0], secs[secs.length - 1]];
  k.add(loft([{ z: a[0] - 0.02, w: 0.01, h: 0.01, y: a[3] }, ...secs.map(([x, w, h, y]) => ({ z: x, w, h, y })), { z: b[0] + 0.02, w: 0.01, h: 0.01, y: b[3] }], sides).rotateY(Math.PI / 2), c, { at: [0, 0, z] });
};
const ball = (k: Kit, x: number, y: number, z: number, s: [number, number, number], c: number) => k.add(new THREE.SphereGeometry(1, 10, 6), c, { at: [x, y, z], scale: s });
const tube = (k: Kit, x: number, y: number, z: number, r: number, l: number, c: number, r2 = r) => k.add(new THREE.CylinderGeometry(r2, r, l, 10), c, { at: [x, y, z], turn: [0, 0, -Math.PI / 2] });
/** Someone sitting in a cockpit, drawn as part of the vehicle. */
export function rider(k: Kit, x: number, y: number, z: number, top: number, skin: number, hair = 0x2a2024) {
  k.add(new THREE.CylinderGeometry(0.15, 0.23, 0.46, 10), top, { at: [x, y + 0.2, z] }); ball(k, x, y + 0.6, z, [0.16, 0.18, 0.16], skin); ball(k, x - 0.03, y + 0.66, z, [0.18, 0.17, 0.18], hair); k.box(0.05, 0.05, 0.2, 0x1c1418, { at: [x + 0.14, y + 0.6, z] });
  for (const s of [-1, 1]) k.bar([x, y + 0.36, z + s * 0.2], [x + 0.36, y + 0.22, z + s * 0.14], 0.065, 0.05, top, 6);
}
const seat = (k: Kit, x: number, y: number, z: number, w = 0.5) => k.add(box(0.5, 0.16, w, 0.05), HIDE, { at: [x, y, z] }).add(box(0.16, 0.55, w, 0.06), shade(HIDE, 1.15), { at: [x - 0.27, y + 0.26, z], turn: [0, 0, 0.2] });
const lift = (lit: Kit, x: number, z: number, l: number, y = 0.24) => lit.add(box(l, 0.06, 0.2, 0.02), BLUE, { at: [x, y, z] });
const engine = (k: Kit, lit: Kit, x: number, y: number, z: number, r: number, l: number, c: number) => {
  tube(k, x, y, z, r, l, DARK); for (let i = 0; i < 4; i++) tube(k, x - l / 2 + (l * (i + 0.5)) / 4, y, z, r * 1.08, 0.07, i % 2 ? STEEL : c); tube(k, x + l / 2, y, z, r * 1.1, 0.12, STEEL, r * 0.92); tube(k, x + l / 2 + 0.05, y, z, r * 0.72, 0.06, 0x14141a);
  for (let i = 0; i < 6; i++) k.box(0.02, r * 1.3, 0.04, STEEL, { at: [x + l / 2 + 0.09, y, z], turn: [i * 0.52, 0, 0] }); ball(k, x + l / 2 + 0.06, y, z, [0.12, r * 0.24, r * 0.24], STEEL); void lit;
};
const screen = (k: Kit, x: number, y: number, w: number) => { k.add(new THREE.CylinderGeometry(w, w * 1.12, 0.42, 12, 1, true, -0.95, 1.9).rotateY(Math.PI / 2), 0x7fb0bf, { at: [x - w * 0.75, y, 0], scale: [1, 1, 1] }).add(new THREE.TorusGeometry(w, 0.025, 5, 14, 1.9).rotateX(Math.PI / 2).rotateY(0.95), STEEL, { at: [x - w * 0.75, y + 0.21, 0] }); };

export type Speeder = (k: Kit, lit: Kit, c: number, d?: number) => void;

/** Yellow twin-engine roadster. */
const racer: Speeder = (k, lit, c, d = 0xe8842c) => {
  hull(k, [[-2.5, 0.35, 0.12, 0.86], [-2.1, 0.8, 0.26, 0.82], [-0.9, 0.98, 0.36, 0.76], [0.3, 0.9, 0.34, 0.7], [1, 0.62, 0.26, 0.64], [1.5, 0.3, 0.16, 0.6]], c);
  for (const s of [-1, 1]) {
    hull(k, [[-2.7, 0.07, 0.05, 0.72], [-2, 0.2, 0.12, 0.66], [0, 0.26, 0.14, 0.58], [1.6, 0.2, 0.1, 0.56], [2.2, 0.06, 0.04, 0.56]], d, s * 0.92, 10);
    engine(k, lit, 1.75, 0.76, s * 0.4, 0.31, 1.5, c); k.bar([0.8, 0.8, s * 0.5], [1.2, 0.78, s * 0.42], 0.09, 0.09, STEEL, 6);
    hull(k, [[-3.1, 0.05, 0.05, 1.06], [-2.5, 0.12, 0.26, 0.98], [-1.5, 0.1, 0.16, 0.96]], c, s * 0.62, 10); lit.add(box(0.08, 0.28, 0.16, 0.03), RED, { at: [-2.78, 0.94, s * 0.62] });
    k.bar([-1.55, 1.05, s * 0.55], [-1.8, 2, s * 0.58], 0.018, 0.008, DARK, 4); lift(lit, -0.4, s * 0.62, 2.6, 0.38); ball(lit, 1.05, 0.93, s * 0.72, [0.12, 0.1, 0.1], 0xfff0c8);
  }
  lit.add(box(0.1, 0.12, 0.7, 0.03), RED, { at: [-2.52, 0.86, 0] });
  ball(k, -0.75, 1.02, 0, [0.92, 0.1, 0.62], 0x33262a); seat(k, -0.95, 1.0, -0.29, 0.46); seat(k, -0.95, 1.0, 0.29, 0.46); screen(k, 0.32, 1.17, 0.62); rider(k, -0.85, 1.02, 0.29, 0x5a4434, 0xe2a884, 0x7a5030); rider(k, -0.85, 1.02, -0.29, 0xb39a72, 0xe2a884, 0x9a6238);
};
/** Wide, round family runabout with a band round it. */
const runabout: Speeder = (k, lit, c, d = 0x4a5a8a) => {
  hull(k, [[-2.1, 0.55, 0.14, 1.02], [-1.7, 0.95, 0.24, 1.0], [-0.6, 1.2, 0.3, 0.96], [0.7, 1.12, 0.3, 0.94], [1.6, 0.8, 0.24, 0.94], [2, 0.42, 0.14, 0.94]], c);
  hull(k, [[-1.25, 1.125, 0.29, 0.98], [-0.75, 1.21, 0.31, 0.965]], d); hull(k, [[0.75, 1.13, 0.31, 0.94], [1.1, 1.02, 0.285, 0.94]], d);
  hull(k, [[-1.5, 0.3, 0.12, 0.62], [-0.8, 0.62, 0.34, 0.62], [0.6, 0.62, 0.34, 0.6], [1.4, 0.34, 0.16, 0.66]], 0xa9a59c); for (let i = 0; i < 4; i++) k.box(0.1, 0.5, 1.26, 0x6a666a, { at: [-0.6 + i * 0.36, 0.56, 0] });
  ball(k, -0.25, 1.21, 0, [1.05, 0.09, 0.74], 0x33262a); seat(k, 0.15, 1.18, 0.33); seat(k, 0.15, 1.18, -0.33); seat(k, -0.75, 1.18, 0, 1.1); screen(k, 0.95, 1.36, 0.74);
  for (const s of [-1, 1]) { ball(k, 1.72, 1.02, s * 0.56, [0.2, 0.18, 0.18], STEEL); ball(lit, 1.8, 1.02, s * 0.56, [0.16, 0.14, 0.14], 0xffeeb8); lit.add(box(0.06, 0.12, 0.34, 0.02), RED, { at: [-2.05, 1.02, s * 0.36] }); lift(lit, 0, s * 0.42, 1.9, 0.3); }
  k.bar([-1.5, 1.2, 0.5], [-1.6, 2.15, 0.5], 0.018, 0.008, DARK, 4); rider(k, 0.2, 1.2, 0.33, 0x3f6a7a, 0xc08058); rider(k, 0.2, 1.2, -0.33, 0xd9cdb8, 0x5f9f6a, 0x5f9f6a);
};
/** Checkered cab with two long prongs, as in the animated series. */
const taxi: Speeder = (k, lit, c) => {
  hull(k, [[-3, 0.3, 0.14, 0.92], [-2.5, 0.82, 0.3, 0.88], [-1.2, 1.02, 0.38, 0.82], [0.4, 0.98, 0.36, 0.8], [1.3, 0.72, 0.26, 0.78]], c);
  hull(k, [[-2.1, 0.4, 0.14, 1.12], [-1.4, 0.7, 0.42, 1.12], [-0.2, 0.7, 0.44, 1.08], [0.9, 0.42, 0.18, 0.98]], GLASS); hull(k, [[-2.3, 0.26, 0.12, 1.22], [-1.3, 0.34, 0.37, 1.22], [-0.3, 0.3, 0.37, 1.18], [0.1, 0.2, 0.3, 1.14]], c);
  for (const x of [-1.25, -0.35]) hull(k, [[x - 0.06, 0.73, 0.45, 1.11], [x + 0.06, 0.73, 0.45, 1.11]], c);
  for (const s of [-1, 1]) {
    hull(k, [[-2.6, 0.1, 0.14, 0.78], [-1.4, 0.3, 0.26, 0.76], [0.6, 0.38, 0.28, 0.74], [2, 0.26, 0.2, 0.7], [3.1, 0.1, 0.08, 0.66], [3.7, 0.02, 0.02, 0.64]], c, s * 0.66, 12); hull(k, [[1.5, 0.315, 0.245, 0.72], [1.75, 0.295, 0.23, 0.71]], DARK, s * 0.66, 12); hull(k, [[2.5, 0.2, 0.155, 0.685], [2.62, 0.19, 0.145, 0.68]], 0xd9702c, s * 0.66, 12);
    for (let i = 0; i < 16; i++) for (const j of [0, 1]) k.box(0.14, 0.1, 0.03, (i + j) % 2 ? 0x25212a : 0xf4ecda, { at: [-1.5 + i * 0.14, 0.74 + j * 0.1, s * 1.035] });
    k.add(box(0.9, 0.7, 0.08, 0.03), shade(c, 0.85), { at: [-2.55, 1.2, s * 0.66], turn: [s * 0.25, 0, 0.35] }); tube(k, -2.75, 0.76, s * 0.62, 0.24, 0.5, DARK); lit.add(box(0.06, 0.3, 0.3, 0.06), RED, { at: [-3.02, 0.76, s * 0.62] }); lit.add(box(0.5, 0.06, 0.06, 0.02), 0xfff0c8, { at: [2.6, 0.78, s * 0.82] }); lift(lit, -0.4, s * 0.62, 2.8, 0.42);
  }
  lit.add(box(0.2, 0.26, 0.8, 0.05), 0xffc84a, { at: [-0.8, 1.68, 0] });
};
/** Closed coupe with two prongs. */
const coupe: Speeder = (k, lit, c) => {
  hull(k, [[-2.3, 0.4, 0.16, 0.9], [-1.8, 0.86, 0.32, 0.86], [-0.5, 1.04, 0.42, 0.8], [0.6, 0.9, 0.36, 0.74], [1.3, 0.56, 0.24, 0.7]], c);
  hull(k, [[-1.6, 0.36, 0.1, 1.08], [-0.9, 0.66, 0.36, 1.08], [-0.1, 0.68, 0.38, 1.04], [0.7, 0.44, 0.18, 0.96]], GLASS); hull(k, [[-1.75, 0.2, 0.1, 1.16], [-0.9, 0.24, 0.32, 1.16], [0.1, 0.16, 0.3, 1.1]], c);
  for (const s of [-1, 1]) { hull(k, [[-0.6, 0.12, 0.12, 0.7], [0.6, 0.27, 0.18, 0.68], [1.7, 0.2, 0.13, 0.64], [2.5, 0.06, 0.05, 0.62]], shade(c, 0.78), s * 0.72, 10); lit.add(box(0.36, 0.07, 0.06, 0.02), 0xfff0c8, { at: [2.05, 0.7, s * 0.84] }); lit.add(box(0.08, 0.1, 0.5, 0.02), RED, { at: [-2.22, 0.94, s * 0.34] }); lift(lit, -0.3, s * 0.6, 2.4, 0.38); k.box(0.7, 0.1, 0.04, DARK, { at: [-1.1, 0.84, s * 1.0] }); }
};
/** Police: dark hull, white flashes, twin fins and lights. */
const patrol: Speeder = (k, lit) => {
  coupe(k, lit, 0x26304c);
  for (const s of [-1, 1]) { k.add(box(1.1, 0.75, 0.08, 0.03), 0x26304c, { at: [-1.85, 1.3, s * 0.72], turn: [s * 0.45, 0, 0.45] }).add(box(0.5, 0.2, 0.1, 0.02), 0xe9e6de, { at: [-2, 1.42, s * 0.76], turn: [s * 0.45, 0, 0.45] }); hull(k, [[-0.9, 0.02, 0.09, 0.8], [0.5, 0.02, 0.09, 0.74]], 0xe9e6de, s * 1.05, 8); lit.add(box(0.26, 0.12, 0.26, 0.03), s > 0 ? 0xff3b30 : 0x3f8cff, { at: [-0.7, 1.52, s * 0.18] }); }
};
/** Repulsor bus. */
const airbus: Speeder = (k, lit, c, d = 0xe6dccb) => {
  hull(k, [[-4.6, 0.7, 0.7, 1.7], [-4.2, 1.12, 1.05, 1.62], [-2, 1.28, 1.2, 1.6], [2.4, 1.28, 1.2, 1.6], [3.8, 1.12, 1.0, 1.52], [4.6, 0.6, 0.5, 1.36]], d);
  hull(k, [[-4.3, 1.1, 0.5, 1.0], [-2, 1.31, 0.62, 1.02], [2.4, 1.31, 0.62, 1.02], [4.1, 1.0, 0.44, 1.04]], c); hull(k, [[-3, 0.5, 0.2, 2.68], [-1.6, 0.62, 0.3, 2.72], [1, 0.62, 0.3, 2.72], [2, 0.4, 0.14, 2.7]], shade(d, 0.82));
  for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) { k.add(box(0.74, 0.62, 0.08, 0.05), DARK, { at: [-3.3 + i * 0.86, 1.98, s * 1.2], turn: [s * -0.28, 0, 0] }); lit.add(box(0.62, 0.5, 0.08, 0.04), i % 3 === 1 ? 0xffe6b0 : 0xffd08a, { at: [-3.3 + i * 0.86, 1.98, s * 1.215], turn: [s * -0.28, 0, 0] }); } engine(k, lit, -3.4, 0.86, s * 1.25, 0.34, 1.7, c); lit.add(box(0.06, 0.4, 0.4, 0.03), RED, { at: [-4.28, 0.86, s * 1.25] }); ball(lit, 4.3, 1.3, s * 0.52, [0.18, 0.13, 0.17], 0xffeeb8); lift(lit, 0, s * 0.7, 5.4, 0.42); }
  hull(k, [[3.5, 0.86, 0.36, 2.02], [4.1, 0.78, 0.36, 1.86], [4.45, 0.5, 0.22, 1.74]], GLASS);
};
/** Hauler with containers. */
const hauler: Speeder = (k, lit, c) => {
  hull(k, [[0.9, 0.86, 0.6, 1.1], [1.5, 0.98, 0.74, 1.12], [2.3, 0.86, 0.56, 1.02], [2.9, 0.5, 0.3, 0.9]], c); hull(k, [[1.7, 0.86, 0.36, 1.44], [2.3, 0.72, 0.3, 1.3], [2.6, 0.46, 0.16, 1.18]], GLASS);
  k.add(box(4.2, 0.24, 1.9, 0.05), 0x5a5e68, { at: [-1, 0.68, 0] }); for (const [x, t] of [[-2.3, 0xa8563a], [-0.75, 0x4f7f7a]] as const) { k.add(box(1.4, 1.2, 1.7, 0.08), t, { at: [x, 1.4, 0] }); for (let i = 0; i < 4; i++) k.box(0.07, 1.1, 1.76, shade(t, 0.75), { at: [x - 0.5 + i * 0.33, 1.4, 0] }); }
  for (const s of [-1, 1]) { engine(k, lit, -1.6, 0.5, s * 1.05, 0.26, 2.2, c); lit.add(box(0.06, 0.24, 0.24, 0.02), RED, { at: [-2.74, 0.5, s * 1.05] }); lift(lit, 0.6, s * 0.6, 2, 0.34); ball(lit, 2.75, 0.98, s * 0.4, [0.12, 0.1, 0.12], 0xffeeb8); }
};
/** Speeder bike and rider. */
const bike: Speeder = (k, lit, c) => {
  hull(k, [[-1.3, 0.14, 0.12, 0.72], [-0.8, 0.24, 0.2, 0.74], [0.1, 0.2, 0.18, 0.74], [0.9, 0.14, 0.12, 0.7], [1.5, 0.05, 0.05, 0.66]], c); for (const s of [-1, 1]) { k.bar([0.8, 0.68, s * 0.1], [1.7, 0.6, s * 0.34], 0.03, 0.02, STEEL, 5).add(box(0.3, 0.04, 0.26, 0.02), DARK, { at: [1.75, 0.6, s * 0.36] }); tube(k, -0.95, 0.62, s * 0.24, 0.12, 0.8, DARK); lit.add(box(0.05, 0.16, 0.16, 0.03), RED, { at: [-1.37, 0.62, s * 0.24] }); k.bar([-0.3, 0.95, s * 0.12], [0.1, 0.6, s * 0.28], 0.08, 0.06, 0x3a3540, 6); }
  lift(lit, 0, 0, 1.2, 0.5); rider(k, -0.35, 0.94, 0, 0x7a4a34, 0xd9d2c4, 0xd9583c);
};
export const SPEEDERS = { racer, runabout, taxi, coupe, patrol, airbus, hauler, bike };
