import * as THREE from "three";
import { AMBER, CORAL, COPPER, CYAN, DARK, box, loft, pieces } from "./parts";
import { Kit, glow } from "./toon";

const CREAM = 0xeadcc4, SEAT = 0x5b3a30;

/** The open two-seater that carries you between places. Nose along +z, floor at y = 0. */
export function speeder(scene: THREE.Scene, lamps: { value: number }) {
  const k = new Kit(), lit = new Kit();
  // Long rounded body with a coral band, and a cockpit cut out of the middle.
  k.add(loft([{ z: -1.7, w: 0.72, h: 0.2, y: 0.34 }, { z: -1.1, w: 0.95, h: 0.3, y: 0.32 }, { z: 0.2, w: 0.98, h: 0.3, y: 0.3 }, { z: 1.3, w: 0.8, h: 0.24, y: 0.28 }, { z: 2.1, w: 0.42, h: 0.14, y: 0.24 }, { z: 2.35, w: 0.05, h: 0.04, y: 0.22 }], 18), CREAM);
  k.add(loft([{ z: 0.75, w: 0.7, h: 0.18, y: 0.42 }, { z: 1.4, w: 0.55, h: 0.15, y: 0.37 }, { z: 2, w: 0.3, h: 0.1, y: 0.29 }], 14), CORAL);
  k.box(1.36, 0.08, 1.5, DARK, { at: [0, 0.57, -0.15] }).add(box(1.5, 0.16, 0.16, 0.05), CREAM, { at: [0, 0.62, -0.95] });
  for (const s of [-1, 1]) {
    k.add(box(0.14, 0.2, 1.75, 0.05), CREAM, { at: [s * 0.72, 0.62, -0.15] }).add(box(0.52, 0.5, 0.16, 0.06), SEAT, { at: [s * 0.32, 0.82, -0.72], turn: [-0.18, 0, 0] });
    // Side engines on short struts.
    k.bar([s * 0.8, 0.4, -0.9], [s * 1.3, 0.5, -0.9], 0.08, 0.08, DARK, 6);
    k.add(new THREE.CylinderGeometry(0.24, 0.19, 1.5, 12), CORAL, { at: [s * 1.36, 0.52, -0.95], turn: [Math.PI / 2, 0, 0] }).add(new THREE.CylinderGeometry(0.27, 0.27, 0.16, 12), COPPER, { at: [s * 1.36, 0.52, -0.2], turn: [Math.PI / 2, 0, 0] }).add(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 12), DARK, { at: [s * 1.36, 0.52, -0.16], turn: [Math.PI / 2, 0, 0] });
    lit.add(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12), CYAN, { at: [s * 1.36, 0.52, -1.72], turn: [Math.PI / 2, 0, 0] }).box(0.2, 0.07, 0.06, 0xfff0c8, { at: [s * 0.34, 0.33, 2.06] }).box(0.05, 0.05, 1.5, AMBER, { at: [s * 0.95, 0.34, 0] });
  }
  // Third engine on the tail.
  k.add(box(0.16, 0.5, 0.5, 0.05), DARK, { at: [0, 0.75, -1.35] }).add(new THREE.CylinderGeometry(0.22, 0.17, 1.2, 12), CREAM, { at: [0, 1.06, -1.4], turn: [Math.PI / 2, 0, 0] }).add(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 12), COPPER, { at: [0, 1.06, -0.8], turn: [Math.PI / 2, 0, 0] });
  lit.add(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 12), CYAN, { at: [0, 1.06, -2.02], turn: [Math.PI / 2, 0, 0] }).box(1.2, 0.05, 1.8, CYAN, { at: [0, 0.02, 0] });
  const group = pieces(k, lit, lamps);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.42, 14, 1, true, -1.15, 2.3), new THREE.MeshToonMaterial({ color: 0xa8e8ea, transparent: true, opacity: 0.4, depthWrite: false, side: THREE.DoubleSide }));
  glass.position.set(0, 0.8, 0.14);
  // Streaks behind the engines, longer the faster it goes.
  const jets = new Kit();
  for (const [x, y, z] of [[-1.36, 0.52, -1.75], [1.36, 0.52, -1.75], [0, 1.06, -2.05]]) jets.add(new THREE.ConeGeometry(0.15, 1, 8).rotateX(-Math.PI / 2).translate(0, 0, -0.5), 0xbff6ff, { at: [x, y, z] });
  const trail = new THREE.Mesh(jets.geometry().translate(0, 0, 1.75), glow(lamps, 0xffffff, { vertexColors: true }));
  trail.position.z = -1.75;
  group.add(glass, trail);
  group.rotation.order = "YXZ";
  group.visible = false;
  scene.add(group);
  return { group, /** `speed` in metres per second. */ burn(speed: number, t: number) { trail.scale.z = 0.35 + Math.min(5, speed * 0.07) * (1 + Math.sin(t * 40) * 0.12); } };
}
