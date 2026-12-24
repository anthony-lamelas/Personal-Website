import * as THREE from "three";
import { letters } from "../letters";
import { ease, turn } from "../movement";
import { box, pieces } from "../parts";
import { Kit, glow, seeded, toon } from "../toon";
import { PIT } from "./plan";

// Two scrap droids going at it in a sunken ring. They fight by themselves, over and over.
const DEEP = -1.5, HP = 5;
const TEAMS = [{ name: "REDLINE", c: 0xc9432e, dark: 0x6a2a22, lit: 0xffb050 }, { name: "BOLTS", c: 0x3f7fb8, dark: 0x24445e, lit: 0x8df3ff }];

function droid(i: 0 | 1, lamps: { value: number }) {
  const t = TEAMS[i], g = new THREE.Group(), body = new THREE.Group(), k = new Kit(), lit = new Kit(), S = 0x8a9098, D = 0x2e3036;
  if (i) {
    // Bolts rolls about on treads.
    for (const s of [-1, 1]) { k.add(box(0.34, 0.5, 1.3, 0.16), D, { at: [s * 0.52, 0.26, 0] }); for (let j = 0; j < 5; j++) k.add(new THREE.CylinderGeometry(0.15, 0.15, 0.36, 10), S, { at: [s * 0.52, 0.24, -0.46 + j * 0.23], turn: [0, 0, Math.PI / 2] }); }
    k.add(box(0.8, 0.36, 0.9, 0.1), t.dark, { at: [0, 0.56, 0] });
  } else for (const s of [-1, 1]) k.bar([s * 0.3, 0.95, 0], [s * 0.42, 0.5, 0.2], 0.13, 0.11, S, 8).bar([s * 0.42, 0.5, 0.2], [s * 0.44, 0.1, 0], 0.11, 0.15, S, 8).add(box(0.36, 0.16, 0.6, 0.05), D, { at: [s * 0.44, 0.08, 0.08] });
  const legs = pieces(k, lit, lamps);
  const b = new Kit(), bl = new Kit();
  b.add(box(1, 0.9, 0.72, 0.16), t.c, { at: [0, 0.42, 0] }).add(box(0.7, 0.3, 0.1, 0.04), t.dark, { at: [0, 0.32, 0.36] }).box(1.02, 0.1, 0.74, 0xe6dcc4, { at: [0, 0.66, 0] }).add(new THREE.CylinderGeometry(0.2, 0.28, 0.16, 12), D, { at: [0, 0.94, 0] });
  if (i) b.add(new THREE.SphereGeometry(0.3, 12, 7, 0, 7, 0, 1.6), S, { at: [0, 1, 0] }).bar([0.1, 1.2, 0], [0.16, 1.62, -0.04], 0.025, 0.015, S, 5);
  else b.add(box(0.5, 0.36, 0.46, 0.08), S, { at: [0, 1.18, 0.04] }).box(0.56, 0.08, 0.5, D, { at: [0, 1.38, 0.02] });
  bl.box(i ? 0.24 : 0.36, 0.09, 0.05, t.lit, { at: [0, i ? 1.12 : 1.2, 0.28] }).box(0.12, 0.12, 0.04, t.lit, { at: [0.24, 0.34, 0.42] });
  body.add(pieces(b, bl, lamps));
  body.position.y = i ? 0.7 : 0.95;
  const arms = [-1, 1].map((s) => {
    const a = new THREE.Group(), q = new Kit(), al = new Kit();
    q.add(new THREE.SphereGeometry(0.2, 10, 7), D).bar([0, 0, 0], [s * 0.1, -0.34, 0.22], 0.1, 0.09, S, 8).bar([s * 0.1, -0.34, 0.22], [0, -0.3, 0.7], 0.09, 0.12, S, 8);
    if (i === (s > 0 ? 1 : 0)) { q.add(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 18), 0xc8ccd2, { at: [0, -0.3, 0.98], turn: [0, 0, Math.PI / 2] }); for (let j = 0; j < 8; j++) { const u = (j / 8) * 6.283; q.box(0.05, 0.1, 0.1, 0xe8ecf0, { at: [0, -0.3 + Math.cos(u) * 0.31, 0.98 + Math.sin(u) * 0.31], turn: [u, 0, 0] }); } }
    else q.add(box(0.36, 0.36, 0.42, 0.08), t.dark, { at: [0, -0.3, 0.86] }).add(box(0.4, 0.4, 0.1, 0.03), S, { at: [0, -0.3, 1.06] });
    a.add(pieces(q, al, lamps));
    a.position.set(s * 0.62, 0.62, 0);
    body.add(a);
    return a;
  });
  g.add(legs, body);
  return { g, body, arms, x: 0, z: 0, face: 0, hp: HP, swing: 0, fall: 0, jolt: 0 };
}

