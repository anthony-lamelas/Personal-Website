import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { Outfit } from "./character";
import { bald, build } from "./folk";
import { RUN_SPEED, ease, turn, type Vec } from "./movement";
import { Kit, glow, toon } from "./toon";

// Everyone in the city except the visitor. All of them share a few meshes, so a crowd costs about as much to
// draw as one person.
const HIP = 0.86, THIGH = 0.42, SHIN = 0.38, WHITE = 0xffffff, DARK = 0x1c1418;

/** Forward swing, lift to the side, and elbow bend. */
export type Arm = [number, number, number];

export class Person implements Vec {
  x = 0; y = 0; z = 0;
  face = 0;
  speed = 0;
  /** Extra bend at the waist. */
  lean = 0;
  /** On a seat, or on the ground with legs out. */
  sit: false | "seat" | "ground" = false;
  away = false;
  /** Arm poses, left then right. Without them the arms swing with the walk. */
  arms: [Arm, Arm] | null = null;
  umbrella = false;
  phase = Math.random() * 6;
  stride = 0;
  tilt = 0;
  idle = Math.random() * 10;
  pose = [0, 0, 0, 0, 0, 0];
  colors: (THREE.Color | null)[] = [];
  constructor(public look: Outfit, public size = 1) {}
  at(x: number, z: number, face = 0, y = 0) { this.x = x; this.z = z; this.face = face; this.y = y; return this; }
}

/** Walks someone towards a point and returns how far is left. They end up facing `look`, if given. */
export function go(p: Person, x: number, z: number, pace: number, dt: number, look?: Vec) {
  const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz);
  p.speed += ((d < 0.08 ? 0 : Math.min(pace, d * 5)) - p.speed) * ease(9, dt);
  if (d > 0.01) { const s = Math.min(d, p.speed * dt) / d; p.x += dx * s; p.z += dz * s; }
  if (d > 0.35) p.face = turn(p.face, Math.atan2(dx, dz), ease(10, dt));
  else if (look) p.face = turn(p.face, Math.atan2(look.x - p.x, look.z - p.z), ease(8, dt));
  return d;
}

type Part = { mesh: THREE.InstancedMesh; nodes: THREE.Object3D[]; color: (o: Outfit) => number | undefined; n: number; umbrella?: boolean; far?: boolean };

export class People {
  all: Person[] = [];
  private root = new THREE.Object3D();
  private body = new THREE.Object3D();
  private chest = new THREE.Object3D();
  private head = new THREE.Object3D();
  private legs: THREE.Object3D[][] = [];
  private arms: THREE.Object3D[][] = [];
  private parts: Part[] = [];

  /** How brightly the lights people wear are shining. */
  shine = { value: 0.8 };

