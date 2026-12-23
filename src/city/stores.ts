import * as THREE from "three";
import { LEAF, box } from "./parts";
import { Kit, glow, painted } from "./toon";

// What's on show in the windows of the High Street.
const IRON = 0x2b272f, WOOD = 0x8a5a3a, LIGHTWOOD = 0xc08a58, Z = 35;
const shade = (c: number, by: number) => new THREE.Color(c).multiplyScalar(by).getHex();
export type Kits = { k: Kit; lit: Kit; room: Kit; glass: Kit };
export type Kind = "flowers" | "records" | "bakery" | "coffee" | "deli" | "barber" | "books";
/** Somebody working there: clothes, x, z, and which way they face. */
export type Staff = [top: number, x: number, z: number, face: number];
export const kits = (): Kits => ({ k: new Kit(), lit: new Kit(), room: new Kit(), glass: new Kit() });

/** Rooms are lit from inside, so their shading is painted on instead of coming from the sun. */
function baked(k: Kit) {
  const g = k.geometry(), n = g.attributes.normal, c = g.attributes.color, p = g.attributes.position;
  for (let i = 0; i < n.count; i++) { const l = (0.7 + Math.max(0, n.getY(i)) * 0.32 + Math.abs(n.getX(i)) * -0.12 + Math.max(0, n.getZ(i)) * 0.12) * (0.86 + Math.min(3, p.getY(i)) * 0.05); c.setXYZ(i, c.getX(i) * l, c.getY(i) * l, c.getZ(i) * l); }
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, color: 0xfff0dc }));
}
/** A whole district in four draws: solid parts, lights, room interiors and glass. */
export function finish(lamps: { value: number }, { k, lit, room, glass }: Kits) {
  const g = new THREE.Group();
  g.add(k.mesh(painted({ vertexColors: true })), new THREE.Mesh(lit.geometry(), glow(lamps, 0xffffff, { vertexColors: true })), baked(room), new THREE.Mesh(glass.geometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.1, depthWrite: false })));
  return g;
}

const flower = (k: Kit, x: number, y: number, z: number, i: number, rnd: () => number) => {
  const tint = [0xff7f6b, 0xffd36a, 0xf2a0b8, 0xf7efe2, 0xd9583c][i % 5];
  k.add(new THREE.CylinderGeometry(0.17, 0.13, 0.34, 9), i % 2 ? 0x9fb0b4 : 0x6f8a90, { at: [x, y + 0.17, z] });
  for (let j = 0; j < 7; j++) { const a = j * 0.9 + rnd(), r = j ? 0.13 : 0; k.add(new THREE.IcosahedronGeometry(j % 3 ? 0.085 : 0.1, 0), j % 3 ? tint : LEAF[j % 4], { at: [x + Math.cos(a) * r, y + 0.42 + rnd() * 0.14, z + Math.sin(a) * r] }); }
};
const SLEEVES = [0xd9583c, 0x2f6f8a, 0xe9b04a, 0x33303a, 0xf0e2c8, 0x7f9a5a, 0xc96f8a, 0x3f8f8d, 0x8a4a3a];
const cover = (k: Kit, x: number, y: number, z: number, s: number, i: number) => {
  k.box(s, s, 0.03, SLEEVES[i % 9], { at: [x, y, z] });
  if (i % 3 === 0) k.add(new THREE.CylinderGeometry(s * 0.3, s * 0.3, 0.02, 14), SLEEVES[(i + 4) % 9], { at: [x, y, z + 0.02], turn: [Math.PI / 2, 0, 0] });
  else if (i % 3 === 1) k.box(s * 0.8, s * 0.22, 0.02, SLEEVES[(i + 3) % 9], { at: [x, y - s * 0.2, z + 0.02] }); else k.box(s * 0.34, s * 0.7, 0.02, SLEEVES[(i + 5) % 9], { at: [x, y, z + 0.02], turn: [0, 0, 0.6] });
};
const pendant = (u: Kits, x: number, z: number, c = IRON) => { u.room.bar([x, 3.1, z], [x, 2.62, z], 0.015, 0.015, IRON, 4).add(new THREE.ConeGeometry(0.24, 0.2, 12, 1, true), c, { at: [x, 2.56, z] }); u.lit.add(new THREE.SphereGeometry(0.09, 8, 6), 0xffe2a0, { at: [x, 2.47, z] }); };
const counter = (k: Kit, x: number, z: number, w: number, c: number, turn = 0) => k.add(box(w, 0.95, 0.6, 0.03), c, { at: [x, 0.5, z], turn: [0, turn, 0] }).add(box(w + 0.1, 0.07, 0.72, 0.02), LIGHTWOOD, { at: [x, 1.01, z], turn: [0, turn, 0] });

