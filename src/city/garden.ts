import * as THREE from "three";
import { DOME, GARDEN, TORCH_HALL } from "./layout";
import { COPPER, CYAN, DARK, LEAF, PALE, STONE, TILES, TRIM, box, flame, floor, joint, pieces, platform, tree, water, rear } from "./parts";
import { Kit, canvasTexture, glow, seeded } from "./toon";

type Lamps = { value: number };
const PURPLE = 0x6a35b0;

function plaza() {
  const rnd = seeded(51), S = 2048, C = S / 2, k = C / GARDEN.r;
  return canvasTexture(S, S, (c) => {
    c.fillStyle = TILES[0]; c.fillRect(0, 0, S, S);
    const rings = [0, 4, 7.5, 11, 14.2, 17], cuts = [8, 16, 24, 30, 36];
    cuts.forEach((n, i) => {
      for (let j = 0; j < n; j++) {
        const a = ((j + (i % 2) / 2) / n) * Math.PI * 2, b = a + (Math.PI * 2) / n;
        c.fillStyle = TILES[Math.floor(rnd() * 5)];
        c.beginPath(); c.arc(C, C, rings[i + 1] * k, a, b); c.arc(C, C, rings[i] * k, b, a, true); c.fill();
        joint(c, () => { c.moveTo(C + Math.cos(a) * rings[i] * k, C + Math.sin(a) * rings[i] * k); c.lineTo(C + Math.cos(a) * rings[i + 1] * k, C + Math.sin(a) * rings[i + 1] * k); }, 4);
      }
      if (i) joint(c, () => c.arc(C, C, rings[i] * k, 0, 7), 5);
    });
    c.strokeStyle = "#4b8f8a"; c.lineWidth = 0.35 * k; c.beginPath(); c.arc(C, C, 14.9 * k, 0, 7); c.stroke();
    // Mossy ground and a pale path under the dome.
    const x = C + (DOME.x - GARDEN.x) * k, y = C + (DOME.z - GARDEN.z) * k;
    c.fillStyle = "#5f7f4c"; c.beginPath(); c.arc(x, y, DOME.r * k, 0, 7); c.fill();
    for (let i = 0; i < 260; i++) { const a = rnd() * 7, r = Math.sqrt(rnd()) * (DOME.r - 0.3) * k; c.fillStyle = ["#6f9158", "#557545", "#7d9c5f"][i % 3]; c.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, 9, 9); }
    c.strokeStyle = "#cbb89f"; c.lineWidth = 1.7 * k; c.beginPath(); c.arc(x, y - 1.4 * k, 4.3 * k, 0, 7); c.stroke();
    c.fillStyle = "#cbb89f"; c.fillRect(x - 1.3 * k, y + 2.4 * k, 2.6 * k, (DOME.r - 1.8) * k);
  });
}

