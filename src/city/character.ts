import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RUN_SPEED, ease } from "./movement";
import { Kit, canvasTexture, toon } from "./toon";

export type Outfit = { top: number; legs: number; shoes: number; hair: number; skin: number; coat?: boolean; turtles?: boolean; bun?: boolean; pack?: number; scarf?: number; hat?: number };

export const PLAYER: Outfit = { top: 0x24232c, legs: 0x2c5fa6, shoes: 0xf4efe6, hair: 0x1d1716, skin: 0xd99a6c, turtles: true };

const HIP = 0.86, THIGH = 0.42, SHIN = 0.38;

/** Drawn at about one dot per screen pixel, so the four faces stay readable at walking distance. */
function turtlePrint(bg: number) {
  const face = ["..ggggg..", ".ggggggg.", "mmmmmmmmm", "mwwmmmwwm", "mmmmmmmmm", "ggggggggg", ".gkkkkkg.", "..ggggg.."];
  const t = canvasTexture(22, 20, (c) => {
    const dot = (x: number, y: number, color: string) => { c.fillStyle = color; c.fillRect(x, y, 1, 1); };
    c.fillStyle = "#" + bg.toString(16).padStart(6, "0");
    c.fillRect(0, 0, 22, 20);
    ["#3b8ef0", "#f0403a", "#ff9626", "#a75be0"].forEach((mask, i) => {
      const colors: Record<string, string> = { g: "#6fd052", m: mask, w: "#ffffff", k: "#2f6a28" };
      face.forEach((row, y) => [...row].forEach((ch, x) => ch !== "." && dot(1 + (i % 2) * 11 + x, 1 + (i >> 1) * 10 + y, colors[ch])));
    });
  });
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.magFilter = THREE.NearestFilter;
  return t;
}

/** A little pepperoni slice for the left chest. */
function pizzaPatch() {
  const rows = [".ccccccc.", "ccbbbbbcc", ".yyyyyyy.", ".yrryyyy.", "..rryry..", "..yyyyy..", "...yrr...", "...yyy...", "....y...."];
  const colors: Record<string, string> = { c: "#c98240", b: "#e8ab62", y: "#ffd35c", r: "#e0402f" };
  const t = canvasTexture(9, 9, (c) => rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === ".") return;
    c.fillStyle = colors[ch];
    c.fillRect(x, y, 1, 1);
  })));
  t.generateMipmaps = false;
  t.minFilter = t.magFilter = THREE.NearestFilter;
  return t;
}

/** A person made of simple jointed parts. The walk is driven by distance covered, so feet don't slide. */
export class Character {
  root = new THREE.Group();
  private body = new THREE.Group();
  private chest = new THREE.Group();
  private head = new THREE.Group();
  private legs: { hip: THREE.Group; knee: THREE.Group; foot: THREE.Group }[] = [];
  private arms: { shoulder: THREE.Group; elbow: THREE.Group }[] = [];
  private phase = 0;
  private stride = 0;
  private idle = Math.random() * 10;
  private lean = 0;

  constructor(o: Outfit, height = 1) {
    const mat = toon({ vertexColors: true });
    const joint = (parent: THREE.Object3D, x: number, y: number, z: number, build?: (k: Kit) => void) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      if (build) {
        const k = new Kit();
        build(k);
        g.add(k.mesh(mat));
      }
      parent.add(g);
      return g;
    };
    this.root.add(this.body);
    this.root.scale.setScalar(height);
    this.body.position.y = HIP;

    // Hips and legs: wide, straight tubes that bunch over the shoes read as baggy jeans.
    joint(this.body, 0, 0, 0, (k) => k.add(new THREE.SphereGeometry(0.2, 12, 8), o.legs, { scale: [1.12, 0.75, 0.85] }));
    for (const s of [-1, 1]) {
      const hip = joint(this.body, s * 0.112, -0.02, 0, (k) =>
        k.add(new THREE.CylinderGeometry(0.128, 0.134, THIGH, 12), o.legs, { at: [0, -THIGH / 2, 0] })
          .add(new THREE.SphereGeometry(0.134, 12, 6), o.legs, { at: [0, -THIGH, 0] }));
      const knee = joint(hip, 0, -THIGH, 0, (k) =>
        k.add(new THREE.CylinderGeometry(0.132, o.turtles ? 0.162 : 0.135, SHIN - 0.03, 12), o.legs, { at: [0, -SHIN / 2 + 0.02, 0] })
          .add(new THREE.TorusGeometry(o.turtles ? 0.135 : 0.11, 0.032, 6, 12), o.legs, { at: [0, -SHIN + 0.055, 0.01], turn: [Math.PI / 2, 0, 0] }));
      const foot = joint(knee, 0, -SHIN, 0, (k) =>
        k.add(new RoundedBoxGeometry(0.15, 0.1, 0.33, 2, 0.04), o.shoes, { at: [0, 0.015, 0.07] })
          .add(new RoundedBoxGeometry(0.16, 0.035, 0.35, 1, 0.015), o.turtles ? 0xc9c2b8 : 0x1c181b, { at: [0, -0.03, 0.07] }));
      this.legs.push({ hip, knee, foot });
    }

