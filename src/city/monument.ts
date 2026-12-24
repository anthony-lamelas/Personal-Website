import * as THREE from "three";
import { MONUMENT, onTerrace } from "./layout";
import { AMBER, box, pieces } from "./parts";
import { Kit, canvasTexture, glow } from "./toon";

const GRANITE = 0xd3cbc0, SHADE = 0xb3aaa2, LIGHT = 0xe4ddd1, BRONZE = 0x66543a, WORN = 0x8a7148, PALE = 0xa88c5c, GREEN = 0x6d9c88, IRON = 0x3d3c45;

/** A shaft with grooves down it, a little slimmer at the top. */
function fluted(top: number, bottom: number, h: number, grooves = 20) {
  const g = new THREE.CylinderGeometry(top, bottom, h, grooves * 3, 1, true), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (i % (grooves * 3 + 1) % 3 === 1) { p.setX(i, p.getX(i) * 0.9); p.setZ(i, p.getZ(i) * 0.9); }
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}
const turned = (pts: [number, number][], sides = 20) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), sides);

/** One raised wing, seen from the front, with three long feathers along its outer edge. */
function wing(side: number) {
  const pts = [[0, 0], [0.3, 0.3], [0.62, 0.86], [0.8, 0.84], [0.76, 0.6], [0.88, 0.5], [0.76, 0.3], [0.8, 0.16], [0.56, 0.02], [0.3, -0.28], [0, -0.42]];
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: 0.1, bevelEnabled: false });
  return side < 0 ? g.rotateY(Math.PI).translate(0, 0, 0.1) : g;
}

/** A bronze eagle with its wings raised, looking along +z. */
function eagle() {
  const k = new Kit();
  k.add(new THREE.SphereGeometry(0.27, 10, 8), BRONZE, { at: [0, 0.6, 0], turn: [0.3, 0, 0], scale: [0.85, 1.4, 0.85] }).add(new THREE.SphereGeometry(0.17, 9, 7), PALE, { at: [0, 1.1, 0.12] });
  k.add(new THREE.ConeGeometry(0.07, 0.22, 6), 0xd2ab5c, { at: [0, 1.07, 0.32], turn: [1.9, 0, 0] }).add(box(0.32, 0.07, 0.5, 0.03), BRONZE, { at: [0, 0.2, -0.32], turn: [-0.55, 0, 0] });
  for (const s of [-1, 1]) {
    k.add(wing(s), WORN, { at: [s * 0.14, 0.72, -0.12], turn: [-0.12, s * 0.3, 0] });
    k.bar([s * 0.12, 0, 0.06], [s * 0.12, 0.34, 0.04], 0.06, 0.09, WORN, 6);
  }
  return k;
}

/** An old field gun, pointing along +z. */
function cannon() {
  const k = new Kit();
  k.bar([0, 0.62, -0.62], [0, 0.8, 0.95], 0.17, 0.11, IRON, 10).bar([0, 0.8, 0.93], [0, 0.812, 1.03], 0.145, 0.145, IRON, 10).add(new THREE.SphereGeometry(0.09, 7, 6), IRON, { at: [0, 0.6, -0.76] });
  k.bar([0, 0.5, 0], [0, 0.08, -1.15], 0.1, 0.08, 0x7a4c33, 6).bar([-0.46, 0.46, 0], [0.46, 0.46, 0], 0.05, 0.05, IRON, 6);
  for (const s of [-1, 1]) {
    k.add(new THREE.TorusGeometry(0.4, 0.05, 6, 16), 0x7a4c33, { at: [s * 0.46, 0.46, 0], turn: [0, Math.PI / 2, 0] });
    for (let i = 0; i < 3; i++) k.box(0.04, 0.78, 0.05, 0x8f5d3f, { at: [s * 0.46, 0.46, 0], turn: [(i * Math.PI) / 3, 0, 0] });
  }
  return k;
}

