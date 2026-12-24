import * as THREE from "three";
import type { Outfit } from "./character";
import { CHATS } from "./crowd";
import { galactic } from "./folk";
import { BANDSTAND, BENCHES, FAR_BENCHES, MONUMENT, PARASOLS, PIER_TABLES, QUAYS, TABLES } from "./layout";
import { BLANKETS, KITES } from "./meadow";
import type { Vec } from "./movement";
import { COPPER, DARK, box, pieces } from "./parts";
import type { Arm, People, Person } from "./people";
import { DECK_Y, STOPS } from "./rail";
import { Kit, glow, painted, seeded } from "./toon";
import { views } from "./views";

type Lamps = { value: number };
const TOPS = [0xc24d33, 0x35757a, 0xb98246, 0x5b5872, 0xd9cdb8, 0x4f6b4a, 0xe0ac38, 0x8a5d74, 0x2f6f86, 0xe0703c], SKIN = [0xd99a6c, 0x8a5637, 0xe0ab80, 0xb97a52, 0x7a4a30, 0xc98d63], HAIR = [0x2a1d1a, 0x17120f, 0x5b3522, 0x6b3b22];

/** Everything that makes the place feel lived in: chats, music, picnics and birds. */
export function life(scene: THREE.Scene, lamps: Lamps, people: People) {
  const rnd = seeded(191), pick = <T>(l: T[]) => l[Math.floor(rnd() * l.length)];
  const someone = (more: Partial<Outfit> = {}): Outfit => {
    const coat = rnd() > 0.5;
    return galactic({ top: pick(TOPS), legs: pick([0x37333f, 0x35506a, 0x4b4450, 0x2b2629]), shoes: rnd() > 0.5 ? 0x2a2429 : 0xf4efe6, hair: pick(HAIR), skin: pick(SKIN), bun: rnd() > 0.7, hat: rnd() > 0.78 ? pick(TOPS) : undefined, scarf: rnd() > 0.8 ? pick(TOPS) : undefined, pack: rnd() > 0.84 ? pick(TOPS) : undefined, coat, ...more }, more.legs || more.hat ? ["human"] : undefined);
  };
  const put = (x: number, z: number, face: number, more?: Partial<Outfit>, y = 0) => people.add(someone(more), 0.95 + rnd() * 0.1).at(x, z, face, y);

  // One person in each group talks with their hands while the others listen; they take turns.
  const chats = CHATS.map(([x, z, n]) => {
    const turn = rnd() * 6;
    return { beat: rnd() * 10, list: Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * 6.283; return put(x + Math.sin(a) * 0.62, z + Math.cos(a) * 0.62, a + Math.PI); }) };
  });
  const resting: Person[] = [];
  for (const { x, z } of [...BENCHES, ...FAR_BENCHES]) for (const s of [-0.5, 0.5]) if (rnd() < 0.42) { const p = put(x + s, z + 0.06, (rnd() - 0.5) * 0.5, { coat: false, pack: undefined }); p.sit = "seat"; resting.push(p); }
  for (const { x, z } of [...TABLES, ...PIER_TABLES]) for (const s of [-1, 1]) if (rnd() < 0.62) { const p = put(x + s * 0.92, z, (-s * Math.PI) / 2, { coat: false, pack: undefined }); p.sit = "seat"; p.arms = [[-0.75, 0.05, 0.9], [-0.75, 0.05, 0.9]]; resting.push(p); }
  for (const { x, z } of BLANKETS) for (const [a, b, f] of [[-0.75, -0.2, 1.2], [0.7, -0.6, -0.9]]) { const p = put(x + a, z + b, f, { coat: false, pack: undefined }); p.sit = "ground"; resting.push(p); }
  for (const [i, { x, z }] of PARASOLS.entries()) if (i !== 2) { const p = put(x - 0.55, z - 0.1, 0, { coat: false, legs: pick(SKIN), scarf: undefined, pack: undefined }, 0.26); p.sit = "ground"; p.lean = -0.5; resting.push(p); }
  // Waiting for a train.
  for (const s of STOPS) for (const d of [-3.4, 1.6]) {
    if (rnd() < 0.25) continue;
    const a = s.s && (s.alongX ? s.spot.x : s.spot.z) + d, across = (s.alongX ? s.spot.z : s.spot.x) + s.side * 0.5;
    put(s.alongX ? a : across, s.alongX ? across : a, s.alongX ? (s.side > 0 ? Math.PI : 0) : (-s.side * Math.PI) / 2, {}, DECK_Y);
  }
  // Kite flyers, one arm up with the string, and somebody leaning on the rail at the end of the pier.
  for (const { x, z } of KITES) put(x + 0.15, z, -2.4, { coat: false }).arms = [[-0.4, 0.1, 0.8], [-2.3, 0.1, 0.4]];
  put(QUAYS[4].x0 + 0.62, 36.6, -1.57, { hat: 0xe0ac38 }).arms = [[-0.9, 0, 0.6], [-1, 0, 0.5]];

  // Two people looking up at the monument.
  for (const [a, b, f] of [[-3.8, 4.9, 2.5], [-2.6, 4.2, 2.7]]) put(MONUMENT.x + a, MONUMENT.z + b, f, { hat: undefined }, MONUMENT.h).bow = -0.35;

  // The band, with instruments they stand behind.
  const k = new Kit(), lit = new Kit(), { x: bx, z: bz } = BANDSTAND, wood = 0xb5653f, band: { p: Person; play: (t: number) => [Arm, Arm] }[] = [];
  const player = (x: number, z: number, y: number, play: (t: number) => [Arm, Arm], more: Partial<Outfit> = {}) => { const p = put(x, z, 0.4, { coat: false, pack: undefined, scarf: undefined, top: 0x7a2f3a, hat: 0x33222e, ...more }, y); band.push({ p, play }); return p; };
  const strum = (rate: number) => (t: number): [Arm, Arm] => [[-0.5 + Math.sin(t * rate) * 0.18, 0.05, 1.5], [-0.85, 0.35, 1.2]];
  const guitar = (x: number, z: number, y: number) => k.add(new THREE.SphereGeometry(1, 10, 7), wood, { at: [x + 0.12, y + 1.02, z + 0.3], scale: [0.27, 0.22, 0.08], turn: [0, 0.4, 0.3] }).bar([x + 0.25, y + 1.08, z + 0.28], [x + 0.82, y + 1.4, z + 0.1], 0.035, 0.03, 0x5a3426, 5);
  const by = 0.68;
  player(bx - 1.5, bz + 0.9, by, strum(9)); guitar(bx - 1.5, bz + 0.9, by);
  player(bx + 1.5, bz + 0.7, by, (t) => [[-1.4, 0.1, 1.3 + Math.sin(t * 8) * 0.08], [-1.5, 0.05, 1.2]]);
  k.bar([bx + 1.62, by + 1.5, bz + 0.95], [bx + 1.9, by + 1.5, bz + 1.5], 0.03, 0.04, 0xe8aa35, 7).add(new THREE.ConeGeometry(0.15, 0.24, 10), 0xe8aa35, { at: [bx + 1.95, by + 1.5, bz + 1.6], turn: [-Math.PI / 2, 0, -0.47] });
  player(bx + 0.2, bz + 1.5, by, (t) => [[-0.7, 0.1, 1.1], [-0.6, 0.35 + Math.sin(t * 3.4) * 0.3, 0.7]]);
  k.add(new THREE.SphereGeometry(1, 10, 8), wood, { at: [bx + 0.35, by + 0.5, bz + 1.95], scale: [0.3, 0.42, 0.13], turn: [-0.15, 0.4, 0] }).add(new THREE.SphereGeometry(1, 10, 8), wood, { at: [bx + 0.32, by + 0.9, bz + 1.9], scale: [0.22, 0.25, 0.12], turn: [-0.15, 0.4, 0] }).bar([bx + 0.32, by + 0.9, bz + 1.95], [bx + 0.25, by + 1.55, bz + 1.8], 0.03, 0.03, 0x5a3426, 5);
  player(bx - 0.2, bz - 1.1, by, (t) => [[-0.8 + Math.max(0, Math.sin(t * 10)) * -0.4, 0.2, 0.7], [-0.8 + Math.max(0, Math.sin(t * 10 + 3.1)) * -0.4, 0.2, 0.7]]);
  for (const [dx, dz, r, h] of [[-0.75, -0.6, 0.28, 0.5], [0.35, -0.55, 0.28, 0.5], [-0.2, -0.45, 0.42, 0.62]]) k.add(new THREE.CylinderGeometry(r, r, 0.36, 12), 0xb8433f, { at: [bx + dx, by + h, bz + dz] }).add(new THREE.CylinderGeometry(r - 0.02, r - 0.02, 0.38, 12), 0xf0e2c8, { at: [bx + dx, by + h, bz + dz] });
  k.add(new THREE.CylinderGeometry(0.3, 0.3, 0.02, 12), 0xe8aa35, { at: [bx + 0.75, by + 1.05, bz - 0.9], turn: [0.2, 0, 0.1] }).bar([bx + 0.75, by, bz - 0.9], [bx + 0.75, by + 1.05, bz - 0.9], 0.02, 0.02, DARK, 4);
  // A busker outside the bar, with a hat out for coins.
  const sx = 37.4, sz = 63.6;
  player(sx, sz, 0, strum(7), { top: 0x3f7f96, hat: 0xc98a3c }); guitar(sx, sz, 0);
  k.add(box(0.5, 0.7, 0.4, 0.05), 0x2a2429, { at: [sx - 0.9, 0.35, sz - 0.3] }).add(new THREE.CylinderGeometry(0.2, 0.15, 0.14, 10), COPPER, { at: [sx + 0.3, 0.07, sz + 1] });
  lit.box(0.3, 0.05, 0.03, 0xffb35a, { at: [sx - 0.9, 0.5, sz - 0.09] });
  scene.add(pieces(k, lit, lamps));
  const dancers = [[bx - 1.6, bz + 5], [bx - 0.6, bz + 5.7], [bx + 1.2, bz + 5.1], [bx + 2.3, bz + 5.8], [sx + 1.5, sz + 2.6], [sx - 1.1, sz + 2.9]].map(([x, z]) => put(x, z, Math.PI, { coat: false, pack: undefined }));
  for (const [x, z] of [[bx - 3.2, bz + 4.4], [bx + 3.8, bz + 4.2], [sx + 2.6, sz + 1.6], [sx + 0.3, sz + 3.4]]) put(x, z, Math.atan2((x < 80 ? sx : bx) - x, (x < 80 ? sz : bz) - z));

  // Notes drifting up from whoever is playing.
  const note = new Kit().add(new THREE.SphereGeometry(0.1, 7, 5), 0xffffff, { scale: [1.2, 0.85, 0.6] }).box(0.035, 0.42, 0.04, 0xffffff, { at: [0.1, 0.2, 0] }).box(0.16, 0.06, 0.04, 0xffffff, { at: [0.17, 0.38, 0] }).geometry();
  const NOTES = 14, notes = new THREE.InstancedMesh(note, glow(lamps, 0xffffff, { vertexColors: true }), NOTES), o = new THREE.Object3D();
  for (let i = 0; i < NOTES; i++) notes.setColorAt(i, new THREE.Color([0xffd35c, 0x8df3ff, 0xff9d7a][i % 3]));
  notes.frustumCulled = false;
  scene.add(notes);

  const speak = views(scene, lamps, people);

  // Birds: a body and two wings each. Pigeons peck about until you walk up; gulls circle the pier.
  const FLOCKS: Vec[] = [{ x: 60, z: -65.6 }, { x: 41.6, z: 1.6 }, { x: -30.6, z: 26.6 }, { x: 5.4, z: -36.4 }, { x: 62, z: 54.6 }, { x: 41, z: -105.4 }], EACH = 7, GULLS = 16;
  const COUNT = FLOCKS.length * EACH + GULLS, mat = painted({ vertexColors: true });
  const body = new THREE.InstancedMesh(new Kit().add(new THREE.SphereGeometry(0.13, 8, 6), 0xffffff, { scale: [0.8, 0.8, 1.45] }).add(new THREE.SphereGeometry(0.075, 7, 5), 0xd8d8e0, { at: [0, 0.13, 0.17] }).box(0.03, 0.03, 0.08, 0xe8a035, { at: [0, 0.13, 0.26] }).box(0.1, 0.02, 0.16, 0xc8c8d0, { at: [0, 0.02, -0.24] }).geometry(), mat, COUNT);
  const wings = new THREE.InstancedMesh(new Kit().box(0.34, 0.025, 0.2, 0xffffff, { at: [0.17, 0, 0] }).box(0.16, 0.022, 0.13, 0x9a9aa8, { at: [0.41, 0, -0.03] }).geometry(), painted({ vertexColors: true, side: THREE.DoubleSide }), COUNT * 2);
  body.castShadow = true;
  body.frustumCulled = wings.frustumCulled = false;
  scene.add(body, wings);
  const birds = Array.from({ length: COUNT }, (_, i) => {
    const gull = i >= FLOCKS.length * EACH, f = Math.floor(i / EACH), c = new THREE.Color(gull ? 0xf6f3ee : pick([0x8f94a8, 0xa8a3b0, 0x7a7f96, 0xc9bfb4]));
    body.setColorAt(i, c); wings.setColorAt(i * 2, c); wings.setColorAt(i * 2 + 1, c);
    return { gull, f, x: (rnd() - 0.5) * 3.2, z: (rnd() - 0.5) * 2.6, face: rnd() * 6.3, seed: rnd() * 10 };
  });
  const flocks = FLOCKS.map(() => ({ up: 0, scared: 0 }));
  const root = new THREE.Object3D(), wing = [1, -1].map((s) => { const w = new THREE.Object3D(); w.position.set(s * 0.07, 0.05, 0); root.add(w); return w; });

  return (t: number, dt: number, visitor: Vec, eye: Vec) => {
    speak(t);
    for (const c of chats) {
      const who = Math.floor((t + c.beat) / 3.4) % c.list.length;
      c.list.forEach((p, i) => { const s = Math.sin(t * 4.2 + c.beat); p.arms = i === who ? [[-0.55 + s * 0.2, 0.2, 1.2 + s * 0.3], [-0.5 - Math.sin(t * 3.1 + c.beat) * 0.25, 0.22, 1.1]] : null; });
    }
    for (const { p, play } of band) { p.arms = play(t); p.lean = Math.sin(t * 5) * 0.04; }
    dancers.forEach((p, i) => { const b = t * 5 + i; p.y = Math.abs(Math.sin(b)) * 0.11; p.face = Math.PI + Math.sin(t * 1.3 + i * 2) * 1.1; p.arms = [[-1.6 + Math.sin(b) * 0.7, 0.5, 0.7], [-1.6 - Math.sin(b) * 0.7, 0.5, 0.7]]; });
    for (let i = 0; i < NOTES; i++) {
      const f = (t * 0.28 + i / NOTES) % 1, busk = i % 3 === 0;
      o.position.set((busk ? sx : bx + ((i * 1.7) % 3) - 1.5) + Math.sin(t * 1.4 + i) * 0.3, (busk ? 1.9 : 3.4) + f * 2.4, (busk ? sz : bz + 3) + 0.3);
      o.rotation.set(0, Math.PI / 4, Math.sin(t * 2 + i) * 0.3);
      o.scale.setScalar(Math.sin(f * Math.PI) * 1.15);
      o.updateMatrix();
      notes.setMatrixAt(i, o.matrix);
    }
    notes.instanceMatrix.needsUpdate = true;
    flocks.forEach((f, i) => {
      const near = Math.hypot(visitor.x - FLOCKS[i].x, visitor.z - FLOCKS[i].z);
      f.scared = near < 3.3 ? 5 : Math.max(0, f.scared - dt);
      f.up = Math.min(1, Math.max(0, f.up + (f.scared > 0 ? dt / 1.1 : -dt / 2.2)));
    });
    birds.forEach((b, i) => {
      let flap = 0;
      if (b.gull) {
        const over = i % 2, a = t * (0.22 + (i % 3) * 0.03) + b.seed, r = 9 + b.seed;
        root.position.set((over ? -56 : 20) + Math.cos(a) * r * 1.5 + b.x * 2, (over ? 7 : 11) + Math.sin(t * 0.5 + b.seed) * 1.3, (over ? 24 : -20) + Math.sin(a) * r);
        root.rotation.set(0, -a, 0.25);
        flap = Math.sin(t * 5 + b.seed) * (Math.sin(t * 0.6 + b.seed) > 0 ? 0.55 : 0.12);
        root.scale.setScalar(1.75);
      } else {
        const at = FLOCKS[b.f], up = flocks[b.f].up, s = up * up * (3 - 2 * up), a = t * 1.5 + b.seed, r = 3.5 + b.seed * 0.35;
        // Little hops between pecks on the ground, then a loop overhead.
        const hop = Math.floor(t * 0.4 + b.seed), gx = at.x + b.x + Math.sin(hop * 2.3 + b.seed) * 0.5, gz = at.z + b.z + Math.cos(hop * 1.7 + b.seed) * 0.5;
        root.position.set(gx + (at.x + Math.cos(a) * r - gx) * s, 0.13 + s * (4.5 + b.seed * 0.25), gz + (at.z + Math.sin(a) * r - gz) * s);
        const peck = up === 0 && Math.sin(t * 1.7 + b.seed * 3) > 0.4 ? 0.5 + Math.sin(t * 13 + b.seed) * 0.25 : 0;
        root.rotation.set(peck, up > 0 ? -a : b.face + hop * 1.9, 0);
        root.scale.setScalar(1.15);
        flap = up > 0 ? Math.sin(t * 19 + b.seed) * 0.9 : -99;
      }
      root.visible = Math.hypot(root.position.x - eye.x, root.position.z - eye.z) < 130;
      wing[0].rotation.set(0, 0, flap); wing[1].rotation.set(0, 0, -flap); wing[1].scale.x = -1;
      // Folded flat against the body on the ground.
      for (const w of wing) w.scale.z = flap === -99 ? 0.01 : 1;
      if (flap === -99) { wing[0].rotation.z = -1.4; wing[1].rotation.z = 1.4; }
      root.updateMatrixWorld(true);
      body.setMatrixAt(i, root.matrixWorld);
      wing.forEach((w, j) => wings.setMatrixAt(i * 2 + j, w.matrixWorld));
    });
    body.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true;
  };
}
