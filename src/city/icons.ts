import * as THREE from "three";
import { PLACES, type Place } from "./layout";
import { ALWAYS } from "./lighting";
import type { Vec } from "./movement";
import { canvasTexture, glow, seeded } from "./toon";

type Draw = (c: CanvasRenderingContext2D) => void;
const line = (c: CanvasRenderingContext2D, pts: number[][]) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); };
const ring = (c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry = rx, turn = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, 7); c.stroke(); };

/** Drawn on a 64 by 64 grid. */
const KINDS: Partial<Record<Place["kind"], Draw>> = {
  board(c) { for (let i = 0; i < 9; i++) c.fillRect(17 + (i % 3) * 11, 17 + Math.floor(i / 3) * 11, 8, 8); },
  experience(c) { c.strokeRect(15, 24, 34, 22); line(c, [[25, 24], [25, 17], [39, 17], [39, 24]]); line(c, [[15, 34], [49, 34]]); c.fillRect(29, 31, 6, 7); },
  about(c) { c.beginPath(); c.arc(32, 24, 8, 0, 7); c.fill(); c.beginPath(); c.arc(32, 50, 15, Math.PI, 0); c.fill(); },
  education(c) { c.beginPath(); c.moveTo(12, 27); c.lineTo(32, 18); c.lineTo(52, 27); c.lineTo(32, 36); c.fill(); line(c, [[21, 33], [21, 42], [32, 47], [43, 42], [43, 33]]); line(c, [[49, 29], [49, 42]]); },
  contact(c) { c.strokeRect(15, 21, 34, 23); line(c, [[16, 23], [32, 35], [48, 23]]); },
  visitors(c) { for (const [x, y, s] of [[20, 26, 0.75], [44, 26, 0.75], [32, 24, 1]]) { c.beginPath(); c.arc(x, y, 6.5 * s, 0, 7); c.fill(); c.beginPath(); c.arc(x, y + 21 * s, 11.5 * s, Math.PI, 0); c.fill(); } },
  wall(c) { c.fillRect(24, 28, 16, 22); c.fillRect(28, 20, 8, 6); c.fillRect(37, 20, 4, 3); for (const [x, y] of [[45, 17], [45, 23], [50, 14], [50, 20], [50, 26]]) c.fillRect(x, y, 3, 3); },
  ride(c) { c.beginPath(); c.moveTo(13, 22); c.lineTo(51, 22); c.lineTo(51, 28); c.arc(51, 32, 4, -Math.PI / 2, Math.PI / 2, true); c.lineTo(51, 42); c.lineTo(13, 42); c.lineTo(13, 36); c.arc(13, 32, 4, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.stroke(); c.setLineDash([3, 3]); line(c, [[39, 23], [39, 41]]); c.setLineDash([]); c.fillRect(20, 28, 13, 3); c.fillRect(20, 34, 9, 3); },
  lift(c) { c.strokeRect(17, 14, 30, 36); line(c, [[32, 14], [32, 50]]); for (const x of [24.5, 39.5]) line(c, [[x, 24], [x, 39]]); line(c, [[20.5, 35], [24.5, 40], [28.5, 35]]); line(c, [[35.5, 35], [39.5, 40], [43.5, 35]]); },
  arcade(c) { c.beginPath(); c.arc(25, 22, 7, 0, 7); c.fill(); line(c, [[25, 26], [25, 42]]); c.fillRect(13, 41, 38, 8); c.beginPath(); c.arc(42, 35, 4.5, 0, 7); c.fill(); },
  monument(c) { c.fillRect(20, 46, 24, 5); c.fillRect(25, 41, 14, 4); c.fillRect(28, 22, 8, 18); c.fillRect(25, 18, 14, 3); c.beginPath(); c.moveTo(27, 10); c.lineTo(37, 10); c.lineTo(34, 16); c.lineTo(30, 16); c.closePath(); c.fill(); },
  sundial(c) { ring(c, 32, 38, 19, 10); c.beginPath(); c.moveTo(28, 38); c.lineTo(36, 38); c.lineTo(32, 11); c.closePath(); c.fill(); line(c, [[33, 38], [44, 41]]); },
  talk(c) { c.strokeRect(14, 17, 36, 23); line(c, [[22, 41], [22, 49], [31, 41]]); for (const x of [23, 32, 41]) c.fillRect(x - 2, 27, 4, 4); },
  menu(c) { c.strokeRect(19, 13, 26, 38); for (const y of [22, 29, 36, 43]) c.fillRect(25, y - 1, 14, 3); },
  bounty(c) { ring(c, 32, 32, 13); line(c, [[32, 12], [32, 24]]); line(c, [[32, 40], [32, 52]]); line(c, [[12, 32], [24, 32]]); line(c, [[40, 32], [52, 32]]); c.fillRect(30, 30, 4, 4); },
  pit(c) { c.strokeRect(20, 17, 24, 17); c.fillRect(25, 23, 5, 5); c.fillRect(34, 23, 5, 5); line(c, [[32, 17], [32, 11]]); line(c, [[24, 41], [40, 41]]); line(c, [[24, 47], [40, 47]]); },
  train(c) { c.lineWidth = 3.5; c.beginPath(); c.roundRect(20, 14, 24, 29, 6); c.stroke(); c.fillRect(24, 20, 16, 9); c.fillRect(24, 35, 4, 4); c.fillRect(36, 35, 4, 4); line(c, [[25, 44], [20, 51]]); line(c, [[39, 44], [44, 51]]); },
};
const question: Draw = (c) => { c.lineWidth = 7; c.lineCap = "round"; line(c, [[23, 25], [25, 18], [32, 15], [39, 18], [41, 25], [36, 31], [32, 35], [32, 39]]); c.beginPath(); c.arc(32, 49, 4.4, 0, 7); c.fill(); };
const star: Draw = (c) => { c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 - 1.571, r = i % 2 ? 8.6 : 20; c.lineTo(32 + Math.cos(a) * r, 33 + Math.sin(a) * r); } c.closePath(); c.fill(); };