/** Fort Greene Park's column, with its wide steps, eagles, guns and bronze urn, at about a third of its real height. */
export function monument(scene: THREE.Scene, lamps: { value: number }) {
  const { x, z, w, z0, z1, h, stair, foot } = MONUMENT, k = new Kit(), lit = new Kit(), d = z1 - z0, mid = (z0 + z1) / 2;
  // The terrace: a block with a course of stone round its foot and slabs on top.
  k.add(box(w, h, d, 0.05), GRANITE, { at: [x, h / 2 - 0.03, mid] }).add(box(w + 0.4, 0.3, d + 0.4, 0.05), SHADE, { at: [x, 0.15, mid] });
  const across = 7, deep = 6;
  for (let i = 0; i < across; i++) for (let j = 0; j < deep; j++) k.box(w / across - 0.05, 0.05, d / deep - 0.05, [LIGHT, 0xd9d0c4, 0xdfd6ca][(i * 2 + j * 3) % 3], { at: [x + ((i + 0.5) / across - 0.5) * w, h - 0.025, z0 + ((j + 0.5) / deep) * d] });
  // Low walls round the top, open at the steps.
  const wall = (x0: number, x1: number, a: number, b: number) => k.add(box(x1 - x0, 0.5, b - a, 0.04), GRANITE, { at: [(x0 + x1) / 2, h + 0.22, (a + b) / 2] }).add(box(x1 - x0 + 0.12, 0.12, b - a + 0.12, 0.03), LIGHT, { at: [(x0 + x1) / 2, h + 0.5, (a + b) / 2] });
  const l = x - w / 2, r = x + w / 2, half = stair / 2;
  wall(l, l + 0.45, z0, z1); wall(r - 0.45, r, z0, z1); wall(l, r, z0, z0 + 0.45); wall(l, x - half, z1 - 0.45, z1); wall(x + half, r, z1 - 0.45, z1);
  // Steps the whole way across, between two solid sides that end in a lamp.
  const n = 9, run = (foot - z1) / n;
  for (let i = 0; i < n; i++) { const top = (h * (n - i)) / (n + 1), back = z1 - 0.1, front = z1 + (i + 1) * run; k.box(stair, top, front - back, i % 2 ? 0xd9d0c4 : LIGHT, { at: [x, top / 2, (front + back) / 2] }); }
  for (const s of [-1, 1]) {
    const cx = x + s * (half + 0.25), slope = Math.atan2(h, foot - z1), long = Math.hypot(h, foot - z1);
    k.add(box(0.5, 0.62, long, 0.04), GRANITE, { at: [cx, h / 2 + 0.05, (z1 + foot) / 2], turn: [slope, 0, 0] });
    k.add(box(0.8, 1.15, 0.8, 0.05), GRANITE, { at: [cx, 0.57, foot + 0.1] }).add(box(0.94, 0.14, 0.94, 0.04), LIGHT, { at: [cx, 1.18, foot + 0.1] }).bar([cx, 1.2, foot + 0.1], [cx, 2.3, foot + 0.1], 0.13, 0.1, LIGHT, 8).add(box(0.5, 0.1, 0.5, 0.03), BRONZE, { at: [cx, 2.86, foot + 0.1] });
    lit.box(0.32, 0.46, 0.32, AMBER, { at: [cx, 2.56, foot + 0.1] });
  }
  // An eagle on each corner, looking out.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const px = x + sx * (w / 2 - 0.4), pz = mid + sz * (d / 2 - 0.4);
    k.add(box(1.05, 0.95, 1.05, 0.05), GRANITE, { at: [px, h + 0.45, pz] }).add(box(1.2, 0.14, 1.2, 0.04), LIGHT, { at: [px, h + 0.96, pz] });
    k.take(eagle(), { at: [px, h + 1.02, pz], turn: [0, Math.atan2(sx, sz), 0], scale: [1.25, 1.25, 1.25] });
  }
  for (const g of MONUMENT.guns) k.take(cannon(), { at: [g.x, h, g.z] });

  // The column, from its square foot up to the urn.
  k.add(box(3.5, 0.4, 3.5, 0.05), SHADE, { at: [x, h + 0.2, z] }).add(box(3, 1.5, 3, 0.05), GRANITE, { at: [x, h + 1.1, z] }).add(box(3.3, 0.2, 3.3, 0.05), LIGHT, { at: [x, h + 1.9, z] });
  k.box(0.98, 1.34, 0.1, BRONZE, { at: [x, h + 1, z + 1.5] }); for (const s of [-1, 1]) for (const y of [0.72, 1.3]) k.box(0.36, 0.44, 0.06, WORN, { at: [x + s * 0.22, h + y, z + 1.56] });
  k.box(0.1, 0.62, 1.7, BRONZE, { at: [x + 1.5, h + 1.15, z] }); for (const y of [0.98, 1.15, 1.32]) k.box(0.05, 0.05, 1.3, 0xc0a060, { at: [x + 1.56, h + y, z] });
  const base = h + 2, tall = 10, cap = base + 0.42 + tall;
  k.add(turned([[1.42, 0], [1.42, 0.16], [1.3, 0.24], [1.24, 0.3], [1.14, 0.42]], 28), LIGHT, { at: [x, base, z] }).add(fluted(0.9, 1.12, tall), GRANITE, { at: [x, base + 0.42 + tall / 2, z] });
  k.add(turned([[0.84, 0], [0.98, 0.04], [0.92, 0.12], [1.24, 0.42]], 28), LIGHT, { at: [x, cap, z] }).add(box(2.7, 0.34, 2.7, 0.04), GRANITE, { at: [x, cap + 0.58, z] }).add(box(2.9, 0.12, 2.9, 0.03), LIGHT, { at: [x, cap + 0.78, z] });
  k.add(new THREE.CylinderGeometry(0.74, 0.82, 0.6, 24), GRANITE, { at: [x, cap + 1.12, z] }).add(new THREE.CylinderGeometry(0.88, 0.88, 0.1, 24), LIGHT, { at: [x, cap + 1.44, z] });
  const urn = cap + 1.48;
  k.add(turned([[0.5, 0], [0.42, 0.14], [0.3, 0.34], [0.34, 0.5], [0.72, 0.86], [0.9, 1.2], [0.88, 1.36], [1, 1.46], [0.98, 1.54], [0.78, 1.5]], 20), GREEN, { at: [x, urn, z] });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.add(new THREE.SphereGeometry(0.09, 6, 5), 0x8fbca8, { at: [x + Math.cos(a) * 0.9, urn + 1.24, z + Math.sin(a) * 0.9] }); }
  lit.add(new THREE.CylinderGeometry(0.8, 0.8, 0.06, 20), 0xffb457, { at: [x, urn + 1.5, z] }).add(new THREE.ConeGeometry(0.42, 0.95, 8), AMBER, { at: [x, urn + 1.95, z] }).add(new THREE.ConeGeometry(0.22, 0.6, 7), 0xffe2a0, { at: [x + 0.14, urn + 1.85, z + 0.2] });
  for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { k.box(0.4, 0.2, 0.4, IRON, { at: [x + sx * 2.1, h + 0.1, z + sz * 2.1] }); lit.box(0.28, 0.06, 0.28, 0xffd59a, { at: [x + sx * 2.1, h + 0.22, z + sz * 2.1] }); }
  scene.add(pieces(k, lit, lamps));

  // After dark the stone is lit from below, fading as it goes up, with a pool of light round the foot.
  const fade = canvasTexture(4, 128, (c) => { const g = c.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, "rgba(255,255,255,.12)"); g.addColorStop(0.5, "rgba(255,255,255,.2)"); g.addColorStop(1, "rgba(255,255,255,.62)"); c.fillStyle = g; c.fillRect(0, 0, 4, 128); });
  const halo = canvasTexture(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,255,255,.6)"); g.addColorStop(0.5, "rgba(255,255,255,.2)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 128, 128); });
  const soft = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;
  const wash = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 1.16, tall, 24, 1, true), glow(lamps, 0xb07a40, { map: fade, ...soft }));
  wash.position.set(x, base + 0.42 + tall / 2, z);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(w - 1, d - 1).rotateX(-Math.PI / 2), glow(lamps, 0xffa550, { map: halo, ...soft }));
  pool.position.set(x, onTerrace(MONUMENT) + 0.02, mid);
  scene.add(wash, pool);
}