    this.chest = joint(this.body, 0, 0, 0, (k) => {
      const p = [[0, -0.05], [0.215, -0.05], [0.245, 0], [0.24, 0.3], [0.235, 0.44], [0.17, 0.55], [0.07, 0.6], [0, 0.6]];
      k.add(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 16), o.top, { scale: [1, 1, 0.74] });
      if (o.coat) k.add(new THREE.CylinderGeometry(0.235, 0.33, 0.56, 14), o.top, { at: [0, -0.24, 0], scale: [1, 1, 0.8] });
      else k.add(new THREE.SphereGeometry(0.16, 12, 8), o.top, { at: [0, 0.55, -0.1], scale: [1.1, 0.6, 0.85] });
      if (o.turtles) {
        // Ribbed hem, front pocket and drawstrings.
        k.add(new THREE.CylinderGeometry(0.236, 0.226, 0.07, 16), 0x15131a, { at: [0, -0.02, 0], scale: [1, 1, 0.76] });
        k.add(new RoundedBoxGeometry(0.26, 0.14, 0.05, 2, 0.02), 0x2b2833, { at: [0, 0.11, 0.165] });
        for (const s of [-1, 1]) k.box(0.014, 0.15, 0.014, 0xe9e2d6, { at: [s * 0.045, 0.4, 0.178] });
      }
      if (o.coat) {
        const dark = new THREE.Color(o.top).multiplyScalar(0.7).getHex();
        k.box(0.03, 0.95, 0.02, dark, { at: [0, 0.02, 0.215], turn: [-0.09, 0, 0] });
        k.add(new THREE.CylinderGeometry(0.248, 0.248, 0.06, 14), dark, { at: [0, 0.04, 0], scale: [1, 1, 0.8] });
        k.add(new THREE.CylinderGeometry(0.1, 0.17, 0.12, 10), dark, { at: [0, 0.56, 0], scale: [1, 1, 0.85] });
      }
      if (o.scarf) k.add(new THREE.TorusGeometry(0.105, 0.05, 6, 12), o.scarf, { at: [0, 0.6, 0.01], turn: [Math.PI / 2, 0, 0] }).box(0.08, 0.32, 0.04, o.scarf, { at: [0.08, 0.42, 0.18] });
      if (o.pack) k.add(new RoundedBoxGeometry(0.32, 0.42, 0.2, 2, 0.06), o.pack, { at: [0, 0.3, -0.26] }).add(new RoundedBoxGeometry(0.22, 0.16, 0.08, 2, 0.03), o.pack, { at: [0, 0.2, -0.37] });
      k.add(new THREE.CylinderGeometry(0.07, 0.08, 0.12, 8), o.skin, { at: [0, 0.62, 0.01] });
    });
    if (o.turtles) {
      const arc = 2.1, map = turtlePrint(o.top);
      const print = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.256, 0.42, 12, 1, true, Math.PI - arc / 2, arc),
        toon({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.3 }),
      );
      print.position.y = 0.23;
      print.scale.z = 0.76;
      print.receiveShadow = true;
      this.chest.add(print);
      const slice = pizzaPatch();
      // Centred to the wearer's left, clear of the pocket and drawstrings.
      const pizza = new THREE.Mesh(
        new THREE.CylinderGeometry(0.252, 0.254, 0.15, 6, 1, true, 0.34, 0.6),
        toon({ map: slice, emissive: 0xffffff, emissiveMap: slice, emissiveIntensity: 0.3, alphaTest: 0.5 }),
      );
      pizza.position.y = 0.33;
      pizza.scale.z = 0.76;
      this.chest.add(pizza);
    }

    this.head = joint(this.chest, 0, 0.78, 0.01, (k) => {
      k.add(new THREE.SphereGeometry(0.175, 14, 10), o.skin, { scale: [0.94, 1.06, 0.98] });
      for (const s of [-1, 1]) {
        k.box(0.03, 0.045, 0.02, 0x1c1418, { at: [s * 0.062, -0.005, 0.168] });
        k.add(new THREE.SphereGeometry(0.035, 6, 5), o.skin, { at: [s * 0.165, -0.01, 0] });
      }
      k.box(0.03, 0.035, 0.03, o.skin, { at: [0, -0.04, 0.178] });
      if (o.hat) {
        k.add(new THREE.SphereGeometry(0.195, 14, 6, 0, 7, 0, 1.5), o.hat, { at: [0, 0.04, -0.01] });
        k.add(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 14), new THREE.Color(o.hat).multiplyScalar(0.7).getHex(), { at: [0, 0.05, -0.01] });
        return;
      }
      k.add(new THREE.SphereGeometry(0.192, 14, 8, 0, 7, 0, 1.75), o.hair, { at: [0, 0.03, -0.025], turn: [-0.38, 0, 0] });
      if (o.bun) k.add(new THREE.SphereGeometry(0.085, 10, 8), o.hair, { at: [0, 0.23, -0.06] });
      if (o.turtles) {
        // Loose, messy tufts: a fringe, the sides, and a crown that leans every which way.
        const light = 0x3a2b28;
        for (let i = 0; i < 26; i++) {
          const ring = i < 14 ? 0 : i < 22 ? 1 : 2, n = [14, 8, 4][ring], a = (i / n) * Math.PI * 2 + ring;
          const r = [0.155, 0.105, 0.04][ring], y = [0.09, 0.165, 0.2][ring], out = [1.15, 0.7, 0.25][ring] + (i % 3) * 0.12;
          k.add(new THREE.ConeGeometry(0.055, 0.15 + (i % 4) * 0.018, 5), i % 5 === 0 ? light : o.hair, {
            at: [Math.sin(a) * r, y + (i % 2) * 0.012, Math.cos(a) * r - 0.02], turn: [Math.cos(a) * out, 0, -Math.sin(a) * out],
          });
        }
      }
    });

    for (const s of [-1, 1]) {
      const shoulder = joint(this.chest, s * 0.262, 0.46, 0, (k) =>
        k.add(new THREE.SphereGeometry(0.088, 10, 8), o.top)
          .add(new THREE.CylinderGeometry(0.086, 0.088, 0.27, 10), o.top, { at: [0, -0.135, 0] }));
      const elbow = joint(shoulder, 0, -0.27, 0, (k) =>
        k.add(new THREE.SphereGeometry(0.088, 10, 6), o.top)
          .add(new THREE.CylinderGeometry(0.088, 0.074, 0.23, 10), o.top, { at: [0, -0.115, 0] })
          .add(new THREE.CylinderGeometry(0.066, 0.066, 0.05, 10), 0x15131a, { at: [0, -0.235, 0] })
          .add(new THREE.SphereGeometry(0.06, 8, 6), o.skin, { at: [0, -0.28, 0.005], scale: [0.85, 1.15, 1] }));
      this.arms.push({ shoulder, elbow });
    }
  }

  /** `speed` in metres per second along the facing direction. */
  update(dt: number, speed: number) {
    const run = Math.min(1, Math.max(0, (speed - 3.4) / (RUN_SPEED - 3.4)));
    const target = Math.min(1, speed / 2.2);
    this.stride += (target - this.stride) * ease(14, dt);
    this.lean += ((0.05 + run * 0.17) * target - this.lean) * ease(8, dt);
    this.idle += dt;

    const m = this.stride;
    const swing = (0.5 + run * 0.34) * m;
    const step = 2 * (THIGH + SHIN) * Math.sin(0.5 + run * 0.34) * (1.12 + run * 0.35);
    this.phase += (Math.PI * speed * dt) / step;

    const breathe = Math.sin(this.idle * 1.9) * 0.008 * (1 - m);
    const bounce = Math.abs(Math.cos(this.phase));
    this.body.position.y = HIP - 0.012 - m * (0.05 + run * 0.02) + m * bounce * (0.05 + run * 0.05);
    this.body.rotation.set(this.lean, Math.sin(this.phase) * 0.07 * m, Math.cos(this.phase) * 0.025 * m);

    this.legs.forEach(({ hip, knee, foot }, i) => {
      const p = this.phase + i * Math.PI;
      const s = Math.sin(p);
      // The knee folds while the leg travels forward, and stays nearly straight while it carries weight.
      const lift = Math.max(0, Math.cos(p + 0.25));
      hip.rotation.x = -s * swing - lift * 0.2 * m - this.lean;
      knee.rotation.x = (0.08 + lift * (0.75 + run * 0.65)) * m;
      foot.rotation.x = -(hip.rotation.x + knee.rotation.x + this.lean) * 0.65;
    });
    this.arms.forEach(({ shoulder, elbow }, i) => {
      const s = Math.sin(this.phase + (i + 1) * Math.PI);
      const side = i ? 1 : -1;
      shoulder.rotation.set(-s * swing * 0.85 + 0.04, 0, side * (0.13 + 0.02 * Math.sin(this.idle * 1.9)));
      elbow.rotation.x = -(0.16 + m * 0.2 + run * 1.05 + Math.max(0, s) * 0.2 * m);
    });
    this.chest.position.y = breathe;
    this.chest.rotation.y = -Math.sin(this.phase) * 0.13 * m;
    this.head.rotation.set(-this.lean * 0.7, Math.sin(this.phase) * 0.06 * m + Math.sin(this.idle * 0.5) * 0.18 * (1 - m), 0);
  }
}

/** Freezes people who never move into one mesh, which is far cheaper to draw than jointed bodies. */
export function statues(people: Character[]) {
  const parts: THREE.BufferGeometry[] = [];
  let material: THREE.Material | undefined;
  for (const who of people) {
    who.update(1 / 60, 0);
    who.root.updateMatrixWorld(true);
    who.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      material ??= o.material;
      parts.push(o.geometry.applyMatrix4(o.matrixWorld));
    });
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts), material);
  parts.forEach((p) => p.dispose());
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
