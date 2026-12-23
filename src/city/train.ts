import * as THREE from "three";
import { BRIDGES } from "./layout";
import { letters } from "./letters";
import { AMBER, CORAL, COPPER, CYAN, DARK, PALE, STONE, TEAL, TRIM, box, loft, pieces } from "./parts";
import { DECK_Y, LENGTH, LOOP, STOPS, railAt, shorter, type Stop } from "./rail";
import { Kit } from "./toon";

type Lamps = { value: number };
const TOP = 3.6, CAR = 4.45, REST = 4, IDLE = 10, FAST = 19;

/** One carriage, nose along +x when it's at the front, standing on y = 0. */
function carriage(end: -1 | 0 | 1) {
  const k = new Kit(), lit = new Kit();
  k.add(box(4.1, 1.9, 2, 0.32), 0xe9dcc6, { at: [0, 1.45, 0] }).add(box(4.12, 0.5, 2.04, 0.1), TEAL, { at: [0, 0.85, 0] }).box(4.12, 0.14, 2.05, CORAL, { at: [0, 1.18, 0] });
  k.add(box(3.6, 0.22, 1.4, 0.08), TRIM, { at: [0, 2.46, 0] }).add(box(1, 0.2, 0.9, 0.06), DARK, { at: [0.5, 2.62, 0] }).box(3.7, 0.3, 1.5, DARK, { at: [0, 0.45, 0] });
  for (const s of [-1, 1]) {
    for (const a of [-1.45, -0.62, 0.62, 1.45]) lit.box(0.62, 0.62, 0.05, 0xffd48a, { at: [a, 1.75, s * 1.01] });
    k.box(0.5, 1.45, 0.06, COPPER, { at: [0, 1.45, s * 1.01] });
    lit.box(0.32, 0.55, 0.05, 0xffd48a, { at: [0, 1.75, s * 1.05] }).box(3.4, 0.08, 0.3, CYAN, { at: [0, 0.36, s * 0.7] });
  }
  if (end < 1) k.box(0.5, 1.5, 1.5, DARK, { at: [2.2, 1.4, 0] });
  if (end) {
    // Raked nose: cream shell, dark wraparound windscreen, teal chin with headlights.
    const turn: [number, number, number] = [0, (end * Math.PI) / 2, 0], at: [number, number, number] = [end * 2, 0, 0];
    k.add(loft([{ z: 0, w: 1, h: 0.93, y: 1.45 }, { z: 0.6, w: 0.97, h: 0.88, y: 1.4 }, { z: 1.25, w: 0.86, h: 0.6, y: 1.12 }, { z: 1.6, w: 0.66, h: 0.36, y: 0.9 }]), 0xe9dcc6, { at, turn });
    k.add(loft([{ z: 0.3, w: 0.9, h: 0.28, y: 2.02 }, { z: 0.75, w: 0.9, h: 0.34, y: 1.86 }, { z: 1.3, w: 0.8, h: 0.2, y: 1.52 }]), 0x27445a, { at, turn });
    k.add(loft([{ z: 0, w: 1.03, h: 0.26, y: 0.84 }, { z: 0.8, w: 1, h: 0.25, y: 0.82 }, { z: 1.3, w: 0.9, h: 0.24, y: 0.8 }, { z: 1.66, w: 0.7, h: 0.2, y: 0.78 }]), TEAL, { at, turn });
    for (const e of [-0.4, 0.4]) lit.box(0.12, 0.16, 0.28, end > 0 ? 0xfff0c8 : 0xff5530, { at: [end * 3.65, 0.86, e] });
  }
  return { k, lit };
}

function track(k: Kit, lit: Kit) {
  const { x0, x1, z0, z1, r } = LOOP, mid = (a: number, b: number) => (a + b) / 2;
  const beam = (x: number, z: number, len: number, turn: number) => {
    k.box(len, 0.5, 1.1, STONE, { at: [x, TOP - 0.25, z], turn: [0, turn, 0] }).box(len, 0.16, 1.3, TRIM, { at: [x, TOP - 0.52, z], turn: [0, turn, 0] }).box(len, 0.14, 0.42, DARK, { at: [x, TOP + 0.05, z], turn: [0, turn, 0] });
  };
  for (const z of [z0, z1]) { beam(mid(x0, x1), z, x1 - x0 - 2 * r, 0); lit.box(x1 - x0 - 2 * r, 0.07, 0.04, CYAN, { at: [mid(x0, x1), TOP - 0.24, z + 0.57] }); }
  for (const x of [x0, x1]) { beam(x, mid(z0, z1), z1 - z0 - 2 * r, Math.PI / 2); lit.box(0.04, 0.07, z1 - z0 - 2 * r, CYAN, { at: [x + 0.57, TOP - 0.24, mid(z0, z1)] }); }
  const quarter = (Math.PI / 2) * r, n = 14;
  let s = 0;
  for (const len of [x1 - x0 - 2 * r, z1 - z0 - 2 * r, x1 - x0 - 2 * r, z1 - z0 - 2 * r]) {
    s += len;
    for (let i = 0; i < n; i++) { const p = railAt(s + ((i + 0.5) / n) * quarter); beam(p.x, p.z, quarter / n + 0.14, Math.atan2(-p.dz, p.dx)); }
    s += quarter;
  }
  // Legs in the gaps between districts, never in the middle of a bridge.
  for (let d = 4; d < LENGTH - 5; d += 12.6) {
    const p = railAt(d);
    if (BRIDGES.some(({ axis, from, to, at, half }) => (axis === "x" ? p.x > from - 1.4 && p.x < to + 1.4 && Math.abs(p.z - at) < half + 1.4 : p.z > from - 1.4 && p.z < to + 1.4 && Math.abs(p.x - at) < half + 1.4))) continue;
    const turn = Math.atan2(-p.dz, p.dx);
    k.bar([p.x, -46, p.z], [p.x, 0, p.z], 0.95, 0.5, 0x5f4c55, 8).bar([p.x, 0, p.z], [p.x, TOP - 1, p.z], 0.42, 0.34, TRIM, 8).box(0.7, 0.45, 1.7, TRIM, { at: [p.x, TOP - 0.8, p.z], turn: [0, turn, 0] }).box(0.9, 0.2, 0.9, COPPER, { at: [p.x, 0.1, p.z] });
  }
}

