import type { Object3D } from "three";
import { ease } from "./movement";

// How the fairground rides move. Left alone they run all day; when the visitor wants a go they stop to let them on, do one full trip and stop again.
const TAU = Math.PI * 2, mod = (a: number, b: number) => ((a % b) + b) % b;

export type RideId = "wheel" | "coaster" | "tower";
/** Running by itself, coming round to pick the visitor up, waiting with a seat free, taking them for a trip, or back again. */
type State = "idle" | "called" | "ready" | "going" | "back";
export type Motion = { state: State; progress: number; call(): void; go(): void; free(): void; update(dt: number): void };
/** A ride with a place on it for the visitor, which moves with it. */
export type Ridable = Motion & { seat: Object3D };

const WHEEL = { idle: 0.11, called: 0.17, going: 0.2, brake: 0.05 };
/** The big wheel. `angle` turns the whole thing, and `cabin` is the one that stops at the bottom. */
export function wheelMotion(cabins: number) {
  let rate = WHEEL.idle, left = 0;
  const m = {
    state: "idle" as State, progress: 0, angle: 0, cabin: 0,
    call() {
      // The next one that still has room to slow down.
      const room = (rate * rate) / (2 * WHEEL.brake) + 0.03, to = (i: number) => mod(-Math.PI / 2 - m.angle - (i / cabins) * TAU - room, TAU) + room;
      m.cabin = Array.from({ length: cabins }, (_, i) => i).reduce((a, b) => (to(b) < to(a) ? b : a));
      left = to(m.cabin);
      m.state = "called";
    },
    go() { left = TAU; m.progress = 0; m.state = "going"; },
    free() { m.state = "idle"; },
    update(dt: number) {
      if (m.state === "idle") { rate += (WHEEL.idle - rate) * ease(1.2, dt); m.angle += rate * dt; return; }
      if (m.state === "ready" || m.state === "back") return;
      rate = Math.min(rate + (WHEEL[m.state] - rate) * ease(1.2, dt), Math.sqrt(2 * WHEEL.brake * left) + 0.003);
      const by = Math.min(left, rate * dt);
      m.angle += by;
      left -= by;
      if (m.state === "going") m.progress = 1 - left / TAU;
      if (left < 1e-5) { rate = 0; m.state = m.state === "called" ? "ready" : "back"; }
    },
  };
  return m satisfies Motion;
}

export const TOWER = { climb: 6.5, hold: 1.4, drop: 1.5, rest: 1.8 };
const LANDED = TOWER.climb + TOWER.hold + TOWER.drop;
/** How far up the drop tower its seats are, from 0 to 1, this many seconds after setting off. */
export function lift(t: number) {
  const { climb, hold, drop } = TOWER;
  if (t < climb) { const f = Math.max(0, t / climb); return f * f * (3 - 2 * f); }
  if (t < climb + hold) return 1;
  // Falls freely for most of the way, then the brakes bite.
  const f = Math.min(1, (t - climb - hold) / drop), bite = 0.7, a = 1 / bite;
  return 1 - (f < bite ? a * f * f : 1 - ((1 - f) ** 2) / (1 - bite));
}
export function towerMotion() {
  let t = 0;
  const m = {
    state: "idle" as State, progress: 0, up: 0,
    call() { m.state = "called"; },
    go() { t = 0; m.progress = 0; m.state = "going"; },
    free() { m.state = "idle"; },
    update(dt: number) {
      if (m.state === "ready" || m.state === "back") return;
      // Hurries down if someone's waiting.
      t += dt * (m.state === "called" ? 2 : 1);
      if (m.state === "going") { m.progress = Math.min(1, t / LANDED); if (t >= LANDED) m.state = "back"; }
      else if (m.state === "called" && (t >= LANDED || lift(t) < 1e-3)) { t = 0; m.state = "ready"; }
      else if (t > LANDED + TOWER.rest) t = 0;
      m.up = lift(t);
    },
  };
  return m satisfies Motion;
}

/** The coaster: hauled up to the highest point, then on its own weight. `at` runs from 0 to 1 round the track, and the front car stops at `stop`. */
export function coasterMotion(long: number, stop: number, height: (at: number) => number) {
  const steps = Array.from({ length: 400 }, (_, i) => i / 400), crest = steps.reduce((a, b) => (height(mod(stop + b, 1)) > height(mod(stop + a, 1)) ? b : a)), CHAIN = 5.5, BRAKE = 7;
  let v = CHAIN, left = 0;
  const m = {
    state: "idle" as State, progress: 0, at: stop,
    call() {
      left = mod(stop - m.at, 1) * long;
      if (left < (v * v) / (2 * BRAKE) + 1) left += long;
      m.state = "called";
    },
    go() { left = long; v = 0; m.progress = 0; m.state = "going"; },
    free() { m.state = "idle"; },
    update(dt: number) {
      if (m.state === "ready" || m.state === "back") return;
      const pull = mod(m.at - stop, 1) < crest ? CHAIN : Math.max(CHAIN, Math.sqrt(17 * Math.max(0, 11.5 - height(m.at))));
      v += (pull * (m.state === "called" ? 1.8 : 1) - v) * ease(2.2, dt);
      let by = v * dt;
      if (m.state !== "idle") {
        v = Math.min(v, Math.sqrt(2 * BRAKE * left) + 0.05);
        by = Math.min(left, v * dt);
        left -= by;
      }
      m.at = mod(m.at + by / long, 1);
      if (m.state === "going") m.progress = 1 - left / long;
      if (m.state !== "idle" && left < 1e-4) { v = 0; m.at = stop; m.state = m.state === "called" ? "ready" : "back"; }
    },
  };
  return m satisfies Motion;
}