export function pit(scene: THREE.Scene, k: Kit, lit: Kit, lamps: { value: number }) {
  const { x, z, r, rail, R } = PIT;
  // The terrace, the well it's cut into, and the rail to lean on.
  k.add(new THREE.RingGeometry(r, R, 48), 0x4d5450, { at: [x, 0.012, z], turn: [-Math.PI / 2, 0, 0] }).add(new THREE.CylinderGeometry(R, R - 0.6, 1.2, 48, 1, true), 0x343a38, { at: [x, -0.6, z] }).add(new THREE.CylinderGeometry(R - 0.8, 3, 7, 28, 1, true), 0x282d2c, { at: [x, -4.6, z] });
  k.add(new THREE.CircleGeometry(r, 40), 0x8a7a5c, { at: [x, DEEP, z], turn: [-Math.PI / 2, 0, 0] });
  const wall = new THREE.CylinderGeometry(r, r, -DEEP, 40, 1, true); wall.scale(-1, 1, 1);
  k.add(wall, 0x6a4636, { at: [x, DEEP / 2, z] });
  for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283, c = Math.cos(a), s = Math.sin(a); lit.box(0.06, 0.12, 0.7, i % 2 ? 0xffc23c : 0xff5a3c, { at: [x + c * (r - 0.04), -0.35, z + s * (r - 0.04)], turn: [0, -a, 0] }); }
  for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.283; k.bar([x + Math.cos(a) * rail, 0, z + Math.sin(a) * rail], [x + Math.cos(a) * rail, 0.95, z + Math.sin(a) * rail], 0.04, 0.04, 0x6a6e72, 5); }
  for (const y of [0.5, 0.95]) k.add(new THREE.TorusGeometry(rail, 0.045, 5, 44), y > 0.6 ? 0xd0a040 : 0x6a6e72, { at: [x, y, z], turn: [Math.PI / 2, 0, 0] });
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283; if (Math.sin(a) < -0.72) continue; k.box(1.52, 0.5, 0.2, i % 2 ? 0x5a5f5c : 0x4a504e, { at: [x + Math.cos(a) * (R - 0.1), 0.25, z + Math.sin(a) * (R - 0.1)], turn: [0, Math.PI / 2 - a, 0] }); }
  // The scoreboard.
  const by = 3.3, bz = z - 5.7;
  for (const s of [-1, 1]) k.box(0.12, 3.9, 0.12, 0x3a3a40, { at: [x + s * 3.4, 1.95, bz] });
  k.add(box(7.2, 1.6, 0.2, 0.06), 0x1c1a20, { at: [x, by, bz] });
  TEAMS.forEach((t, i) => letters(lit, t.name, x + (i ? 1.8 : -1.8), by + 0.34, bz + 0.13, 0.078, t.c === 0x3f7fb8 ? 0x5ab8ff : 0xff6a4a));
  const pip = new THREE.BoxGeometry(0.26, 0.3, 0.06), pips = new THREE.InstancedMesh(pip, glow({ value: 1 }, 0xffffff), HP * 2), m = new THREE.Matrix4(), ink = new THREE.Color();
  for (let i = 0; i < HP * 2; i++) pips.setMatrixAt(i, m.makeTranslation(x + (i < HP ? -2.7 + i * 0.45 : 0.9 + (i - HP) * 0.45), by - 0.4, bz + 0.13));
  scene.add(pips);
  const score = (a: number, b: number) => { for (let i = 0; i < HP * 2; i++) pips.setColorAt(i, ink.set(i < HP ? (i < a ? 0xff6a4a : 0x3a2a2a) : i - HP < b ? 0x5ab8ff : 0x24303a)); pips.instanceColor!.needsUpdate = true; };
  score(HP, HP);

  const pair = [droid(0, lamps), droid(1, lamps)];
  pair.forEach((d) => { d.g.position.y = DEEP; scene.add(d.g); });
  const N = 26, bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 0.09), glow({ value: 1 }, 0xffd36a), N), o = new THREE.Object3D(), rnd = seeded(77);
  const spray = Array.from({ length: N }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0 }));
  bits.frustumCulled = false;
  scene.add(bits);
  const dust = toon({ color: 0x6a5a44 });
  const patch = new THREE.Mesh(new THREE.CircleGeometry(1.1, 18).rotateX(-Math.PI / 2), dust); patch.position.set(x + 0.6, DEEP + 0.01, z + 0.4); patch.receiveShadow = true; scene.add(patch);

  let phase: "circle" | "rush" | "back" | "over" = "circle", clock = 0, wait = 1.4, spin = 0, attacker = 0, landed = false, won = -1;
  return {
    /** How worked up the crowd is, from 0 to 1. */
    roar: 0,
    /** Called with the winner, 0 for red and 1 for blue. */
    finished: (_: number) => {},
    get playing() { return phase !== "over"; },
    update(dt: number) {
      clock += dt;
      this.roar = Math.max(0, this.roar - dt * 0.6);
      spin += dt * (phase === "circle" ? 0.55 : 0.1);
      const seat = (i: number, near: number) => { const a = spin + i * Math.PI; return { x: Math.cos(a) * near, z: Math.sin(a) * near }; };
      const a = pair[attacker], b = pair[1 - attacker];
      if (phase === "circle" && clock > wait) { phase = "rush"; clock = 0; attacker = rnd() < 0.5 ? 0 : 1; landed = false; }
      else if (phase === "rush" && clock > 0.75) { phase = "back"; clock = 0; }
      else if (phase === "back" && clock > 0.6) { phase = "circle"; clock = 0; wait = 0.7 + rnd() * 1.2; }
      else if (phase === "over" && clock > 6) { phase = "circle"; clock = 0; wait = 2; won = -1; pair.forEach((d) => { d.hp = HP; }); score(HP, HP); }
      pair.forEach((d, i) => {
        const lunge = phase === "rush" && i === attacker, down = won >= 0 && i !== won, to = down ? d : seat(i, lunge ? -0.35 : phase === "rush" ? 1 : 2), foe = pair[1 - i], k0 = ease(lunge ? 7 : 3, dt);
        d.x += (to.x - d.x) * k0; d.z += (to.z - d.z) * k0;
        d.jolt = Math.max(0, d.jolt - dt * 3);
        d.fall += (Number(down) - d.fall) * ease(4, dt);
        if (!down) d.face = turn(d.face, Math.atan2(foe.x - d.x, foe.z - d.z), ease(9, dt));
        d.swing = lunge ? Math.sin(Math.min(1, clock / 0.6) * Math.PI) : Math.max(0, d.swing - dt * 4);
        d.g.position.set(x + d.x, DEEP + d.fall * 0.25, z + d.z);
        d.g.rotation.set(-d.fall * 1.35, d.face, 0, "YXZ");
        d.body.rotation.set(d.swing * 0.35 - d.jolt * 0.5, Math.sin(clock * 5 + i) * 0.08 + d.swing * (i ? 0.6 : -0.6), 0);
        d.arms.forEach((arm, j) => { arm.rotation.x = won === i ? -2.6 + Math.sin(clock * 9 + j) * 0.25 : d.fall > 0.3 ? 0.6 : Math.sin(clock * 4 + j * 2) * 0.16 - (j === (i ? 1 : 0) ? d.swing * 1.5 : 0.1); });
      });
      if (phase === "rush" && !landed && clock > 0.36) {
        landed = true;
        const hit = rnd() < 0.78;
        spray.forEach((s) => { const u = rnd() * 6.283, v = 1 + rnd() * 3; Object.assign(s, { x: x + (a.x + b.x) / 2, y: DEEP + 1.4, z: z + (a.z + b.z) / 2, vx: Math.cos(u) * v, vy: 1.5 + rnd() * 3.4, vz: Math.sin(u) * v, t: 0.5 + rnd() * 0.5 }); });
        b.jolt = 1;
        this.roar = Math.min(1, this.roar + (hit ? 0.6 : 0.25));
        if (hit && --b.hp <= 0) { phase = "over"; clock = 0; won = attacker; this.roar = 1; this.finished(attacker); }
        score(pair[0].hp, pair[1].hp);
      }
      if (phase === "over") this.roar = Math.max(this.roar, clock < 4 ? 0.9 : 0);
      spray.forEach((s, i) => {
        s.t -= dt; s.vy -= 11 * dt; s.x += s.vx * dt; s.y = Math.max(DEEP + 0.05, s.y + s.vy * dt); s.z += s.vz * dt;
        o.position.set(s.x, s.y, s.z); o.rotation.set(s.t * 9, i, 0); o.scale.setScalar(s.t > 0 ? 1 : 0.001); o.updateMatrix(); bits.setMatrixAt(i, o.matrix);
      });
      bits.instanceMatrix.needsUpdate = true;
    },
  };
}
