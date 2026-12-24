import * as THREE from "three";
import { drawLetters, letters } from "../letters";
import { box, pieces } from "../parts";
import { Kit, canvasTexture, glow, seeded, toon } from "../toon";

const RUST = 0x8a5238, OLD = 0x6a4636, IRON = 0x3a3a40, STEEL = 0x7d8488;

/** A little readout that counts through the levels. */
function counter() {
  let shown = -1;
  const map = canvasTexture(32, 12, () => {}), c = (map.image as HTMLCanvasElement).getContext("2d")!;
  map.magFilter = map.minFilter = THREE.NearestFilter;
  map.generateMipmaps = false;
  const set = (n: number) => {
    if (n === shown) return;
    shown = n;
    c.fillStyle = "#1a0f0c"; c.fillRect(0, 0, 32, 12);
    drawLetters(c, String(n).padStart(4, "0"), 4, 3, 1, "#ff9a3c");
    map.needsUpdate = true;
  };
  return { map, set };
}

/** The freight lift: a rusty box with sliding doors on its +x side, a counter over them and a sign that can't stay lit. */
export function liftHouse(lamps: { value: number }, name: string) {
  const g = new THREE.Group(), k = new Kit(), lit = new Kit();
  k.box(2.7, 0.14, 2.5, IRON, { at: [0, 0.07, 0] }).box(0.12, 3.1, 2.5, OLD, { at: [-1.35, 1.6, 0] });
  for (const s of [-1, 1]) {
    k.box(2.7, 3.1, 0.12, RUST, { at: [0, 1.6, s * 1.2] }).box(0.22, 3.2, 0.3, IRON, { at: [1.3, 1.6, s * 1.12] });
    for (let i = 0; i < 4; i++) k.box(0.1, 3, 0.06, OLD, { at: [-1 + i * 0.6, 1.6, s * 1.28] });
    k.box(2.6, 0.12, 0.08, STEEL, { at: [0, 1.1, s * 1.29] });
    for (let i = 0; i < 7; i++) lit.box(0.02, 0.16, 0.1, i % 2 ? 0x2a2420 : 0xffc23c, { at: [1.42, 0.35 + i * 0.16, s * 1.12] });
  }
  k.add(box(2.9, 0.24, 2.7, 0.06), IRON, { at: [0, 3.22, 0] }).box(0.24, 0.5, 2.3, IRON, { at: [1.28, 2.88, 0] });
  // Winding gear on the roof.
  k.add(new THREE.CylinderGeometry(0.42, 0.42, 0.9, 12), OLD, { at: [-0.4, 3.75, 0], turn: [Math.PI / 2, 0, 0] }).box(0.5, 0.5, 0.5, STEEL, { at: [-0.4, 3.56, 0.7] });
  lit.box(1.8, 0.06, 0.3, 0xffd9a0, { at: [-0.1, 3.06, 0] });
  g.add(pieces(k, lit, lamps));

  const door = new Kit();
  door.box(0.08, 2.5, 0.98, 0x9a6a48).box(0.1, 0.16, 0.98, 0xd0a040, { at: [0, -0.3, 0] });
  for (let i = 0; i < 5; i++) door.box(0.11, 0.05, 0.98, 0x5a3a2c, { at: [0, -1 + i * 0.5, 0] });
  const geo = door.geometry(), mat = toon({ vertexColors: true }), leaves = [-1, 1].map((s) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.position.set(1.22, 1.38, s * 0.49); g.add(m); return m; });

  const { map, set } = counter(), screen = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.4), glow({ value: 1 }, 0xffffff, { map }));
  screen.rotation.y = Math.PI / 2;
  screen.position.set(1.42, 2.9, 0);
  g.add(screen);
  const spark = { value: 1 }, text = new Kit(), dot = 0.105;
  letters(text, name, 1.3, 3.95, 0, dot, 0xff5a3c, true);
  const sign = new THREE.Mesh(text.geometry(), glow(spark, 0xffffff, { vertexColors: true }));
  const back = new Kit();
  back.add(box(0.12, 1.05, name.length * 6 * dot + 0.3, 0.04), 0x241c20, { at: [1.2, 3.95, 0] });
  g.add(sign, back.mesh());
  return {
    group: g, level: set,
    /** 0 is shut and 1 is wide open. */
    open(f: number) { leaves.forEach((m, i) => { m.position.z = (i ? 1 : -1) * (0.49 + f * 0.62); }); },
    /** The sign cuts out every few seconds. */
    flicker(t: number) { const s = t % 5.3; spark.value = s < 0.08 || (s > 0.16 && s < 0.22) || (s > 0.9 && s < 0.96) ? 0.05 : 1; },
  };
}