/** What's inside each kind of shop, between x0 and x1 and from z0 at the back to the glass. */
export function fill(u: Kits, staff: Staff[], kind: Kind, x0: number, x1: number, z0: number, rnd: () => number) {
  const { room: r, lit } = u, w = x1 - x0, x = (x0 + x1) / 2;
  const shelves = (sx0: number, sx1: number, rows: number, item: (px: number, y: number, i: number) => void, step = 0.3, back = WOOD) => {
    r.box(sx1 - sx0, 2.3, 0.06, shade(back, 0.7), { at: [(sx0 + sx1) / 2, 1.2, z0 + 0.1] });
    let n = 0;
    for (let y = 0; y < rows; y++) { const h = 0.35 + (y * 2) / rows; r.box(sx1 - sx0, 0.05, 0.36, back, { at: [(sx0 + sx1) / 2, h, z0 + 0.28] }); for (let a = sx0 + step * 0.6; a < sx1 - step * 0.4; a += step) item(a, h + 0.03, n++); }
    for (const e of [sx0, sx1]) r.box(0.07, 2.4, 0.4, back, { at: [e, 1.2, z0 + 0.28] });
  };
  if (kind === "flowers") {
    for (let t = 0; t < 3; t++) { r.box(w - 2.6, 0.08, 0.5, LIGHTWOOD, { at: [x - 0.9, 0.3 + t * 0.42, Z - 0.75 - t * 0.5] }); for (let i = 0; i < Math.floor((w - 2.7) / 0.42); i++) flower(r, x0 + 0.65 + i * 0.42, 0.34 + t * 0.42, Z - 0.75 - t * 0.5, i + t * 2, rnd); }
    for (let i = 0; i < 5; i++) { const px = x0 + 0.8 + i * ((w - 1.6) / 4); r.bar([px, 3.1, Z - 1.6], [px, 2.65, Z - 1.6], 0.012, 0.012, IRON, 4).add(new THREE.SphereGeometry(0.17, 9, 6), 0xb5653f, { at: [px, 2.55, Z - 1.6], scale: [1, 0.7, 1] }); for (let j = 0; j < 6; j++) r.add(new THREE.IcosahedronGeometry(0.12, 0), LEAF[j % 4], { at: [px + Math.cos(j) * 0.17, 2.62 - (j % 3) * 0.14, Z - 1.6 + Math.sin(j) * 0.17] }); }
    counter(r, x1 - 1.6, z0 + 1.1, 1.8, 0x5f8f8b);
    staff.push([0x5a7f5a, x1 - 1.7, z0 + 0.55, 0]);
  } else if (kind === "records") {
    for (let i = 0; i < Math.floor((w - 0.6) / 0.56); i++) for (let y = 0; y < 3; y++) cover(r, x0 + 0.55 + i * 0.56, 1.35 + y * 0.56, z0 + 0.1, 0.46, i * 2 + y * 5);
    for (const [bz, n] of [[Z - 1.0, 2], [Z - 2.6, 2]] as const) for (let b = 0; b < n; b++) { const bx = x0 + 1.4 + b * 1.85; r.add(box(1.65, 0.72, 0.8, 0.03), LIGHTWOOD, { at: [bx, 0.4, bz] }).box(1.5, 0.05, 0.66, IRON, { at: [bx, 0.76, bz] }); for (let i = 0; i < 22; i++) r.box(0.025, 0.36, 0.5, SLEEVES[(i * 7 + b) % 9], { at: [bx - 0.7 + i * 0.066, 0.92 + (i % 5 === 0 ? 0.05 : 0), bz], turn: [0, 0, -0.16] }); }
    counter(r, x1 - 1.5, z0 + 1.3, 1.9, 0x5a3f55);
    r.add(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 16), 0x1c1a20, { at: [x1 - 1.9, 1.08, z0 + 1.3] }).add(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10), 0xe06a45, { at: [x1 - 1.9, 1.09, z0 + 1.3] });
    staff.push([0xc9583c, x1 - 1.4, z0 + 0.7, 0]);
  } else if (kind === "bakery") {
    shelves(x0 + 0.5, x1 - 0.5, 4, (px, y, i) => { if (i % 4 === 3) r.add(new THREE.SphereGeometry(0.14, 9, 6), 0xc98a4a, { at: [px, y + 0.09, z0 + 0.3], scale: [1.1, 0.8, 0.9] }); else r.add(new THREE.CapsuleGeometry(0.075, 0.3, 3, 8), i % 2 ? 0xd9a05a : 0xb9783c, { at: [px, y + 0.09, z0 + 0.3], turn: [1.2, 0.3, 0] }); }, 0.27);
    r.add(box(w - 2.4, 0.6, 0.7, 0.03), 0xe9dcc4, { at: [x - 0.6, 0.33, Z - 0.7] }); for (const y of [0.66, 0.95]) { r.box(w - 2.5, 0.03, 0.6, 0xf5ecdc, { at: [x - 0.6, y, Z - 0.7] }); for (let i = 0; i < Math.floor((w - 2.7) / 0.3); i++) { const px = x0 + 0.72 + i * 0.3, c = [0xf2a0b8, 0x7a4630, 0xf5ecdc, 0xe9b04a][i % 4]; r.add(y > 0.8 ? new THREE.CylinderGeometry(0.1, 0.08, 0.1, 9) : new THREE.TorusGeometry(0.075, 0.045, 6, 10), y > 0.8 ? 0xc98a4a : c, { at: [px, y + 0.07, Z - 0.6], turn: y > 0.8 ? [0, 0, 0] : [Math.PI / 2, 0, 0] }); if (y > 0.8) r.add(new THREE.SphereGeometry(0.1, 8, 5), c, { at: [px, y + 0.13, Z - 0.6] }); } }
    u.glass.box(w - 2.4, 0.62, 0.02, 0xdff4f6, { at: [x - 0.6, 0.95, Z - 0.36] });
    staff.push([0xf2ead8, x - 0.6, Z - 1.5, 0]);
  } else if (kind === "coffee") {
    r.box(w - 0.8, 0.9, 0.05, 0x2f2a30, { at: [x, 2.35, z0 + 0.08] }); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r.box(0.75 - (j % 2) * 0.2, 0.05, 0.02, j ? 0xd9cdb8 : 0xe9b04a, { at: [x0 + 1.1 + i * ((w - 2.2) / 2), 2.62 - j * 0.16, z0 + 0.12] });
    counter(r, x, z0 + 1.35, w - 1.2, 0x3f6f6a); r.add(box(0.8, 0.5, 0.45, 0.06), 0xc9ccd2, { at: [x - 0.7, 1.3, z0 + 1.3] }).box(0.7, 0.07, 0.3, 0xd9583c, { at: [x - 0.7, 1.58, z0 + 1.3] }); for (let i = 0; i < 5; i++) r.add(new THREE.CylinderGeometry(0.05, 0.04, 0.11, 8), 0xf5ecdc, { at: [x + 0.3 + i * 0.16, 1.1, z0 + 1.35] });
    r.box(w - 2.5, 0.06, 0.4, LIGHTWOOD, { at: [x - 0.7, 1.0, Z - 0.35] }); for (let i = 0; i < 3; i++) { const px = x0 + 0.9 + i * 1.0; r.bar([px, 0, Z - 0.95], [px, 0.6, Z - 0.95], 0.03, 0.03, IRON, 5).add(new THREE.CylinderGeometry(0.19, 0.19, 0.06, 12), 0xb5653f, { at: [px, 0.63, Z - 0.95] }); r.add(new THREE.CylinderGeometry(0.05, 0.04, 0.11, 8), 0xf5ecdc, { at: [px + 0.15, 1.09, Z - 0.35] }); }
    staff.push([0x2f3a3a, x + 0.5, z0 + 0.75, 0]); staff.push([0xd98a4a, x0 + 1.0, Z - 1.25, 0.2]);
  } else if (kind === "deli") {
    shelves(x0 + 0.4, x1 - 0.4, 5, (px, y, i) => r.add(i % 3 ? new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8) : new THREE.BoxGeometry(0.14, 0.26, 0.1), SLEEVES[(i * 5) % 9], { at: [px, y + 0.13, z0 + 0.32] }), 0.18, 0xd9d2c4);
    for (const s of [-1, 0, 1]) r.add(box(0.75, 0.62, 0.55, 0.03), LIGHTWOOD, { at: [x - 0.6 + s * 0.85, 0.34, Z - 0.8] }); for (let i = 0; i < 36; i++) r.add(new THREE.IcosahedronGeometry(0.085, 1), [0xf08a3c, 0xd9402e, 0x8fbf4a][Math.floor(i / 12)], { at: [x - 1.75 + Math.floor(i / 12) * 0.85 + (i % 4) * 0.18, 0.7 + (Math.floor((i % 12) / 4) === 1 ? 0.07 : 0), Z - 0.98 + Math.floor((i % 12) / 4) * 0.17] });
    counter(r, x1 - 1.3, z0 + 1.7, 1.5, 0x3f6f8a); staff.push([0x4a7a4a, x1 - 1.2, z0 + 1.1, 0]);
  } else if (kind === "barber") {
    for (let i = 0; i < 3; i++) { const px = x0 + 1 + i * ((w - 2) / 2); r.box(0.95, 1.2, 0.05, LIGHTWOOD, { at: [px, 1.75, z0 + 0.08] }).box(0.8, 1.05, 0.03, 0xaed0d8, { at: [px, 1.75, z0 + 0.12] }).box(1, 0.08, 0.35, 0xf0e2c8, { at: [px, 1.0, z0 + 0.25] }); r.add(new THREE.CylinderGeometry(0.28, 0.32, 0.08, 12), 0xc9ccd2, { at: [px, 0.09, z0 + 1.5] }).bar([px, 0.1, z0 + 1.5], [px, 0.5, z0 + 1.5], 0.07, 0.07, 0xc9ccd2, 8).add(box(0.6, 0.16, 0.6, 0.05), 0xa8332e, { at: [px, 0.58, z0 + 1.5] }).add(box(0.56, 0.7, 0.14, 0.05), 0xa8332e, { at: [px, 0.98, z0 + 1.78] }); }
    staff.push([0xf2ead8, x0 + 1.75, z0 + 1.6, -1.6]);
  } else shelves(x0 + 0.4, x1 - 0.4, 5, (px, y, i) => r.box(0.09, 0.24 + ((i * 7) % 5) * 0.025, 0.22, SLEEVES[(i * 4) % 9], { at: [px, y + 0.15, z0 + 0.3] }), 0.1);
}
