import * as THREE from "three";
import { dragon } from "./dragon";
import { SPIRE } from "./layout";
import { AMBER, COPPER, CYAN, DARK, PALE, TRIM, box, pieces } from "./parts";
import { Kit } from "./toon";

/** The tower at the middle of the map, with a dragon that has decided it lives there. */
export function spire(scene: THREE.Scene, lamps: { value: number }) {
  const k = new Kit(), lit = new Kit(), { x, z } = SPIRE;
  const tier = (w: number, y0: number, y1: number, c: number) => k.add(box(w, y1 - y0, w, 0.2), c, { at: [x, (y0 + y1) / 2, z] });
  k.box(5.6, 50, 5.6, 0x5f4c55, { at: [x, -31, z] });
  tier(6, -6.4, -5.8, TRIM); tier(4.7, -6, 0.6, 0x7a6069); tier(5.2, 0.4, 1, PALE); tier(3.5, 1, 5.2, 0x86696f); tier(4, 5, 5.5, PALE); tier(2.3, 5.5, 8, 0x7a6069); tier(2.8, 7.9, 8.3, COPPER);
  k.add(new THREE.ConeGeometry(1.25, 2.6, 4).rotateY(Math.PI / 4), COPPER, { at: [x, 9.6, z] }).bar([x, 10.5, z], [x, 13.4, z], 0.12, 0.03, PALE, 6);
  for (const [w, y0, y1] of [[4.7, -5.6, 0.2], [3.5, 1.3, 4.8], [2.3, 5.7, 7.7]]) {
    for (const s of [-1, 1]) k.box(0.4, y1 - y0, 0.3, DARK, { at: [x + s * (w / 2 - 0.3), (y0 + y1) / 2, z + w / 2] }).box(0.3, y1 - y0, 0.4, DARK, { at: [x + w / 2, (y0 + y1) / 2, z + s * (w / 2 - 0.3)] });
    lit.box(0.34, y1 - y0, 0.08, CYAN, { at: [x, (y0 + y1) / 2, z + w / 2 + 0.02] }).box(0.08, y1 - y0, 0.34, CYAN, { at: [x + w / 2 + 0.02, (y0 + y1) / 2, z] });
    for (let y = y0 + 0.5; y < y1 - 0.2; y += 0.85) for (const s of [-1, 1]) lit.box(w * 0.16, 0.4, 0.05, 0xffb35a, { at: [x + s * w * 0.21, y, z + w / 2 + 0.02] }).box(0.05, 0.4, w * 0.16, 0xffb35a, { at: [x + w / 2 + 0.02, y, z + s * w * 0.21] });
  }
  lit.add(new THREE.SphereGeometry(0.2, 8, 6), AMBER, { at: [x, 13.5, z] });
  scene.add(pieces(k, lit, lamps));
  return dragon(scene, x, z);
}
