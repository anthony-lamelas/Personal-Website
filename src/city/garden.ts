import * as THREE from "three";
import { DOME, GARDEN, HERMIT, HUT, TORCH_HALL } from "./layout";
import { letters } from "./letters";
import { ease, turn as turnTo, type Vec } from "./movement";
import { COPPER, CYAN, DARK, LEAF, PALE, STONE, TILES, TRIM, box, flame, floor, joint, pieces, platform, tree, water } from "./parts";
import { Kit, canvasTexture, glow, seeded, toon } from "./toon";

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

const BRICK = 0xa8503c, BRICK_DARK = 0x86392e, BRICK_PALE = 0xc06a50, BRONZE = 0x3b2a2c;
/** The university library: a heavy red sandstone block cut by tall, deep window bays, like the one on Washington Square, with a torch on its roof. The torch is the only purple light in the city. */
function torchHall(k: Kit, lit: Kit) {
  const { x, z, w, d, h } = TORCH_HALL, X = x + w / 2, Z = z + d / 2, base = 2, top = h - 0.95;
  k.add(box(w + 0.6, 0.4, d + 0.6, 0.06), TRIM, { at: [x, 0.2, z] }).box(w - 0.7, h - 0.1, d - 0.7, BRONZE, { at: [x, h / 2, z] });
  // Solid bands at the foot and the head, with a shadow gap under the roof.
  k.box(w, top - h + 1.55, d, BRICK, { at: [x, h - 0.65, z] }).box(w + 0.12, 0.2, d + 0.12, BRICK_DARK, { at: [x, top - 0.02, z] }).add(box(w + 0.3, 0.24, d + 0.3, 0.04), BRICK_PALE, { at: [x, h, z] });
  k.box(w + 0.1, 0.4, d + 0.1, BRICK, { at: [x, base, z] });
  /** One wall of piers and bays. `at` puts a point along the wall, up it, and out from it. */
  const wall = (long: number, bays: number, at: (along: number, y: number, out: number) => [number, number, number], alongX: boolean, front: boolean) => {
    const b = (kit: Kit, l: number, hh: number, t: number, c: number, p: [number, number, number]) => kit.box(alongX ? l : t, hh, alongX ? t : l, c, { at: p });
    const step = long / bays, mid = (base + top) / 2, tall = top - base;
    for (let i = 0; i <= bays; i++) {
      const a = -long / 2 + i * step, edge = i === 0 || i === bays, wide = edge ? 0.62 : 0.42, shift = i === 0 ? wide / 2 : i === bays ? -wide / 2 : 0;
      b(k, wide, h - 0.6, 0.52, BRICK, at(a + shift, h / 2 - 0.1, -0.2));
      b(k, wide * 0.4, tall, 0.1, BRICK_PALE, at(a + shift, mid, 0.09));
      if (edge) continue;
      // Twin fins beside each pier, which give the bays their deep, narrow look.
      for (const s of [-1, 1]) b(k, 0.09, tall, 0.34, BRICK_DARK, at(a + s * 0.3, mid, -0.22));
    }
    for (let i = 0; i < bays; i++) {
      const a = -long / 2 + (i + 0.5) * step;
      for (let y = base + 0.55, n = 0; y < top - 0.1; y += 0.62, n++) {
        const dim = (i * 5 + n * 3) % 7 === 0;
        b(dim ? k : lit, step - 0.62, 0.46, 0.05, dim ? 0x5a4048 : [0xffab4a, 0xffc069, 0xf59a40][(i + n) % 3], at(a, y, -0.31));
      }
      // Ground floor glass between the piers.
      if (!front || i !== (bays - 1) / 2) b(lit, step - 0.55, 1.15, 0.05, 0xffb75c, at(a, 1.12, -0.31));
    }
  };
  wall(w, 5, (a, y, o) => [x + a, y, Z + o], true, true);
  wall(d, 4, (a, y, o) => [X + o, y, z - a], false, false);
  wall(w, 5, (a, y, o) => [x + a, y, z - d / 2 - o], true, false);
  wall(d, 4, (a, y, o) => [x - w / 2 - o, y, z + a], false, false);
  // Entrance under a canopy with the name on it.
  k.add(box(4.3, 1.2, 1, 0.05), BRICK_DARK, { at: [x, 2.3, Z + 0.35] }).box(1.5, 1.7, 0.1, 0x5a3a2a, { at: [x, 0.95, Z - 0.1] }).box(0.05, 1.7, 0.14, COPPER, { at: [x, 0.95, Z - 0.08] });
  for (const s of [-1, 1]) { k.box(0.3, 1.8, 0.3, BRICK, { at: [x + s * 1.85, 0.9, Z + 0.65] }); lit.box(0.5, 1.3, 0.05, 0xffc070, { at: [x + s * 0.4, 0.95, Z - 0.04] }); }
  letters(lit, "BOBST", x, 2.3, Z + 0.88, 0.135, 0xfff0c8);
  // Purple banners with a small torch on each.
  const banner = (at: (o: number, y: number) => [number, number, number], front: boolean) => {
    const b = (l: number, hh: number, t: number, c: number, o: number, y: number) => (front ? k.box(l, hh, t, c, { at: at(o, y) }) : k.box(t, hh, l, c, { at: at(o, y) }));
    b(0.95, 2.7, 0.05, PURPLE, 0.2, 4.4); b(1.1, 0.09, 0.1, COPPER, 0.22, 5.8); b(0.95, 0.1, 0.06, 0xe8d6a0, 0.21, 3.12);
    b(0.12, 0.66, 0.04, 0xe8d6a0, 0.24, 4.3); b(0.36, 0.1, 0.04, 0xe8d6a0, 0.24, 4.66); b(0.22, 0.34, 0.04, 0xf6ecd0, 0.24, 4.9);
  };
  for (const a of [-2.4, 2.4]) banner((o, y) => [x + a, y, Z + o], true);
  banner((o, y) => [X + o, y, z], false);
  // The torch: stepped plinth, slim fluted handle, collar and crown.
  const ty = h + 0.1, cyl = (r1: number, r0: number, hh: number, y: number, c: number) => k.add(new THREE.CylinderGeometry(r1, r0, hh, 14), c, { at: [x, ty + y + hh / 2, z] });
  k.add(box(1.9, 0.3, 1.9, 0.05), PALE, { at: [x, ty + 0.15, z] }).add(box(1.3, 0.3, 1.3, 0.05), STONE, { at: [x, ty + 0.45, z] });
  cyl(0.42, 0.22, 2.3, 0.6, COPPER); cyl(0.52, 0.52, 0.12, 1.2, 0xd9a24c); cyl(0.62, 0.42, 0.3, 2.9, 0xd9a24c); cyl(0.78, 0.6, 0.4, 3.2, COPPER); cyl(0.84, 0.84, 0.1, 3.6, 0xd9a24c);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; k.bar([x + Math.cos(a) * 0.24, ty + 0.6, z + Math.sin(a) * 0.24], [x + Math.cos(a) * 0.43, ty + 2.9, z + Math.sin(a) * 0.43], 0.035, 0.035, 0xd9a24c, 4); }
  return ty + 3.6;
}

