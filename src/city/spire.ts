import * as THREE from "three";
import { SPIRE } from "./layout";
import { AMBER, COPPER, CYAN, DARK, PALE, TRIM, box, flame, pieces } from "./parts";
import { Kit, toon } from "./toon";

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

  // Dragon: a chain of scales following one flight path, with a head, two wings and a tail fan.
  const N = 38, SCALE = 0x2f5f68, BACK = 0x1f434e, BELLY = 0xd98a55, HORN = 0xf0dcb8;
  const seg = new Kit().add(new THREE.SphereGeometry(0.5, 10, 7), SCALE, { scale: [1, 0.92, 1.15] }).add(new THREE.SphereGeometry(0.42, 8, 6), BELLY, { at: [0, -0.15, 0], scale: [0.8, 0.9, 1.1] }).add(new THREE.ConeGeometry(0.16, 0.42, 4), BACK, { at: [0, 0.56, -0.08], turn: [-0.5, 0, 0] }).geometry();
  const mat = toon({ vertexColors: true });
  const body = new THREE.InstancedMesh(seg, mat, N);
  body.frustumCulled = false;
  body.castShadow = true;
  const h = new Kit();
  h.add(new THREE.SphereGeometry(0.46, 12, 8), SCALE, { scale: [1, 0.85, 1.15] }).add(box(0.5, 0.32, 0.75, 0.12), SCALE, { at: [0, -0.02, 0.62] }).add(box(0.42, 0.14, 0.62, 0.06), BELLY, { at: [0, -0.24, 0.55], turn: [0.16, 0, 0] });
  for (const s of [-1, 1]) {
    h.bar([s * 0.22, 0.28, -0.1], [s * 0.38, 0.72, -0.75], 0.1, 0.02, HORN, 6).bar([s * 0.36, 0.02, -0.15], [s * 0.72, 0.12, -0.6], 0.08, 0.02, HORN, 5);
    h.box(0.05, 0.13, 0.2, 0xffd34a, { at: [s * 0.4, 0.15, 0.3] }).box(0.07, 0.06, 0.07, BACK, { at: [s * 0.13, 0.15, 0.95] });
  }
  const head = h.mesh(mat);
  // Each wing is an arm with three fingers and membrane panels between them.
  const wings = [-1, 1].map((s) => {
    const w = new Kit(), tip: [number, number, number][] = [[s * 1.5, 0.1, 0.5], [s * 3.6, 0, -0.3], [s * 3, 0, -1.5], [s * 1.9, 0, -2], [s * 0.4, 0, -1.6]];
    const hub: [number, number, number] = [s * 1.5, 0.1, 0.5];
    w.bar([0, 0, 0], hub, 0.13, 0.09, SCALE, 6);
    for (const p of tip.slice(1, 4)) w.bar(hub, p, 0.07, 0.03, SCALE, 5);
    const flat = (a: number[], b: number[], c: number[]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...b], 3));
      g.computeVertexNormals();
      w.add(g, 0xc9704a);
    };
    for (let i = 1; i < 4; i++) flat(hub, tip[i], tip[i + 1]);
    flat([0, 0, 0], hub, tip[4]);
    return { s, m: w.mesh(mat) };
  });
  const breath = flame(lamps, [0xe8431f, 0xff9a2a, 0xffe58a], 0.9);
  breath.group.rotation.x = Math.PI / 2;
  breath.group.position.set(0, -0.12, 1.05);
  head.add(breath.group);
  scene.add(body, head, ...wings.map((w) => w.m));

  // Smaller scales sit closer together, so the tail tapers without gaps.
  const chain: { back: number; s: number }[] = [];
  for (let i = 0, back = 0; i < N; i++) {
    const s = i < 3 ? 0.72 + i * 0.12 : Math.max(0.15, 1.04 - Math.pow(i / (N - 1), 1.3) * 0.92);
    chain.push({ back, s });
    back += 0.088 * s;
  }
  const path = (a: number, v: THREE.Vector3) => v.set(x + Math.cos(a) * (6.2 + Math.sin(a * 3) * 0.5), 4.6 + Math.sin(a * 2) * 1.5, z + Math.sin(a) * (6.2 + Math.sin(a * 3) * 0.5));
  const o = new THREE.Object3D(), ahead = new THREE.Vector3();
  /** Where to look to keep the dragon in view. */
  const at = new THREE.Vector3(x, 4.6, z);
  return { at, update(t: number) {
    const a = t * 0.34;
    path(a - 0.35, at).lerp(ahead.set(x, 4.6, z), 0.25);
    for (let i = 0; i < N; i++) {
      const { back, s } = chain[i], b = a - back, f = i / (N - 1);
      path(b, o.position); o.position.y += Math.sin(t * 2.4 - i * 0.5) * 0.12 * f;
      o.lookAt(path(b + 0.05, ahead)); o.scale.setScalar(s); o.updateMatrix();
      body.setMatrixAt(i, o.matrix);
    }
    body.instanceMatrix.needsUpdate = true;
    path(a + 0.1, head.position); head.lookAt(path(a + 0.2, ahead));
    for (const { s, m } of wings) { path(a - 0.4, m.position); m.position.y += 0.2; m.lookAt(path(a - 0.35, ahead).setY(ahead.y + 0.2)); m.rotateZ(s * (0.15 + Math.sin(t * 2.6) * 0.5)); }
    // A short puff of fire every so often.
    const puff = Math.max(0, Math.sin(t * 0.55) - 0.82) / 0.18;
    breath.group.visible = puff > 0.02;
    breath.group.scale.setScalar(0.9 * puff);
    breath.update(t);
  } };
}