const disc = (draw: Draw, back: string, rim: string, ink: string) => canvasTexture(64, 64, (c) => {
  c.fillStyle = back;
  c.beginPath(); c.arc(32, 32, 30, 0, 7); c.fill();
  c.strokeStyle = rim; c.lineWidth = 2;
  ring(c, 32, 32, 30);
  c.strokeStyle = c.fillStyle = ink; c.lineWidth = 3; c.lineJoin = "round";
  draw(c);
});

/** How close you have to be before a hidden thing gives itself away. */
const HINT = 13;

/** Floating signs that mark every place you can open. Easter eggs show a gold question mark once you're near, and a star when you've found them. */
export function icons(scene: THREE.Scene, lamps: { value: number }, places = PLACES, scale = 1) {
  const geo = new THREE.PlaneGeometry(1.7 * scale, 1.7 * scale), small = new THREE.PlaneGeometry(1.15 * scale, 1.15 * scale);
  let eye: THREE.Camera | undefined;
  const unknown = disc(question, "rgba(176,92,24,.94)", "#ffe2a0", "#fff3d2"), known = disc(star, "rgba(255,196,74,.96)", "#fff3d2", "#8a3f14");
  const all = places.map(({ id, kind, icon, spot, egg, shy }, i) => {
    const map = egg ? unknown : disc(KINDS[kind]!, "rgba(30,104,126,.88)", "rgba(140,240,250,.9)", "#c9fbff");
    const mat = glow(ALWAYS, 0xffffff, { map, transparent: true, alphaTest: 0.3 }), m = new THREE.Mesh(kind === "train" || kind === "ride" ? small : geo, mat);
    // Never cleared away for the visitor to be seen, as walls are.
    mat.userData.solid = true;
    // Square on to the camera, whichever view it's in.
    m.onBeforeRender = (_r, _s, camera) => { eye = camera; m.quaternion.copy(camera.quaternion); };
    m.position.set(icon.x, icon.y, icon.z);
    scene.add(m);
    return { id, m, mat, spot, egg, shy: egg || shy, ride: kind === "ride", y: icon.y, phase: i * 1.3, size: egg || shy ? 0 : 1, small: 1, wide: (kind === "train" || kind === "ride" ? 0.58 : 0.85) * scale, gone: false };
  });

  // A puff of confetti for each discovery.
  const N = 44, rnd = seeded(7), bits = new THREE.InstancedMesh(new THREE.BoxGeometry(0.13, 0.13, 0.05), glow(lamps, 0xffffff), N), o = new THREE.Object3D();
  const throws = Array.from({ length: N }, (_, i) => { bits.setColorAt(i, new THREE.Color([0xffd35c, 0xff8a5c, 0x8df3ff, 0xfff3d2][i % 4])); return { a: rnd() * 6.283, out: 0.8 + rnd() * 2.6, up: 4 + rnd() * 3.4, spin: rnd() * 9 }; });
  bits.frustumCulled = false;
  bits.visible = false;
  scene.add(bits);
  let burst = 9;
  const mid = new THREE.Vector3(), edge = new THREE.Vector3(), head = new THREE.Vector3(), feet = new THREE.Vector3();
  /** Whether an icon at full size would be drawn over the visitor. */
  const covers = (p: (typeof all)[number], visitor: Vec & { y?: number }) => {
    if (!eye || Math.hypot(visitor.x - p.m.position.x, visitor.z - p.m.position.z) > 9) return false;
    const y = visitor.y ?? 0;
    edge.set(p.wide, 0, 0).applyQuaternion(eye.quaternion).add(p.m.position).project(eye); mid.copy(p.m.position).project(eye);
    head.set(visitor.x, y + 1.95, visitor.z).project(eye); feet.set(visitor.x, y, visitor.z).project(eye);
    const r = Math.abs(edge.x - mid.x), up = (Math.abs(head.y - feet.y) * p.wide) / 1.95;
    return head.z > mid.z && Math.abs(head.x - mid.x) < r * 1.5 && mid.y - up * 1.15 < head.y && mid.y + up * 1.15 > feet.y;
  };
  const shot = { id: "", on: 0, size: 1 };
  return {
    /** The tickets over the rides are out of the way while the visitor is on one. */
    aboard: false,
    /** While the camera shows off one place, its icon keeps a sensible size on screen and the rest make way. `on` runs from 0 to 1. */
    frame(id: string, on: number, size: number) { Object.assign(shot, { id, on, size }); },
    update(t: number, dt: number, visitor: Vec) {
      for (const p of all) {
        if (p.gone) continue;
        p.m.position.y = p.y + Math.sin(t * 1.6 + p.phase) * 0.1;
        const by = p.id === shot.id ? 1 + (shot.size - 1) * shot.on : 1 - shot.on;
        const want = p.shy ? Number(Math.hypot(visitor.x - p.spot.x, visitor.z - p.spot.z) < HINT) : Number(!(p.ride && this.aboard));
        p.size += (want - p.size) * (1 - Math.exp(-9 * dt));
        p.m.visible = p.size * by > 0.02;
        p.small += ((p.id !== shot.id && covers(p, visitor) ? 0.3 : 1) - p.small) * (1 - Math.exp(-8 * dt));
        p.m.scale.setScalar(Math.max(0.01, p.size * by * p.small));
      }
      if (burst > 1.8) { bits.visible = false; return; }
      burst += dt;
      throws.forEach(({ a, out, up, spin }, i) => {
        o.position.set(Math.cos(a) * out * burst, up * burst - 4.6 * burst * burst, Math.sin(a) * out * burst);
        o.rotation.set(spin * burst, a, spin * burst * 0.7);
        o.scale.setScalar(Math.max(0.01, 1.2 - burst / 1.6));
        o.updateMatrix();
        bits.setMatrixAt(i, o.matrix);
      });
      bits.instanceMatrix.needsUpdate = true;
    },
    /** Takes an icon away for good. */
    hide(id: string) { for (const p of all) if (p.id === id) { p.m.visible = false; p.gone = true; } },
    /** Gives these the star of something already found. */
    mark(ids: string[]) { for (const p of all) if (p.egg && ids.includes(p.id)) p.mat.map = known; },
    cheer(id: string) {
      const p = all.find((q) => q.id === id);
      if (!p) return;
      bits.position.copy(p.m.position);
      bits.visible = true;
      burst = 0;
    },
  };
}