  constructor(scene: THREE.Scene, private max = 460) {
    const join = (to: THREE.Object3D, x: number, y: number, z: number, o = new THREE.Object3D()) => { o.position.set(x, y, z); to.add(o); return o; };
    join(this.root, 0, HIP, 0, this.body);
    join(this.body, 0, 0, 0, this.chest);
    join(this.chest, 0, 0.78, 0.01, this.head);
    for (const s of [-1, 1]) {
      const hip = join(this.body, s * 0.112, -0.02, 0), knee = join(hip, 0, -THIGH, 0), foot = join(knee, 0, -SHIN, 0);
      const shoulder = join(this.chest, s * 0.262, 0.46, 0), elbow = join(shoulder, 0, -0.27, 0);
      this.legs.push([hip, knee, foot]);
      this.arms.push([shoulder, elbow]);
    }
    const mat = toon({ vertexColors: true }), pair = (list: THREE.Object3D[][], i: number) => list.map((l) => l[i]);
    const part = (nodes: THREE.Object3D[], color: Part["color"], build: (k: Kit) => void, umbrella = false, far = false, dress: THREE.Material = mat) => {
      const k = new Kit();
      build(k);
      const mesh = new THREE.InstancedMesh(k.geometry(), dress, max * nodes.length);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * nodes.length * 3), 3);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.castShadow = mesh.receiveShadow = !far;
      mesh.frustumCulled = false;
      mesh.count = 0;
      scene.add(mesh);
      this.parts.push({ mesh, nodes, color, n: 0, umbrella, far });
    };
    const { body, chest, head, legs, arms } = this;
    part([body], (o) => o.legs, (k) => k.add(new THREE.SphereGeometry(0.2, 10, 6), WHITE, { scale: [1.12, 0.75, 0.85] }));
    part(pair(legs, 0), (o) => o.legs, (k) => k.add(new THREE.CylinderGeometry(0.128, 0.13, THIGH, 9), WHITE, { at: [0, -THIGH / 2, 0] }).add(new THREE.SphereGeometry(0.13, 9, 5), WHITE, { at: [0, -THIGH, 0] }));
    part(pair(legs, 1), (o) => o.legs, (k) => k.add(new THREE.CylinderGeometry(0.128, 0.13, SHIN, 9), WHITE, { at: [0, -SHIN / 2, 0] }));
    part(pair(legs, 2), (o) => o.shoes, (k) => k.add(new RoundedBoxGeometry(0.16, 0.12, 0.33, 1, 0.04), WHITE, { at: [0, 0.01, 0.07] }));
    part([chest], (o) => o.top, (k) => k.add(new THREE.LatheGeometry([[0, -0.05], [0.215, -0.05], [0.245, 0], [0.24, 0.3], [0.235, 0.44], [0.17, 0.55], [0.07, 0.6], [0, 0.6]].map(([x, y]) => new THREE.Vector2(x, y)), 12), WHITE, { scale: [1, 1, 0.74] }));
    part([chest], (o) => (o.coat ? o.top : undefined), (k) => k.add(new THREE.CylinderGeometry(0.235, 0.33, 0.56, 12), WHITE, { at: [0, -0.24, 0], scale: [1, 1, 0.8] })
      .add(new THREE.CylinderGeometry(0.248, 0.248, 0.06, 12), 0x8a8a8a, { at: [0, 0.04, 0], scale: [1, 1, 0.8] }).add(new THREE.CylinderGeometry(0.1, 0.17, 0.12, 9), 0x8a8a8a, { at: [0, 0.56, 0], scale: [1, 1, 0.85] }));
    part([chest], (o) => o.scarf, (k) => k.add(new THREE.TorusGeometry(0.105, 0.05, 5, 10), WHITE, { at: [0, 0.6, 0.01], turn: [Math.PI / 2, 0, 0] }).box(0.08, 0.32, 0.04, WHITE, { at: [0.08, 0.42, 0.18] }));
    part([chest], (o) => o.pack, (k) => k.add(new RoundedBoxGeometry(0.32, 0.42, 0.2, 1, 0.06), WHITE, { at: [0, 0.3, -0.26] }));
    part([head], (o) => o.skin, (k) => k.add(new THREE.SphereGeometry(0.175, 12, 8), WHITE, { scale: [0.94, 1.06, 0.98] }).add(new THREE.CylinderGeometry(0.07, 0.08, 0.14, 7), WHITE, { at: [0, -0.17, 0] }).box(0.03, 0.035, 0.03, WHITE, { at: [0, -0.04, 0.178] }));
    part([head], (o) => (["trooper", "rodian", "lantern", "diver"].includes(o.folk!) ? undefined : WHITE), (k) => { for (const s of [-1, 1]) k.box(0.03, 0.045, 0.02, DARK, { at: [s * 0.062, -0.005, 0.168] }); });
    part([head], (o) => (o.hat || o.hood || bald(o) ? undefined : o.hair), (k) => k.add(new THREE.SphereGeometry(0.192, 12, 7, 0, 7, 0, 1.75), WHITE, { at: [0, 0.03, -0.025], turn: [-0.38, 0, 0] }));
    part([head], (o) => (o.bun && !o.hat && !o.hood ? o.hair : undefined), (k) => k.add(new THREE.SphereGeometry(0.085, 8, 6), WHITE, { at: [0, 0.23, -0.06] }));
    part([head], (o) => (o.folk === "pilot" ? undefined : o.hat), (k) => k.add(new THREE.SphereGeometry(0.197, 12, 6, 0, 7, 0, 1.5), WHITE, { at: [0, 0.04, -0.01] }).add(new THREE.CylinderGeometry(0.203, 0.203, 0.05, 12), 0x9a9a9a, { at: [0, 0.05, -0.01] }));
    part([head], (o) => o.hood, (k) => k.add(new THREE.SphereGeometry(0.232, 11, 7, 0, 7, 0, 2.05), WHITE, { at: [0, 0.02, -0.045], turn: [-0.5, 0, 0], scale: [1, 1.08, 1.04] }).add(new THREE.TorusGeometry(0.13, 0.055, 5, 10), 0xc4c4c4, { at: [0, -0.17, -0.03], turn: [Math.PI / 2, 0, 0] }));
    part([head], (o) => o.mask, (k) => k.add(new THREE.SphereGeometry(0.187, 12, 5, 0, 7, 1.68, 0.95), WHITE, { at: [0, 0, 0.006], scale: [0.96, 1.08, 1.02] }));
    // Robes, hoods and the heads of everyone who isn't human.
    const IVORY = 0xf4eee2, long = ["robed", "togruta", "ithorian"], is = (f: string, c?: (o: Outfit) => number) => (o: Outfit) => (o.folk === f ? (c ? c(o) : WHITE) : undefined), skin = (o: Outfit) => o.skin;
    part([chest], (o) => (o.robe && long.includes(o.folk!) ? o.top : undefined), (k) => k.add(new THREE.CylinderGeometry(0.25, 0.36, 0.86, 10), WHITE, { at: [0, -0.38, 0], scale: [1, 1, 0.86] }).add(new THREE.CylinderGeometry(0.256, 0.26, 0.07, 10), 0x7a7a7a, { at: [0, 0.05, 0], scale: [1, 1, 0.84] }).add(new THREE.CylinderGeometry(0.13, 0.27, 0.16, 10), 0xc4c4c4, { at: [0, 0.5, -0.01], scale: [1, 1, 0.82] }));
    part([head], is("robed", (o) => o.top), (k) => k.add(new THREE.SphereGeometry(0.245, 10, 6, 0, 7, 0, 1.95), 0xd4d4d4, { at: [0, 0.02, -0.05], turn: [-0.62, 0, 0], scale: [1, 1.08, 1.05] }));
    part([head], is("twilek", skin), (k) => { for (const i of [-1, 1]) k.bar([i * 0.09, 0.1, -0.13], [i * 0.15, -0.18, -0.24], 0.085, 0.075, WHITE, 6).bar([i * 0.15, -0.18, -0.24], [i * 0.17, -0.55, -0.22], 0.075, 0.03, WHITE, 6); k.add(new THREE.SphereGeometry(0.196, 10, 5, 0, 7, 0, 1.15), 0x7a6258, { at: [0, 0.035, -0.02], turn: [-0.25, 0, 0] }); });
    part([head], is("togruta"), (k) => { for (const i of [-1, 1]) k.bar([i * 0.09, 0.12, -0.02], [i * 0.2, 0.44, -0.04], 0.085, 0.015, IVORY, 6).bar([i * 0.17, 0.02, 0.02], [i * 0.17, -0.42, 0.13], 0.07, 0.035, IVORY, 6).add(new THREE.CylinderGeometry(0.064, 0.068, 0.07, 6), 0x3f5a9a, { at: [i * 0.17, -0.1, 0.055], turn: [-0.24, 0, 0] }).add(new THREE.CylinderGeometry(0.056, 0.062, 0.07, 6), 0x3f5a9a, { at: [i * 0.17, -0.27, 0.09], turn: [-0.24, 0, 0] }); k.add(new THREE.SphereGeometry(0.19, 10, 5, 0, 7, 0, 1.3), IVORY, { at: [0, 0.03, -0.03], turn: [-0.35, 0, 0] }).bar([0, 0.02, -0.17], [0, -0.36, -0.2], 0.08, 0.03, IVORY, 6); });
    part([head], is("rodian", skin), (k) => { k.bar([0, -0.05, 0.12], [0, -0.09, 0.27], 0.075, 0.055, WHITE, 7); for (const i of [-1, 1]) k.add(new THREE.SphereGeometry(0.078, 8, 5), 0x20203a, { at: [i * 0.1, 0.05, 0.12] }).bar([i * 0.07, 0.16, 0], [i * 0.12, 0.35, 0], 0.024, 0.03, WHITE, 5).add(new THREE.ConeGeometry(0.05, 0.12, 5), WHITE, { at: [i * 0.19, 0.04, -0.02], turn: [0, 0, i * -1.3] }); });
    part([head], is("ithorian", skin), (k) => k.bar([0, -0.02, 0], [0, 0.16, 0.22], 0.12, 0.1, WHITE, 7).add(new THREE.SphereGeometry(1, 10, 6), WHITE, { at: [0, 0.2, 0.24], scale: [0.3, 0.09, 0.15] }).add(new THREE.SphereGeometry(0.05, 6, 5), DARK, { at: [0.28, 0.23, 0.27] }).add(new THREE.SphereGeometry(0.05, 6, 5), DARK, { at: [-0.28, 0.23, 0.27] }));
    part([head], is("wookiee", (o) => o.hair), (k) => { for (let i = 0; i < 12; i++) { const a = i * 2.4; k.add(new THREE.ConeGeometry(0.075, 0.3, 4), i % 2 ? WHITE : 0xd0d0d0, { at: [Math.sin(a) * 0.17, 0.02 - (i % 4) * 0.06, Math.cos(a) * 0.12 - 0.06], turn: [Math.PI, 0, 0] }); } k.box(0.09, 0.05, 0.05, 0x3a3030, { at: [0, -0.05, 0.18] }); });
    part([head], is("trooper"), (k) => k.add(new THREE.SphereGeometry(0.215, 10, 7), IVORY, { at: [0, 0.03, 0], scale: [1, 1.12, 1.05] }).box(0.3, 0.06, 0.06, 0x17171c, { at: [0, 0.05, 0.2] }).box(0.06, 0.2, 0.06, 0x17171c, { at: [0, -0.05, 0.2] }).box(0.06, 0.06, 0.34, 0x3f6fc0, { at: [0, 0.27, 0] }));
    part([chest], is("trooper"), (k) => { for (const i of [-1, 1]) k.add(new THREE.SphereGeometry(0.15, 8, 4, 0, 7, 0, 1.6), IVORY, { at: [i * 0.26, 0.45, 0], scale: [1, 0.75, 1] }); k.add(new THREE.CylinderGeometry(0.238, 0.238, 0.12, 10), 0x25232a, { at: [0, 0.02, 0], scale: [1, 1, 0.78] }).box(0.12, 0.16, 0.02, 0x3f6fc0, { at: [0.12, 0.38, 0.17] }); });
    // Officers: a tall bell of a hat with an amber lamp on top, and a bright band across the chest.
    part([head], is("police"), (k) => k.add(new THREE.SphereGeometry(0.19, 12, 6, 0, 7, 0, 1.57), 0x2f3f66, { at: [0, 0.07, 0], scale: [1, 1.5, 1.05] }).add(new THREE.CylinderGeometry(0.235, 0.245, 0.03, 14), 0x1e2a48, { at: [0, 0.07, 0] }).add(new THREE.SphereGeometry(0.05, 8, 6), 0xffb63a, { at: [0, 0.39, 0] }).box(0.09, 0.09, 0.03, 0xe8c84a, { at: [0, 0.19, 0.18] }));
    part([chest], is("police"), (k) => k.add(new THREE.CylinderGeometry(0.25, 0.25, 0.09, 12), 0xffd84a, { at: [0, 0.3, 0], scale: [1, 1, 0.76] }).add(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 10), 0x1a1e2c, { at: [0, 0.02, 0], scale: [1, 1, 0.78] }).box(0.08, 0.14, 0.05, 0xffb63a, { at: [0.12, 0.44, 0.17] }));
    // Someone in an old brass diving helmet, expecting a flood.
    part([head], is("diver"), (k) => { k.add(new THREE.SphereGeometry(0.25, 14, 9), 0xc8904a, { at: [0, 0.02, 0] }).add(new THREE.CylinderGeometry(0.2, 0.26, 0.09, 14), 0x8a5a2c, { at: [0, -0.2, 0] }).add(new THREE.TorusGeometry(0.13, 0.03, 6, 14), 0x8a5a2c, { at: [0, 0.03, 0.21] }).add(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 14), 0x1f4a4a, { at: [0, 0.03, 0.215], turn: [Math.PI / 2, 0, 0] }).box(0.05, 0.05, 0.02, 0x9ae0d0, { at: [-0.04, 0.07, 0.235] }); for (const i of [-1, 1]) k.add(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10), 0x8a5a2c, { at: [i * 0.245, 0.03, 0], turn: [0, 0, Math.PI / 2] }); });
    const tint = (folk: string): Part["color"] => (o) => (o.folk === folk ? o.hair : undefined);
    // Mushroom folk, lamp-headed folk and finned folk.
    part([head], tint("cap"), (k) => k.add(new THREE.SphereGeometry(0.34, 14, 6, 0, 7, 0, 1.57), WHITE, { at: [0, 0.05, 0], scale: [1, 0.85, 1] }));
    part([head], is("cap"), (k) => { k.add(new THREE.CylinderGeometry(0.33, 0.2, 0.05, 14), 0xf0e2d0, { at: [0, 0.035, 0] }); for (const [a, h, r] of [[0.4, 0.2, 0.25], [2, 0.24, 0.2], [3.4, 0.18, 0.27], [5, 0.22, 0.23]]) k.add(new THREE.SphereGeometry(0.055, 7, 5), 0xfff3e0, { at: [Math.sin(a) * r, 0.03 + h, Math.cos(a) * r], scale: [1, 0.6, 1] }); });
    part([head], is("lantern"), (k) => { k.add(new THREE.CylinderGeometry(0.1, 0.17, 0.08, 10), 0x4a4550, { at: [0, 0.2, 0] }).add(new THREE.TorusGeometry(0.06, 0.015, 5, 10), 0x4a4550, { at: [0, 0.29, 0] }).add(new THREE.CylinderGeometry(0.17, 0.12, 0.05, 10), 0x4a4550, { at: [0, -0.17, 0] }); for (let i = 0; i < 4; i++) k.box(0.02, 0.34, 0.02, 0x4a4550, { at: [Math.cos(i * 1.571 + 0.785) * 0.18, 0.02, Math.sin(i * 1.571 + 0.785) * 0.18] }); for (const i of [-1, 1]) k.box(0.035, 0.08, 0.03, 0x3a2430, { at: [i * 0.06, 0.01, 0.165] }); });
    part([head], tint("fin"), (k) => { k.add(new THREE.ConeGeometry(0.17, 0.36, 4), WHITE, { at: [0, 0.23, -0.06], scale: [0.18, 1, 1.2], turn: [-0.35, 0, 0] }); for (const i of [-1, 1]) k.add(new THREE.ConeGeometry(0.11, 0.27, 4), WHITE, { at: [i * 0.23, 0.02, -0.03], scale: [1, 1, 0.2], turn: [0, 0, -i * 1.25] }); });
    part([head], is("pilot", (o) => o.hat ?? IVORY), (k) => k.add(new THREE.SphereGeometry(0.215, 10, 7, 0, 7, 0, 1.75), WHITE, { at: [0, 0.03, -0.02], turn: [-0.3, 0, 0] }).box(0.05, 0.1, 0.3, 0x9a9a9a, { at: [0, 0.2, -0.02] }).box(0.28, 0.07, 0.06, 0x3a3f4c, { at: [0, 0.09, 0.17] }));
    part(pair(arms, 0), (o) => o.top, (k) => k.add(new THREE.SphereGeometry(0.088, 8, 6), WHITE).add(new THREE.CylinderGeometry(0.086, 0.088, 0.27, 8), WHITE, { at: [0, -0.135, 0] }));
    part(pair(arms, 1), (o) => o.top, (k) => k.add(new THREE.SphereGeometry(0.088, 8, 5), WHITE).add(new THREE.CylinderGeometry(0.088, 0.074, 0.25, 8), WHITE, { at: [0, -0.125, 0] }));
    part(pair(arms, 1), (o) => o.skin, (k) => k.add(new THREE.SphereGeometry(0.064, 7, 5), WHITE, { at: [0, -0.29, 0.005], scale: [0.85, 1.15, 1] }));
    part([chest], (o) => o.scarf ?? o.hat ?? 0x3f7f96, (k) => k.add(new THREE.ConeGeometry(0.72, 0.34, 8, 1, true), WHITE, { at: [0.2, 1.42, 0.12] }).add(new THREE.ConeGeometry(0.72, 0.3, 8), 0x9a9a9a, { at: [0.2, 1.4, 0.12] }).bar([0.2, 0.4, 0.2], [0.2, 1.62, 0.12], 0.02, 0.02, 0x6a6a6a, 5), true);
    const lit = glow(this.shine, 0xffffff, { vertexColors: true });
    part([chest], (o) => o.glow, (k) => k.add(new THREE.TorusGeometry(0.2, 0.038, 6, 14), WHITE, { at: [0, 0.5, 0.01], turn: [Math.PI / 2 + 0.16, 0, 0], scale: [1, 0.85, 1] }), false, false, lit);
    part(pair(arms, 1), (o) => o.glow, (k) => k.add(new THREE.TorusGeometry(0.085, 0.03, 5, 10), WHITE, { at: [0, -0.2, 0], turn: [Math.PI / 2, 0, 0] }), false, false, lit);
    // From a long way off everyone is three plain shapes that don't bend.
    part([this.root], (o) => (o.robe ? o.top : o.legs), (k) => k.add(new THREE.CylinderGeometry(0.2, 0.17, HIP, 5, 1, true), WHITE, { at: [0, HIP / 2, 0], scale: [1.1, 1, 0.8] }), false, true);
    part([this.root], (o) => o.top, (k) => k.add(new THREE.CylinderGeometry(0.27, 0.28, 0.66, 6), WHITE, { at: [0, HIP + 0.25, 0], scale: [1.15, 1, 0.75] }), false, true);
    part([this.root], (o) => (o.folk === "robed" ? o.top : o.folk === "trooper" ? WHITE : o.folk === "police" ? 0x2f3f66 : o.folk === "cap" ? o.hair : o.folk === "diver" ? o.skin : o.folk === "wookiee" ? o.hair : o.hood ?? o.hat ?? (bald(o) ? o.skin : o.hair)), (k) => k.add(new THREE.SphereGeometry(0.2, 6, 4), WHITE, { at: [0, HIP + 0.82, 0] }), false, true);
  }

  add(look: Outfit, size = 1) {
    if (this.all.length >= this.max) throw new Error("The city is full");
    const p = new Person(look, size * build(look));
    p.colors = this.parts.map(({ color }) => { const c = color(look); return c === undefined ? null : new THREE.Color(c); });
    this.all.push(p);
    return p;
  }

  private stand(p: Person, dt: number) {
    const run = Math.min(1, Math.max(0, (p.speed - 3.4) / (RUN_SPEED - 3.4))), target = Math.min(1, p.speed / 2.2);
    p.stride += (target - p.stride) * ease(14, dt);
    p.tilt += ((0.05 + run * 0.17) * target + p.lean - p.tilt) * ease(8, dt);
    p.idle += dt;
    const m = p.stride, swing = (0.5 + run * 0.34) * m;
    p.phase += (Math.PI * p.speed * dt) / (2 * (THIGH + SHIN) * Math.sin(0.5 + run * 0.34) * (1.12 + run * 0.35));
    this.root.position.set(p.x, p.y, p.z);
    this.root.rotation.y = p.face;
    this.root.scale.setScalar(p.size);
    const down = p.sit === "ground" ? 0.72 : p.sit ? 0.36 : 0;
    this.body.position.y = HIP - down - 0.012 - m * (0.05 + run * 0.02) + m * Math.abs(Math.cos(p.phase)) * (0.05 + run * 0.05);
    this.body.rotation.set(p.tilt, Math.sin(p.phase) * 0.07 * m, Math.cos(p.phase) * 0.025 * m);
    this.legs.forEach(([hip, knee, foot], i) => {
      if (p.sit) { hip.rotation.x = -1.5 - p.tilt; knee.rotation.x = p.sit === "ground" ? 0.1 : 1.5; foot.rotation.x = 0; return; }
      const q = p.phase + i * Math.PI, lift = Math.max(0, Math.cos(q + 0.25));
      hip.rotation.x = -Math.sin(q) * swing - lift * 0.2 * m - p.tilt;
      knee.rotation.x = (0.08 + lift * (0.75 + run * 0.65)) * m;
      foot.rotation.x = -(hip.rotation.x + knee.rotation.x + p.tilt) * 0.65;
    });
    this.arms.forEach(([shoulder, elbow], i) => {
      const s = Math.sin(p.phase + (i + 1) * Math.PI), side = i ? 1 : -1, breathe = Math.sin(p.idle * 1.9);
      const want: Arm = p.arms ? p.arms[i] : p.umbrella && i ? [-0.6, 0.05, 1.5] : p.sit ? [-0.6, 0.06, 0.5]
        : [-s * swing * 0.85 + 0.04, 0.13 + 0.02 * breathe, 0.16 + m * 0.2 + run * 1.05 + Math.max(0, s) * 0.2 * m];
      // Poses ease in, so nobody snaps from one to the next.
      const k = p.arms || p.sit ? ease(16, dt) : 1;
      for (let j = 0; j < 3; j++) p.pose[i * 3 + j] += (want[j] - p.pose[i * 3 + j]) * k;
      shoulder.rotation.set(p.pose[i * 3], 0, side * p.pose[i * 3 + 1]);
      elbow.rotation.x = -p.pose[i * 3 + 2];
    });
    this.chest.position.y = Math.sin(p.idle * 1.9) * 0.008 * (1 - m);
    this.chest.rotation.y = -Math.sin(p.phase) * 0.13 * m;
    this.head.rotation.set(-p.tilt * 0.7, Math.sin(p.phase) * 0.06 * m + Math.sin(p.idle * 0.5) * 0.18 * (1 - m), 0);
  }

  /** Poses and draws everyone within `reach` who isn't behind the camera. Past `close` they're drawn plainly. */
  update(dt: number, eye: Vec, reach: number, close: number, ahead: Vec) {
    for (const part of this.parts) part.n = 0;
    for (const p of this.all) {
      const dx = p.x - eye.x, dz = p.z - eye.z, d = dx * dx + dz * dz;
      if (p.away || d > reach * reach || dx * ahead.x + dz * ahead.z < -34) continue;
      const far = d > close * close;
      if (far) {
        p.idle += dt;
        this.root.position.set(p.x, p.y - (p.sit === "ground" ? 0.72 : p.sit ? 0.36 : 0), p.z);
        this.root.rotation.set(0, p.face, Math.sin(p.idle * 8) * 0.06 * Math.min(1, p.speed));
        this.root.scale.setScalar(p.size);
        this.root.updateMatrix();
        this.root.matrixWorld.copy(this.root.matrix);
      } else {
        this.root.rotation.z = 0;
        this.stand(p, dt);
        this.root.updateMatrixWorld(true);
      }
      this.parts.forEach((part, i) => {
        const c = p.colors[i];
        if (!c || !!part.far !== far || (part.umbrella && !p.umbrella)) return;
        for (const node of part.nodes) {
          part.mesh.setMatrixAt(part.n, node.matrixWorld);
          part.mesh.setColorAt(part.n++, c);
        }
      });
    }
    for (const { mesh, n } of this.parts) {
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }
}