/** The hermit's hut: rough clay walls, a round door and a mossy roof that comes down low. */
function hut(k: Kit, lit: Kit, rnd: () => number) {
  const { x, z, r } = HUT, CLAY = 0xb98a62, face = 0.75;
  const at = (a: number, d: number, y: number): [number, number, number] => [x + Math.sin(a) * d, y, z + Math.cos(a) * d];
  k.add(new THREE.CylinderGeometry(r - 0.12, r, 1.25, 14), CLAY, { at: [x, 0.62, z] });
  for (let i = 0; i < 14; i++) k.add(new THREE.IcosahedronGeometry(0.2 + rnd() * 0.1, 0), i % 2 ? STONE : TRIM, { at: at((i / 14) * 6.283, r, 0.1), scale: [1, 0.7, 1] });
  // Roof in shaggy layers, with moss and a crooked chimney.
  for (const [y, r0, r1, h, c] of [[1.32, 1.95, 1.35, 0.5, 0x6b5a36], [1.7, 1.55, 0.9, 0.45, 0x59733c], [2.05, 1.05, 0.2, 0.45, 0x6f8f4a]]) k.add(new THREE.CylinderGeometry(r1, r0, h, 13), c, { at: [x, y, z] });
  for (let i = 0; i < 34; i++) { const a = rnd() * 6.283, up = rnd(); k.add(new THREE.IcosahedronGeometry(0.14 + rnd() * 0.12, 0), LEAF[i % 4], { at: at(a, 1.85 - up * 1.45, 1.35 + up * 0.85), scale: [1, 0.6, 1] }); }
  k.bar([x - 0.5, 1.6, z - 0.4], [x - 0.62, 2.75, z - 0.42], 0.19, 0.15, TRIM, 7).add(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 7), STONE, { at: [x - 0.62, 2.75, z - 0.42] });
  // Round-topped door towards the pond, and a glowing round window either side.
  const turn: [number, number, number] = [Math.PI / 2, 0, -face];
  k.add(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 14), STONE, { at: at(face, r - 0.02, 0.68), turn }).add(new THREE.CylinderGeometry(0.36, 0.36, 0.16, 14), 0x5a3a2a, { at: at(face, r, 0.66), turn });
  lit.add(new THREE.SphereGeometry(0.06, 6, 5), 0xffd48a, { at: at(face + 0.12, r + 0.1, 0.68) });
  for (const s of [-0.72, 0.72]) { const t: [number, number, number] = [Math.PI / 2, 0, -(face + s)]; k.add(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 10), 0x6b4a34, { at: at(face + s, r - 0.05, 0.82), turn: t }); lit.add(new THREE.CylinderGeometry(0.17, 0.17, 0.12, 10), 0xffc060, { at: at(face + s, r - 0.04, 0.82), turn: t }); }
  // Clay pots, and tall buds that glow like lanterns.
  for (const [a, d, s] of [[1.65, 1.62, 0.17], [1.9, 1.66, 0.12]]) k.add(new THREE.CylinderGeometry(s, s * 0.7, s * 2, 9), 0xa95f3c, { at: at(a, d, s) });
  for (const [a, b] of [[1.6, 0.4], [2, -0.2], [-0.5, 2]]) for (let i = 0; i < 3; i++) { const px = HERMIT.x + a + (i - 1) * 0.16, pz = HERMIT.z + b + (i % 2) * 0.16, y = 0.5 + i * 0.16; if (Math.hypot(px - DOME.x, pz - DOME.z + 1.4) < 2.6) continue; k.bar([px, 0, pz], [px, y, pz], 0.025, 0.02, LEAF[1], 4); lit.add(new THREE.SphereGeometry(0.075, 7, 6), 0xffb347, { at: [px, y + 0.08, pz], scale: [0.8, 1.5, 0.8] }); }
}

