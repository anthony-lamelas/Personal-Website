import * as THREE from "three";
import { ALWAYS } from "./lighting";
import { DARK } from "./parts";
import { glow } from "./toon";

/** `out` is how far each face sits from the middle of its tower. */
export type Clock = { x: number; y: number; z: number; out: number; size: number };

/** Working clocks with a face on all four sides, telling the city's time rather than the visitor's. */
export function clocks(scene: THREE.Scene, all: Clock[]) {
  const sides = all.flatMap((c) => [0, 1, 2, 3].map((q) => ({ c, a: (q * Math.PI) / 2 })));
  const faces = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.05), glow(ALWAYS, 0xffe8b8), sides.length);
  const hands = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.04).translate(0, 0.42, 0), new THREE.MeshBasicMaterial({ color: DARK }), sides.length * 2);
  const o = new THREE.Object3D();
  const place = ({ c, a }: (typeof sides)[number], out: number, spin: number, w: number, h: number) => {
    o.position.set(c.x + Math.sin(a) * out, c.y, c.z + Math.cos(a) * out);
    o.rotation.set(0, a, -spin, "YXZ");
    o.scale.set(w, h, 1);
    o.updateMatrix();
    return o.matrix;
  };
  sides.forEach((s, i) => faces.setMatrixAt(i, place(s, s.c.out, 0, s.c.size, s.c.size)));
  scene.add(faces, hands);
  return (hour: number) => {
    sides.forEach((s, i) => {
      const { out, size } = s.c;
      hands.setMatrixAt(i * 2, place(s, out + 0.05, (hour / 12) * Math.PI * 2, size * 0.13, size * 0.3));
      hands.setMatrixAt(i * 2 + 1, place(s, out + 0.06, hour * Math.PI * 2, size * 0.08, size * 0.46));
    });
    hands.instanceMatrix.needsUpdate = true;
  };
}
