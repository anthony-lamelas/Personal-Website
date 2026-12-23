import * as THREE from "three";
import { box } from "./parts";
import type { Kit } from "./toon";

// Droids that stand about, drawn as part of a district.
export function astromech(k: Kit, lit: Kit, x: number, z: number, a: number, c: number) {
  const at = (f: number, y: number, r: number): [number, number, number] => [x + Math.sin(a) * f + Math.cos(a) * r, y, z + Math.cos(a) * f - Math.sin(a) * r];
  k.add(new THREE.CylinderGeometry(0.25, 0.25, 0.56, 10), 0xf0ece2, { at: at(0, 0.56, 0) }).add(new THREE.SphereGeometry(0.25, 10, 5, 0, 7, 0, 1.6), c, { at: at(0, 0.84, 0) }).add(new THREE.CylinderGeometry(0.256, 0.256, 0.05, 14), 0xb9bcc4, { at: at(0, 0.84, 0) });
  for (const r of [-0.31, 0.31]) k.add(box(0.11, 0.66, 0.2, 0.03), 0xf0ece2, { at: at(0, 0.5, r), turn: [0, a, 0] }).add(box(0.15, 0.13, 0.36, 0.03), 0xb9bcc4, { at: at(0.02, 0.08, r), turn: [0, a, 0] }); k.add(box(0.14, 0.12, 0.24, 0.03), 0xb9bcc4, { at: at(0.24, 0.08, 0), turn: [0, a, 0] });
  for (const [y, w] of [[0.7, 0.24], [0.6, 0.2], [0.42, 0.26]]) k.add(box(w, 0.06, 0.03, 0.01), c, { at: at(0.245, y, 0), turn: [0, a, 0] }); k.add(new THREE.SphereGeometry(0.06, 8, 6), 0x20222c, { at: at(0.2, 0.97, 0) }); lit.add(new THREE.SphereGeometry(0.03, 6, 5), 0xff5a48, { at: at(0.22, 0.9, 0.09) });
}
export function mouse(k: Kit, x: number, z: number, a: number) { k.add(box(0.26, 0.18, 0.44, 0.03), 0x25242c, { at: [x, 0.16, z], turn: [0, a, 0] }).add(box(0.2, 0.08, 0.3, 0.02), 0x3a3944, { at: [x, 0.28, z], turn: [0, a, 0] }); }
export function gonk(k: Kit, lit: Kit, x: number, z: number, a: number) { k.add(box(0.62, 0.72, 0.8, 0.05), 0x8a8478, { at: [x, 0.8, z], turn: [0, a, 0] }).add(box(0.66, 0.1, 0.84, 0.03), 0x6a645c, { at: [x, 0.62, z], turn: [0, a, 0] }); for (const s of [-0.16, 0.16]) k.add(box(0.2, 0.42, 0.22, 0.03), 0x4a4640, { at: [x + Math.cos(a) * s, 0.24, z - Math.sin(a) * s] }).add(box(0.24, 0.08, 0.42, 0.02), 0x4a4640, { at: [x + Math.cos(a) * s + Math.sin(a) * 0.06, 0.05, z - Math.sin(a) * s + Math.cos(a) * 0.06], turn: [0, a, 0] }); lit.box(0.2, 0.06, 0.03, 0xffb84a, { at: [x + Math.sin(a) * 0.41, 0.95, z + Math.cos(a) * 0.41], turn: [0, a, 0] }); }