/** A raised platform with a flight of steps, a glass roof and its name in lights. */
function platform(k: Kit, lit: Kit, s: Stop) {
  const { alongX, side, down, end, top, foot, line } = s, len = Math.abs(top - end), c = (end + top) / 2, inner = line + side * 1.3, outer = line + side * 4, across = (inner + outer) / 2, W = Math.abs(outer - inner);
  // Everything is placed by distance along the platform and distance across it.
  const at = (a: number, y: number, b: number): [number, number, number] => (alongX ? [a, y, b] : [b, y, a]);
  const put = (kit: Kit, l: number, h: number, w: number, color: number, a: number, y: number, b: number) => kit.box(alongX ? l : w, h, alongX ? w : l, color, { at: at(a, y, b) });
  put(k, len, DECK_Y - 0.4, W - 0.3, 0x7d666c, c, (DECK_Y - 0.4) / 2, across);
  put(k, len + 0.2, 0.4, W + 0.1, PALE, c, DECK_Y - 0.2, across);
  put(k, len, 0.03, 0.34, 0xe0a83c, c, DECK_Y + 0.01, inner + side * 0.3);
  for (let i = 0; i < 6; i++) {
    const a = c + (i - 2.5) * 1.6;
    for (const b of [inner + side * 0.12, outer - side * 0.12]) { put(lit, 0.95, 1.7, 0.06, 0xf09a3e, a, 1.7, b); put(k, 0.1, 1.7, 0.1, 0x7a4c33, a, 1.7, b); put(k, 1.15, 0.14, 0.12, STONE, a, 2.65, b); }
  }
  // Steps down to the ground.
  const N = 16, step = Math.abs(foot - top) / N;
  for (let i = 0; i < N; i++) { const h = DECK_Y * (1 - (i + 0.5) / N); put(k, step + 0.01, h, W - 0.1, i % 2 ? PALE : STONE, top + down * (i + 0.5) * step, h / 2, across); }
  const rail = (b: number) => {
    k.bar(at(end, DECK_Y + 0.9, b), at(top, DECK_Y + 0.9, b), 0.05, 0.05, COPPER, 6).bar(at(top, DECK_Y + 0.9, b), at(foot, 0.9, b), 0.05, 0.05, COPPER, 6);
    for (let i = 0; i <= 5; i++) { const a = end + ((top - end) * i) / 5; k.bar(at(a, DECK_Y, b), at(a, DECK_Y + 0.9, b), 0.035, 0.035, DARK, 5); }
    for (let i = 1; i <= 4; i++) { const f = i / 4, a = top + (foot - top) * f; k.bar(at(a, DECK_Y * (1 - f), b), at(a, DECK_Y * (1 - f) + 0.9, b), 0.035, 0.035, DARK, 5); }
  };
  rail(outer - side * 0.05); 
  k.bar(at(end, DECK_Y + 0.9, inner), at(end, DECK_Y + 0.9, outer), 0.05, 0.05, COPPER, 6);
  // Roof held from the back, so the platform stays open towards the train.
  const back = outer - side * 0.45;
  for (const a of [c - 3.4, c + 0.4]) k.bar(at(a, DECK_Y, back), at(a, DECK_Y + 2.9, back), 0.1, 0.08, DARK, 7).bar(at(a, DECK_Y + 2.3, back), at(a, DECK_Y + 2.95, back - side * 1.4), 0.05, 0.05, DARK, 5);
  for (let i = 0; i < 6; i++) put(k, 0.86, 0.09, 1.9, i % 2 ? 0x9fc4bd : TEAL, c - 3.7 + i * 0.88, DECK_Y + 3, back - side * 0.7);
  put(lit, 5.1, 0.07, 0.08, AMBER, c - 1.5, DECK_Y + 2.9, back - side * 1.6);
  put(k, 1.8, 0.1, 0.5, 0xa9764a, c - 1.5, DECK_Y + 0.5, back);
  for (const e of [-0.6, 0.6]) put(k, 0.12, 0.45, 0.4, TRIM, c - 1.5 + e, DECK_Y + 0.22, back);
  // Name board by the steps, turned to whichever face the camera sees.
  const name = s.name.toUpperCase(), face = Math.max(outer, inner) + 0.02, w = name.length * 0.6 + 0.4;
  put(k, w, 0.95, 0.12, 0x33222e, c, DECK_Y - 1.05 + 0.02, face);
  letters(lit, name, ...at(c, DECK_Y - 1.03, face + 0.08), 0.1, 0xffe0a0, !alongX);
}