/** Yoda: big ears, brown robe and a gnarled stick, with a few stones he keeps in the air. */
function hermit(scene: THREE.Scene) {
  const GREEN = 0x8fb45a, SHADE = 0x6f9445, ROBE = 0x9a7650, CLOAK = 0x8a6544, SAND = 0xd8bf94, INK = 0x2a1d18, mat = toon({ vertexColors: true });
  const body = new THREE.Group(), head = new THREE.Group(), k = new Kit();
  // Cloak that spreads at the hem, open over a paler tunic.
  k.add(new THREE.LatheGeometry([[0, 0], [0.4, 0], [0.38, 0.12], [0.27, 0.5], [0.2, 0.68], [0, 0.72]].map(([a, b]) => new THREE.Vector2(a, b)), 14), CLOAK).add(new THREE.LatheGeometry([[0, 0.02], [0.3, 0.02], [0.2, 0.5], [0, 0.66]].map(([a, b]) => new THREE.Vector2(a, b)), 12), SAND, { at: [0, 0, 0.1] });
  k.box(0.38, 0.06, 0.06, INK, { at: [0, 0.34, 0.33], turn: [-0.3, 0, 0] }).add(new THREE.TorusGeometry(0.15, 0.07, 6, 14), ROBE, { at: [0, 0.68, 0], turn: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) {
    k.add(new THREE.SphereGeometry(0.09, 7, 5), GREEN, { at: [s * 0.13, 0.04, 0.36], scale: [1, 0.55, 1.4] });
    k.bar([s * 0.2, 0.6, 0.02], [s * 0.33, 0.44, 0.24], 0.09, 0.13, CLOAK, 8).add(new THREE.SphereGeometry(0.065, 7, 5), GREEN, { at: [s * 0.34, 0.43, 0.3] });
  }
  // His stick.
  k.bar([0.36, 0, 0.36], [0.36, 0.5, 0.32], 0.03, 0.028, 0x5a3f2a, 6).bar([0.36, 0.5, 0.32], [0.41, 0.8, 0.32], 0.028, 0.034, 0x5a3f2a, 6).add(new THREE.SphereGeometry(0.055, 6, 5), 0x6f5036, { at: [0.41, 0.82, 0.32] });
  body.add(k.mesh(mat));
  const h = new Kit();
  h.add(new THREE.SphereGeometry(0.25, 14, 10), GREEN, { scale: [1.12, 0.9, 1] }).add(new THREE.SphereGeometry(0.17, 12, 8), GREEN, { at: [0, -0.1, 0.09], scale: [1.05, 0.7, 1] });
  for (const s of [-1, 1]) {
    // Ears nearly as wide as he is tall, pink inside.
    h.add(new THREE.ConeGeometry(0.15, 0.62, 7), GREEN, { at: [s * 0.5, 0.03, -0.02], turn: [0, 0, -s * 1.42], scale: [1, 1, 0.42] }).add(new THREE.ConeGeometry(0.095, 0.48, 6), 0xd9a083, { at: [s * 0.48, 0.025, 0.035], turn: [0, 0, -s * 1.42], scale: [1, 1, 0.3] });
    h.add(new THREE.SphereGeometry(0.062, 8, 6), 0xf6ecd0, { at: [s * 0.1, 0.03, 0.225] }).add(new THREE.SphereGeometry(0.04, 7, 5), INK, { at: [s * 0.1, 0.03, 0.262] }).box(0.13, 0.03, 0.05, SHADE, { at: [s * 0.1, 0.1, 0.235], turn: [0, 0, s * 0.16] });
    h.add(new THREE.SphereGeometry(0.07, 6, 5), 0xe9e4da, { at: [s * 0.2, 0.09, -0.12], scale: [0.7, 1, 1] });
  }
  h.box(0.15, 0.018, 0.03, SHADE, { at: [0, -0.115, 0.255] }).add(new THREE.SphereGeometry(0.03, 6, 5), SHADE, { at: [0, -0.03, 0.275] });
  for (const y of [0.17, 0.205]) h.box(0.2, 0.012, 0.03, SHADE, { at: [0, y, 0.2 - (y - 0.17) * 1.6] });
  head.add(h.mesh(mat));
  head.position.set(0, 0.9, 0.04);
  body.add(head);
  // About three feet to the top of his head.
  body.scale.setScalar(0.8);
  body.position.set(HERMIT.x, 0, HERMIT.z);
  scene.add(body);
  const stones = [0.12, 0.09, 0.14, 0.07].map((s, i) => { const m = new Kit().add(new THREE.IcosahedronGeometry(s, 0), [STONE, TRIM, 0x9a8a86][i % 3], { scale: [1.2, 0.75, 1] }).mesh(mat); scene.add(m); return m; });
  let look = 0.6;
  return (t: number, dt: number, visitor: Vec) => {
    // He turns to whoever comes close, and otherwise looks out over the pond.
    const x = visitor.x - HERMIT.x, z = visitor.z - HERMIT.z, near = Math.hypot(x, z) < 6;
    look = turnTo(look, near ? Math.atan2(x, z) : 1.2, ease(3.5, dt));
    body.rotation.y = look;
    body.position.y = Math.abs(Math.sin(t * 1.4)) * 0.015;
    head.rotation.set(Math.sin(t * 0.8) * 0.06, Math.sin(t * 0.55) * 0.2, Math.sin(t * 1.1) * 0.07);
    stones.forEach((m, i) => {
      const a = t * 0.5 + i * 1.571;
      m.position.set(HERMIT.x + 0.95 + Math.cos(a) * 0.36, 0.7 + i * 0.12 + Math.sin(t * 1.3 + i * 2) * 0.08, HERMIT.z - 0.3 + Math.sin(a) * 0.36);
      m.rotation.set(t * 0.4 + i, t * 0.6, 0);
    });
  };
}

function dome(k: Kit, lit: Kit, frame: Kit, rnd: () => number) {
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
    for (let j = 0; j < 8; j++) if (!(open(a, 0) && j < 3)) frame.bar(p(a, (j / 8) * 1.57), p(a, ((j + 1) / 8) * 1.57), 0.085, 0.085, PALE, 5);
  }
  for (const up of [0.42, 0.85, 1.22]) for (let i = 0; i < 36; i++) frame.bar(p((i / 36) * 6.283, up), p(((i + 1) / 36) * 6.283, up), 0.06, 0.06, PALE, 5);
  frame.add(new THREE.SphereGeometry(0.35, 10, 6), COPPER, { at: [x, 0.95 + r * squash, z] });
  // Gate.
  const gz = z + Math.sqrt(r * r - gate * gate);
  for (const s of [-1, 1]) { k.add(box(0.5, 2.9, 0.6, 0.05), PALE, { at: [x + s * (gate + 0.35), 1.45, gz] }); lit.box(0.14, 1.9, 0.05, CYAN, { at: [x + s * (gate + 0.35), 1.4, gz + 0.31] }); }
  k.add(box(gate * 2 + 1.3, 0.4, 0.7, 0.05), COPPER, { at: [x, 3, gz] });
  // Trees at the back and sides, low planting at the front so you can always see in.
  for (const [a, d, h] of [[-1.57, 6, 4.4], [-0.95, 5.9, 3.9], [-0.4, 5.9, 3.1]]) tree(k, x + Math.cos(a) * d, z + Math.sin(a) * d, 0, h, rnd);
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 6.283, d = 5.9 + rnd() * 0.9;
    if (Math.sin(a) > 0.75 || Math.hypot(DOME.x + Math.cos(a) * d - HUT.x, DOME.z + Math.sin(a) * d - HUT.z) < 1.7) continue;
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
  const frame = new Kit();
  dome(k, lit, frame, rnd);
  hut(k, lit, rnd);
  const yoda = hermit(scene);
  scene.add(pieces(k, lit, lamps), water(time, DOME.x, DOME.z - 1.4, 2.4));

  const glass = new THREE.Mesh(new THREE.SphereGeometry(DOME.r - 0.03, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshToonMaterial({ color: 0x8fe0dc, transparent: true, opacity: 0.17, depthWrite: false }));
  glass.scale.y = 0.82;
  glass.position.set(DOME.x, 0.85, DOME.z);
  const ribs = frame.mesh();
  scene.add(glass, ribs);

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
  return (t: number, dt: number, visitor: Vec) => {
    fire.update(t);
    yoda(t, dt, visitor);
    // Step inside and the roof goes from view, though it still casts its shadow.
    const inside = Math.hypot(visitor.x - DOME.x, visitor.z - DOME.z) < DOME.r - 0.2, shell = ribs.material as THREE.Material;
    glass.visible = shell.colorWrite = shell.depthWrite = !inside;
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4 + t * 0.12 * (i % 2 ? 1 : -1), d = 2.8 + (i % 5) * 0.75;
      flies.setMatrixAt(i, m.setPosition(DOME.x + Math.cos(a) * d, 1.2 + (i % 4) * 0.5 + Math.sin(t * 1.3 + i) * 0.35, DOME.z + Math.sin(a) * d));
    }
    flies.instanceMatrix.needsUpdate = true;
  };
}