/** What you see on the way: an open cage with the shaft's two far walls sliding past. */
export function liftShaft(lamps: { value: number }) {
  const g = new THREE.Group(), cage = new Kit(), glowing = new Kit(), rnd = seeded(61), STEP = 7.2, REACH = 4;
  cage.box(2.7, 0.2, 2.5, IRON, { at: [0, -0.1, 0] }).box(2.5, 0.03, 2.3, 0x59544e, { at: [0, 0.01, 0] });
  for (const [x, z] of [[-1.3, -1.2], [1.3, -1.2], [-1.3, 1.2], [1.3, 1.2]]) cage.box(0.1, x > 0 && z > 0 ? 1.1 : 3, 0.1, RUST, { at: [x, x > 0 && z > 0 ? 0.55 : 1.5, z] });
  for (const y of [0.55, 1.05]) cage.box(2.6, 0.06, 0.06, 0xd0a040, { at: [0, y, 1.2] }).box(2.6, 0.06, 0.06, RUST, { at: [0, y, -1.2] }).box(0.06, 0.06, 2.4, RUST, { at: [-1.3, y, 0] }).box(0.06, 0.06, 2.4, 0xd0a040, { at: [1.3, y, 0] });
  cage.box(0.08, 0.08, 2.5, RUST, { at: [-1.3, 3, 0] }).box(2.7, 0.08, 0.08, RUST, { at: [0, 3, -1.2] }).bar([-1.3, 3, -1.2], [-1.3, 26, -1.2], 0.05, 0.05, STEEL, 5);
  glowing.box(0.1, 0.1, 0.5, 0xffd9a0, { at: [-1.24, 2.9, 0] });
  g.add(pieces(cage, glowing, lamps));
  const walls = new THREE.Group(), k = new Kit(), lit = new Kit();
  for (let i = -REACH; i <= REACH; i++) {
    const y = i * STEP, seed = seeded(9);
    for (const side of [0, 1]) {
      const at = (a: number, up: number, out: number): [number, number, number] => (side ? [-2.7 - 0.6 + out, y + up, a] : [a, y + up, -2.7 - 0.6 + out]), size = (w: number, h: number, d: number): [number, number, number] => (side ? [d, h, w] : [w, h, d]);
      k.box(...size(22, STEP, 0.4), side ? 0x3f4a44 : 0x37413d, { at: at(8, 0, 0) });
      for (let j = 0; j < 7; j++) { const w = 1.2 + seed() * 2, h = 0.8 + seed() * 2.4, a = -1.6 + j * 2.7, up = (seed() - 0.5) * 4.4; k.box(...size(w, h, 0.4), [0x55625a, 0x5f5340, 0x475450][j % 3], { at: at(a, up, 0.24) }); if (j % 2) lit.box(...size(w * 0.55, 0.1, 0.06), [0xffb050, 0x7af0a0, 0x62e6f2][j % 3], { at: at(a, up + h * 0.3, 0.47) }); }
      k.box(...size(22, 0.35, 0.8), IRON, { at: at(8, STEP / 2 - 0.2, 0.2) });
      lit.box(...size(3.4, 0.16, 0.08), 0xffc070, { at: at(0.4, STEP / 2 - 0.52, 0.55) });
      for (const p of [2.2, 2.7]) k.box(...size(0.26, STEP, 0.26), p > 2.5 ? RUST : STEEL, { at: at(p + rnd() * 0.02, 0, 0.5) });
    }
  }
  walls.add(pieces(k, lit, lamps));
  g.add(walls);
  return { group: g, /** Metres travelled downwards. */ slide(m: number) { walls.position.y = ((m % STEP) + STEP) % STEP; } };
}