/** Low university building with a tall torch on its roof, the only purple light in the city. */
function torchHall(k: Kit, lit: Kit) {
  const { x, z, w, d, h } = TORCH_HALL, X = x + w / 2, Z = z + d / 2;
  k.add(box(w + 0.6, 0.5, d + 0.6, 0.06), TRIM, { at: [x, 0.25, z] }).box(w, h, d, STONE, { at: [x, h / 2, z] });
  k.add(box(w + 0.5, 0.4, d + 0.5, 0.06), PALE, { at: [x, h - 0.1, z] }).box(w + 0.2, 0.16, d + 0.2, PALE, { at: [x, h * 0.55, z] });
  for (const s of [-1, 1]) k.box(w + 0.3, 0.45, 0.25, STONE, { at: [x, h + 0.25, z + s * d / 2] }).box(0.25, 0.45, d + 0.3, STONE, { at: [x + s * w / 2, h + 0.25, z] });
  const arch = (along: number, front: boolean, y: number, ht: number) => {
    const at = (out: number, yy: number): [number, number, number] => (front ? [x + along, yy, Z + out] : [X + out, yy, z + along]);
    const slab = (kit: Kit, l: number, hh: number, t: number, c: number, yy: number, out: number) => (front ? kit.box(l, hh, t, c, { at: at(out, yy) }) : kit.box(t, hh, l, c, { at: at(out, yy) }));
    const round = (kit: Kit, r: number, t: number, c: number, yy: number, out: number) => kit.add(new THREE.CylinderGeometry(r, r, t, 14), c, { at: at(out, yy), turn: front ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2] });
    slab(k, 0.98, ht, 0.1, PALE, y, 0.04); round(k, 0.49, 0.1, PALE, y + ht / 2, 0.04);
    slab(lit, 0.72, ht, 0.08, 0xffab4a, y, 0.09); round(lit, 0.36, 0.08, 0xffab4a, y + ht / 2, 0.09);
    slab(k, 0.06, ht + 0.6, 0.08, 0x7a4c33, y + 0.15, 0.13); slab(k, 0.72, 0.06, 0.08, 0x7a4c33, y, 0.13);
  };
  for (const a of [-3.1, 3.1]) for (const y of [1.45, 3.5]) arch(a, true, y, 0.95);
  for (const a of [-1.3, 0, 1.3]) arch(a, true, 3.5, 0.95);
  for (const a of [-2.4, 0, 2.4]) for (const y of [1.45, 3.5]) arch(a, false, y, 0.95);
  // Doorway with steps, and corner piers.
  k.add(box(2.2, 2.5, 0.35, 0.05), PALE, { at: [x, 1.25, Z + 0.1] }).box(1.5, 2, 0.12, 0x5a3a2a, { at: [x, 1, Z + 0.3] }).box(0.05, 2, 0.14, COPPER, { at: [x, 1, Z + 0.32] });
  lit.box(1.5, 0.28, 0.1, 0xffc070, { at: [x, 2.16, Z + 0.3] });
  for (const a of [-1, 1]) k.box(0.45, h, 0.45, PALE, { at: [x + a * (w / 2 - 0.05), h / 2, Z - 0.05] }).box(0.45, h, 0.45, PALE, { at: [X - 0.05, h / 2, z + a * (d / 2 - 0.05)] });
  rear(k, lit, { x0: x - w / 2, x1: X, z0: z - d / 2, z1: Z }, { from: 1.45, to: 3.5, every: 2.05, tall: 1.3, wide: 0.75, frame: PALE });
  // Purple banners with a small torch on each.
  const banner = (at: (o: number, y: number, a?: number) => [number, number, number], front: boolean) => {
    const b = (l: number, hh: number, t: number, c: number, o: number, y: number, a = 0) => (front ? k.box(l, hh, t, c, { at: at(o, y, a) }) : k.box(t, hh, l, c, { at: at(o, y, a) }));
    b(0.85, 2.5, 0.05, PURPLE, 0.16, 2.9); b(1.05, 0.09, 0.1, COPPER, 0.18, 4.2); b(0.85, 0.1, 0.06, 0xe8d6a0, 0.17, 1.75);
    b(0.12, 0.6, 0.04, 0xe8d6a0, 0.2, 2.8); b(0.34, 0.1, 0.04, 0xe8d6a0, 0.2, 3.12); b(0.2, 0.3, 0.04, 0xf6ecd0, 0.2, 3.34);
  };
  for (const a of [-2.05, 2.05]) banner((o, y, s = 0) => [x + a + s, y, Z + o], true);
  for (const a of [-1.2, 1.2]) banner((o, y, s = 0) => [X + o, y, z + a + s], false);
  // The torch: stepped plinth, slim fluted handle, collar and crown.
  const ty = h + 0.1, cyl = (r1: number, r0: number, hh: number, y: number, c: number) => k.add(new THREE.CylinderGeometry(r1, r0, hh, 14), c, { at: [x, ty + y + hh / 2, z] });
  k.add(box(1.9, 0.3, 1.9, 0.05), PALE, { at: [x, ty + 0.15, z] }).add(box(1.3, 0.3, 1.3, 0.05), STONE, { at: [x, ty + 0.45, z] });
  cyl(0.42, 0.22, 2.3, 0.6, COPPER); cyl(0.52, 0.52, 0.12, 1.2, 0xd9a24c); cyl(0.62, 0.42, 0.3, 2.9, 0xd9a24c); cyl(0.78, 0.6, 0.4, 3.2, COPPER); cyl(0.84, 0.84, 0.1, 3.6, 0xd9a24c);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; k.bar([x + Math.cos(a) * 0.24, ty + 0.6, z + Math.sin(a) * 0.24], [x + Math.cos(a) * 0.43, ty + 2.9, z + Math.sin(a) * 0.43], 0.035, 0.035, 0xd9a24c, 4); }
  return ty + 3.6;
}

