import * as THREE from "three";
import { dragon } from "./dragon";
import { SPIRE } from "./layout";
import { AMBER, CYAN, DARK, PALE, TRIM, pieces } from "./parts";
import { Kit } from "./toon";

/** The tower at the middle of the map, which projects a dragon into the sky around it. */
export function spire(scene: THREE.Scene, lamps: { value: number }) {
  const k = new Kit(), lit = new Kit(), { x, z } = SPIRE, STEEL = 0x8f8f9e, SLATE = 0x6d7086;
  const tier = (r0: number, r1: number, y0: number, y1: number, c: number, kit = k) => kit.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, 20), c, { at: [x, (y0 + y1) / 2, z] });
  tier(3, 3, -56, -6, 0x5f5a6c); tier(3.3, 3.3, -6.4, -5.8, TRIM); tier(2.6, 2.4, -6, 0.6, SLATE); tier(2.5, 2.9, 0.4, 0.9, PALE); tier(1.9, 1.4, 0.9, 6, STEEL); tier(1.5, 2.1, 5.8, 6.3, PALE); tier(1.1, 0.7, 6.3, 9, SLATE); tier(0.7, 1.7, 9, 9.7, DARK); tier(1.7, 1.55, 9.7, 9.95, PALE);
  for (const [r, y] of [[2.62, -4], [2.55, -2], [2.93, 0.66], [2.13, 6.06], [1.73, 9.8]]) lit.add(new THREE.CylinderGeometry(r, r, 0.12, 20, 1, true), r === 2.13 ? AMBER : CYAN, { at: [x, y, z] });
  // Ribs up the shaft, windows between them, and three arms round the projector.
  for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39, at = (r: number, y: number): [number, number, number] => [x + Math.sin(a) * r, y, z + Math.cos(a) * r]; k.bar(at(1.95, 0.9), at(1.45, 5.9), 0.1, 0.08, DARK, 5); for (const y of [1.8, 2.9, 4, 5]) lit.box(0.34, 0.5, 0.06, 0xffc070, { at: [x + Math.sin(a + 0.39) * (2 - y * 0.098), y, z + Math.cos(a + 0.39) * (2 - y * 0.098)], turn: [0, a + 0.39, 0] }); }
  for (let i = 0; i < 3; i++) { const a = i * 2.094; k.bar([x + Math.sin(a) * 1.5, 9.8, z + Math.cos(a) * 1.5], [x + Math.sin(a) * 1.1, 11, z + Math.cos(a) * 1.1], 0.1, 0.04, STEEL, 5); lit.add(new THREE.SphereGeometry(0.1, 6, 5), CYAN, { at: [x + Math.sin(a) * 1.1, 11, z + Math.cos(a) * 1.1] }); }
  lit.add(new THREE.CylinderGeometry(0.9, 1.1, 0.12, 18), 0xbdf4ff, { at: [x, 10, z] });
  scene.add(pieces(k, lit, lamps));
  return dragon(scene, x, z, 10);
}