type Run = { s: number; v: number; rest: number; next: number };
const byWay = [...STOPS].sort((a, b) => a.s - b.s);

/** Two trains on one loop, half a lap apart. One of them comes when it's called. */
export function railway(scene: THREE.Scene, lamps: Lamps) {
  const k = new Kit(), lit = new Kit();
  track(k, lit);
  scene.add(pieces(k, lit, lamps));
  for (const s of STOPS) { const a = new Kit(), b = new Kit(); platform(a, b, s); scene.add(pieces(a, b, lamps)); }

  const shapes = ([1, 0, -1] as const).map((e) => { const { k: a, lit: b } = carriage(e); return pieces(a, b, lamps); });
  const cars = [shapes, shapes.map((g) => g.clone())];
  cars.flat().forEach((g) => scene.add(g));
  const runs: Run[] = [{ s: STOPS[0].s - 18, v: 0, rest: 0, next: 0 }, { s: STOPS[0].s - 18 + LENGTH / 2, v: 0, rest: 0, next: 0 }];
  const after = (s: number) => byWay.reduce((best, p, i) => { const d = (p.s - s - 0.5 + LENGTH * 2) % LENGTH; return d < best.d ? { d, i } : best; }, { d: Infinity, i: 0 }).i;
  runs.forEach((r) => { r.next = after(r.s); });

  /** The trip being served, if any: which train, and where it has to be next. */
  let call: { run: Run; to: number } | null = null;
  const chase = (r: Run, left: number, max: number, pull: number, dt: number) => {
    const want = Math.sign(left) * Math.min(max, Math.sqrt(2 * pull * Math.abs(left)) + 0.12), lift = pull * 1.4 * dt;
    r.v += Math.min(lift, Math.max(-lift, want - r.v));
    // Never overshoot the mark.
    r.s += Math.abs(r.v * dt) >= Math.abs(left) ? left : r.v * dt;
  };
  const idle = (r: Run, ahead: Run, dt: number) => {
    if (r.rest > 0) { r.rest -= dt; r.v = 0; return; }
    const stop = byWay[r.next], left = (stop.s - r.s + LENGTH * 2) % LENGTH, gap = (ahead.s - r.s + LENGTH * 2) % LENGTH;
    if (gap < 60) { r.v *= Math.exp(-3 * dt); r.s += r.v * dt; return; }
    if (left < 0.05 || left > LENGTH - 1) { r.rest = REST; r.next = (r.next + 1) % byWay.length; r.v = 0; return; }
    chase(r, left, IDLE, 2.4, dt);
  };
  const place = () => runs.forEach((r, i) => cars[i].forEach((g, j) => {
    const p = railAt(r.s + (1 - j) * CAR);
    g.position.set(p.x, TOP, p.z);
    g.rotation.y = Math.atan2(-p.dz, p.dx);
  }));
  place();
  return {
    /** Sends the nearer train to a stop. */
    summon(id: string) {
      const to = STOPS.find((s) => s.id === id)!.s, [a, b] = runs;
      const run = call?.run ?? (Math.abs(shorter(a.s, to)) <= Math.abs(shorter(b.s, to)) ? a : b);
      call = { run, to };
    },
    release() {
      if (!call) return;
      for (const r of runs) { r.next = after(r.s + 1); r.rest = 0; }
      call.run.rest = 1.6;
      call = null;
    },
    /** True once the called train is standing at its mark. */
    get here() { return !!call && Math.abs(shorter(call.run.s, call.to)) < 0.04; },
    /** Where the called train is, for the camera. */
    get spot() { return call ? { ...railAt(call.run.s), v: call.run.v } : null; },
    update(dt: number) {
      if (call) {
        const { run, to } = call, other = runs.find((r) => r !== run)!;
        chase(run, shorter(run.s, to), FAST, 5, dt);
        // The other one keeps out of the way.
        const gap = shorter(run.s, other.s);
        if (Math.abs(gap) < 90 && Math.sign(gap) === Math.sign(run.v)) { other.v = run.v; other.s += run.v * dt; other.rest = 0; }
        else other.v = 0;
      } else runs.forEach((r, i) => idle(r, runs[1 - i], dt));
      place();
    },
  };
}