function dome(k: Kit, lit: Kit, rnd: () => number) {
  const { x, z, r, gate } = DOME, n = 40, squash = 0.82;
  const open = (a: number, extra = 0.3) => Math.sin(a) > 0 && Math.abs(Math.cos(a) * r) < gate + extra;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2, w = ((Math.PI * 2) / n) * (r + 0.3) + 0.03;
    if (open(a)) continue;
    const at = (d: number, y: number): [number, number, number] => [x + Math.cos(a) * d, y, z + Math.sin(a) * d];
    k.box(0.6, 0.8, w, i % 5 ? STONE : PALE, { at: at(r, 0.4), turn: [0, -a, 0] }).box(0.74, 0.12, w, PALE, { at: at(r, 0.84), turn: [0, -a, 0] });
    if (i % 5) lit.box(0.03, 0.08, w * 0.9, CYAN, { at: at(r + 0.31, 0.45), turn: [0, -a, 0] });
  }
  // Ribs and rings of the glasshouse.
  const p = (a: number, up: number): [number, number, number] => [x + Math.cos(a) * Math.cos(up) * r, 0.85 + Math.sin(up) * r * squash, z + Math.sin(a) * Math.cos(up) * r];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    for (let j = 0; j < 8; j++) if (!(open(a, 0) && j < 3)) k.bar(p(a, (j / 8) * 1.57), p(a, ((j + 1) / 8) * 1.57), 0.085, 0.085, PALE, 5);
  }
  for (const up of [0.42, 0.85, 1.22]) for (let i = 0; i < 36; i++) k.bar(p((i / 36) * 6.283, up), p(((i + 1) / 36) * 6.283, up), 0.06, 0.06, PALE, 5);
  k.add(new THREE.SphereGeometry(0.35, 10, 6), COPPER, { at: [x, 0.95 + r * squash, z] });
  // Gate.
  const gz = z + Math.sqrt(r * r - gate * gate);
  for (const s of [-1, 1]) { k.add(box(0.5, 2.9, 0.6, 0.05), PALE, { at: [x + s * (gate + 0.35), 1.45, gz] }); lit.box(0.14, 1.9, 0.05, CYAN, { at: [x + s * (gate + 0.35), 1.4, gz + 0.31] }); }
  k.add(box(gate * 2 + 1.3, 0.4, 0.7, 0.05), COPPER, { at: [x, 3, gz] });
  // Trees at the back and sides, low planting at the front so you can always see in.
  for (const [a, d, h] of [[-1.57, 6, 4.4], [-2.2, 5.9, 3.8], [-0.95, 5.9, 3.9], [-2.75, 5.9, 3.2], [-0.4, 5.9, 3.1]]) tree(k, x + Math.cos(a) * d, z + Math.sin(a) * d, 0, h, rnd);
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 6.283, d = 5.9 + rnd() * 0.9;
    if (Math.sin(a) > 0.75) continue;
    k.add(new THREE.IcosahedronGeometry(0.22 + rnd() * 0.18, 1), LEAF[i % 4], { at: [x + Math.cos(a) * d, 0.2, z + Math.sin(a) * d], scale: [1, 0.85, 1] });
    if (i % 3 === 0) k.add(new THREE.IcosahedronGeometry(0.08, 0), [0xffd9a0, 0xff8f6b, 0xf6ecd0][i % 3], { at: [x + Math.cos(a) * d, 0.5, z + Math.sin(a) * d] });
  }
  // Pond with a stone island.
  const pz = z - 1.4;
  for (let i = 0; i < 22; i++) { const a = (i / 22) * 6.283; k.add(new THREE.IcosahedronGeometry(0.34 + rnd() * 0.14, 0), i % 3 ? TRIM : STONE, { at: [x + Math.cos(a) * 2.45, 0.14, pz + Math.sin(a) * 2.45], scale: [1, 0.7, 1], turn: [0, rnd() * 3, 0] }); }
  k.add(new THREE.CylinderGeometry(0.8, 1, 0.55, 9), STONE, { at: [x, 0.27, pz] }).add(new THREE.CylinderGeometry(0.72, 0.8, 0.1, 9), LEAF[1], { at: [x, 0.58, pz] });
  tree(k, x, pz, 0.55, 2.6, rnd);
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.283, d = 1.3 + rnd() * 0.6; k.add(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 9), LEAF[i % 3], { at: [x + Math.cos(a) * d, 0.31, pz + Math.sin(a) * d] }); }
  // Reading stand in front of the pond.
  k.box(0.14, 0.9, 0.14, DARK, { at: [x, 0.45, z + 1.5] }).add(box(1.1, 0.09, 0.7, 0.03), COPPER, { at: [x, 0.98, z + 1.55], turn: [0.45, 0, 0] });
  lit.box(0.9, 0.03, 0.5, 0xffe2a8, { at: [x, 1.04, z + 1.57], turn: [0.45, 0, 0] });
}

/** The About district: glass garden, and the university hall that holds the torch. */
export function garden(scene: THREE.Scene, lamps: Lamps, time: { value: number }) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(61);
  const base = new Kit(), baseLit = new Kit();
  platform(base, baseLit, GARDEN.r, [{ a: -Math.PI / 2, half: 2.2 }, { a: Math.PI / 2 + 0.481, half: 2.2 }]);
  const body = pieces(base, baseLit, lamps);
  body.position.set(GARDEN.x, 0, GARDEN.z);
  scene.add(body, floor(new THREE.CircleGeometry(GARDEN.r, 96), plaza(), GARDEN.x, 0, GARDEN.z));
  const top = torchHall(k, lit);
  dome(k, lit, rnd);
  scene.add(pieces(k, lit, lamps), water(time, DOME.x, DOME.z - 1.4, 2.4));

  const glass = new THREE.Mesh(new THREE.SphereGeometry(DOME.r - 0.03, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: 0x8fe0dc, transparent: true, opacity: 0.17, depthWrite: false }));
  glass.scale.y = 0.82;
  glass.position.set(DOME.x, 0.85, DOME.z);
  scene.add(glass);

  const fire = flame(lamps, [0x7a2ff0, 0xa75cff, 0xe9c8ff], 1.15);
  fire.group.position.set(TORCH_HALL.x, top, TORCH_HALL.z);
  scene.add(fire.group);
  // Purple light washing over the roof around it.
  const wash = canvasTexture(64, 64, (c) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,.75)"); g.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 64); });
  const glowPool = new THREE.Mesh(new THREE.PlaneGeometry(TORCH_HALL.w - 0.4, TORCH_HALL.d - 0.4).rotateX(-Math.PI / 2), glow(lamps, 0x9a48ff, { map: wash, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glowPool.position.set(TORCH_HALL.x, TORCH_HALL.h + 0.13, TORCH_HALL.z);
  scene.add(glowPool);
  // Fireflies drifting between the trees.
  const flies = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.07, 0.07), glow(lamps, 0xffe9a0), 16), m = new THREE.Matrix4();
  flies.frustumCulled = false;
  scene.add(flies);
  return (t: number) => {
    fire.update(t);
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4 + t * 0.12 * (i % 2 ? 1 : -1), d = 2.8 + (i % 5) * 0.75;
      flies.setMatrixAt(i, m.setPosition(DOME.x + Math.cos(a) * d, 1.2 + (i % 4) * 0.5 + Math.sin(t * 1.3 + i) * 0.35, DOME.z + Math.sin(a) * d));
    }
    flies.instanceMatrix.needsUpdate = true;
  };
}
