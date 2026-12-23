import * as THREE from "three";
import type { Outfit } from "./character";
import { FIELD, HOOPS, VOLLEY } from "./layout";
import { drawLetters, dotsWide } from "./letters";
import { DARK, box, pieces } from "./parts";
import { go, type Arm, type People, type Person } from "./people";
import type { Vec } from "./movement";
import { Kit, canvasTexture, glow, painted } from "./toon";
import { ALWAYS } from "./lighting";

type Lamps = { value: number };
const SKIN = [0xd99a6c, 0x8a5637, 0xe0ab80, 0xb97a52, 0x7a4a30], HAIR = [0x2a1d1a, 0x17120f, 0x5b3522];
const any = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const between = (a: number, b: number) => a + Math.random() * (b - a);
const kit = (i: number, top: number, legs: number, more: Partial<Outfit> = {}): Outfit => ({ top, legs, shoes: 0xf4efe6, hair: HAIR[i % 3], skin: SKIN[i % 5], ...more });
const UP: [Arm, Arm] = [[-2.8, 0.25, 0.2], [-2.8, 0.25, 0.2]], REACH: [Arm, Arm] = [[-1.9, 0.1, 0.5], [-1.9, 0.1, 0.5]], LOW: [Arm, Arm] = [[-0.9, -0.12, 0.1], [-0.9, -0.12, 0.1]], CARRY: [Arm, Arm] = [[0.2, 0.2, 1.2], [-0.5, 0.1, 1.9]];

/** People who watch. They jump and throw their arms up when something good happens. */
class Fans {
  joy = 0;
  private list: { p: Person; y: number; beat: number }[] = [];
  add(p: Person) { this.list.push({ p, y: p.y, beat: Math.random() * 6 }); }
  update(t: number, dt: number) {
    this.joy = Math.max(0, this.joy - dt / 4);
    for (const { p, y, beat } of this.list) {
      const on = this.joy > 0.12 || Math.sin(t * 0.23 + beat * 3) > 0.94;
      p.arms = on ? UP : null;
      p.y = y + (on ? Math.abs(Math.sin(t * 7 + beat)) * 0.2 * (this.joy > 0.12 ? 1.3 : 0.5) : 0);
    }
  }
}

/** A ball in flight between two points, with `rise` metres of arc above the straight line. */
class Flight {
  from = new THREE.Vector3();
  to = new THREE.Vector3();
  t = 1;
  time = 1;
  rise = 1;
  constructor(public ball: THREE.Object3D) {}
  throw(to: [number, number, number], time: number, rise: number) { this.from.copy(this.ball.position); this.to.set(...to); this.time = time; this.rise = rise; this.t = 0; }
  /** True on the frame it lands. */
  update(dt: number) {
    if (this.t >= 1) return false;
    this.t = Math.min(1, this.t + dt / this.time);
    this.ball.position.lerpVectors(this.from, this.to, this.t);
    this.ball.position.y += this.rise * 4 * this.t * (1 - this.t);
    this.ball.rotation.x += dt * 9;
    return this.t === 1;
  }
}

// Seven a side: how far behind the line each stands, and how far across.
const ATTACK = [[3.2, 0], [0.55, 0], [0.6, -1.1], [0.6, 1.1], [4.4, 1.5], [0.6, -5.2], [0.6, 5.2]];
const DEFEND = [[-0.8, 0], [-0.8, -1.2], [-0.8, 1.2], [-3.2, -1.9], [-3.2, 1.9], [-2.8, -5], [-2.8, 5]];
const HALF = 11, TALL = FIELD.d / 2 - 0.6;

/** Green and gold against an invented team in white and maroon, on the snowy field. */
class Football {
  score = [14, 10];
  private teams: Person[][];
  private ball: THREE.Mesh;
  private flight: Flight;
  private off = 0;
  /** Where the play starts, in metres from the middle. */
  private line = -5;
  private down = 1;
  private mode: "line up" | "set" | "play" | "after" | "party" = "line up";
  private t = 0;
  private carrier: Person | null = null;
  private target: Person | null = null;
  private pass = true;
  private thrown = false;
  private routes: Vec[] = [];
  private clock = 847;
  private board: THREE.CanvasTexture;
  private shown = "";

  constructor(scene: THREE.Scene, lamps: Lamps, people: People, private fans: Fans) {
    this.teams = [0, 1].map((side) => ATTACK.map((_, i) => {
      const p = people.add(kit(i + side * 2, side ? 0xf1ece0 : 0x2f6a48, side ? 0x7a2f3a : 0xf0b93a, { hat: side ? 0x7a2f3a : 0xf0b93a }), 1.04);
      return p.at(FIELD.x + (side ? 3 : -3), FIELD.z - 4 + i * 1.3);
    }));
    this.ball = new THREE.Mesh(new Kit().add(new THREE.SphereGeometry(0.16, 9, 7), 0x8a4a2a, { scale: [1, 1, 1.6] }).box(0.03, 0.03, 0.2, 0xf6f1e4, { at: [0, 0.16, 0] }).geometry(), painted({ vertexColors: true }));
    this.ball.castShadow = true;
    scene.add(this.ball);
    this.flight = new Flight(this.ball);

    // Scoreboard above the back stand.
    this.board = canvasTexture(190, 73, () => {});
    this.board.magFilter = this.board.minFilter = THREE.NearestFilter;
    this.board.generateMipmaps = false;
    const x = FIELD.x - 1.5, z = FIELD.z - FIELD.d / 2 - 1 - 8.45, y = 7.9, k = new Kit(), lit = new Kit();
    k.add(box(9, 3.9, 0.5, 0.1), 0x2f5a41, { at: [x, y, z] }).add(box(9.4, 0.3, 0.7, 0.08), 0xf2c230, { at: [x, y + 2, z] }).add(box(9.4, 0.24, 0.9, 0.08), 0xf1f3fa, { at: [x, y + 2.24, z] });
    for (const s of [-1, 1]) k.bar([x + s * 3.6, 3, z], [x + s * 3.6, 6, z], 0.18, 0.16, DARK, 7);
    for (let i = 0; i < 5; i++) lit.box(0.3, 0.16, 0.1, 0xfff4d8, { at: [x - 3.6 + i * 1.8, y + 1.75, z + 0.32] });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 3.27), glow(ALWAYS, 0xffffff, { map: this.board }));
    face.position.set(x, y - 0.1, z + 0.27);
    const back = face.clone();
    back.position.z = z - 0.27;
    back.rotation.y = Math.PI;
    scene.add(pieces(k, lit, lamps), face, back);
    this.mark();
  }

  private mark() {
    const s = Math.max(0, Math.ceil(this.clock)), time = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, text = `${this.score} ${time} ${this.down} ${this.off}`;
    if (text === this.shown) return;
    this.shown = text;
    const c = (this.board.image as HTMLCanvasElement).getContext("2d")!;
    c.fillStyle = "#15231b"; c.fillRect(0, 0, 190, 73);
    drawLetters(c, "HOME", 8, 8, 2, "#ffd35c"); drawLetters(c, "AWAY", 135, 8, 2, "#f1ece0");
    const n = (v: number) => String(v).padStart(2, "0");
    drawLetters(c, n(this.score[0]), 8, 32, 4, "#ffd35c"); drawLetters(c, n(this.score[1]), 137, 32, 4, "#f1ece0");
    drawLetters(c, time, 95 - dotsWide(time), 34, 2, "#8df3ff"); drawLetters(c, `DOWN ${this.down}`, 95 - dotsWide(`DOWN ${this.down}`) / 2, 57, 1, "#ffb45c");
    c.fillStyle = "#ff7a4a"; c.fillRect(this.off ? 122 : 62, 12, 5, 5);
    this.board.needsUpdate = true;
  }
  private get way() { return this.off ? -1 : 1; }
  private spot([back, across]: number[]): Vec { return { x: FIELD.x + this.line - this.way * back, z: FIELD.z + across }; }
  private hold(p: Person) { this.ball.position.set(p.x + Math.sin(p.face + 0.9) * 0.3, p.y + 1.12, p.z + Math.cos(p.face + 0.9) * 0.3); this.ball.rotation.set(0, p.face, 0); }
  private turnover() { this.off = 1 - this.off; this.down = 1; }

  update(dt: number) {
    this.t += dt;
    const att = this.teams[this.off], def = this.teams[1 - this.off], way = this.way, qb = att[0];
    const goal = FIELD.x + way * (HALF + 1.5), inside = (v: number) => Math.min(TALL, Math.max(-TALL, v));
    if (this.mode === "line up") {
      let far = 0;
      att.forEach((p, i) => { p.arms = null; p.lean = 0; const s = this.spot(ATTACK[i]); far = Math.max(far, go(p, s.x, s.z, 3, dt, { x: goal, z: s.z })); });
      def.forEach((p, i) => { p.arms = null; p.lean = 0; const s = this.spot(DEFEND[i]); far = Math.max(far, go(p, s.x, s.z, 3, dt, { x: goal - way * 60, z: s.z })); });
      this.ball.position.set(FIELD.x + this.line, 0.18, FIELD.z);
      if (this.t > 1 && (far < 0.3 || this.t > 7)) { this.mode = "set"; this.t = 0; }
    } else if (this.mode === "set") {
      for (const p of [...att.slice(1, 4), ...def.slice(0, 3)]) { p.lean = 0.75; p.arms = LOW; }
      for (const p of [...att, ...def]) p.speed = 0;
      if (this.t > 1.1) {
        this.mode = "play"; this.t = 0; this.pass = Math.random() < 0.62; this.thrown = false; this.carrier = qb;
        this.target = att[any([4, 5, 5, 6, 6])];
        const deep = between(3.5, 9);
        this.routes = ATTACK.map(([, a], i) => (i > 4 ? { x: way * deep, z: inside(a + (Math.random() < 0.6 ? -Math.sign(a) * between(1, 3.5) : 0)) } : { x: way * between(1.5, 4), z: inside(a + between(1, 3.4)) }));
      }
    } else if (this.mode === "play") {
      this.clock -= dt;
      const c = this.carrier, los = FIELD.x + this.line;
      if (this.pass && !this.thrown) {
        go(qb, los - way * 5, FIELD.z, 3.4, dt, this.target!);
        qb.arms = this.t > 0.9 ? [[-0.4, 0.2, 1], [-2.2, 0.4, 1.3]] : CARRY;
        this.hold(qb);
        if (this.t > 1.75) {
          const r = this.target!, d = Math.hypot(r.x - qb.x, r.z - qb.z), time = 0.35 + d / 13, lead = r.speed * time * 0.9;
          const to: [number, number, number] = [Math.min(FIELD.x + 13.4, Math.max(FIELD.x - 13.4, r.x + Math.sin(r.face) * lead)), 1.5, FIELD.z + inside(r.z + Math.cos(r.face) * lead - FIELD.z)];
          this.flight.throw(to, time, 0.7 + d * 0.13);
          this.thrown = true; this.carrier = null; qb.arms = null;
        }
      } else if (!this.pass && c === qb && this.t > 0.45) { this.carrier = this.target = att[4]; }
      if (this.thrown && !c) {
        const r = this.target!, f = this.flight;
        go(r, f.to.x, f.to.z, 5.4, dt);
        if (f.t > 0.6) r.arms = REACH;
        if (f.update(dt)) {
          const guard = Math.min(...def.map((p) => Math.hypot(p.x - r.x, p.z - r.z)));
          r.arms = null;
          if (Math.hypot(r.x - f.to.x, r.z - f.to.z) < 1.5 && Math.random() < (guard < 1 ? 0.6 : 0.88)) this.carrier = r;
          else { this.ball.position.y = 0.18; this.whistle(null); return; }
        }
      }
      att.forEach((p, i) => {
        if (p === this.carrier && (p !== qb || !this.pass)) {
          // Head for the line, bending away from whoever is closest.
          const near = def.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) < Math.hypot(b.x - p.x, b.z - p.z) ? a : b)), gap = Math.hypot(near.x - p.x, near.z - p.z);
          const dodge = gap < 3.5 ? Math.sign(p.z - near.z || 1) * (3.5 - gap) * 1.3 : 0;
          go(p, p.x + way * 3, FIELD.z + inside(p.z - FIELD.z + dodge), 4.7, dt);
          p.arms = CARRY;
          this.hold(p);
        } else if (i && i < 4) { const d = def[i === 1 ? 0 : i - 1]; go(p, d.x - way * 0.62, d.z, 2.6, dt, d); p.arms = REACH; p.lean = 0.35; }
        else if (i > 3 && !(this.thrown && p === this.target)) { const r = this.routes[i]; go(p, los + r.x, FIELD.z + r.z, i === 4 ? 3.4 : 4.7, dt, qb); }
        else if (!i && this.thrown) go(p, p.x, p.z, 0, dt);
      });
      def.forEach((p, i) => {
        const c2 = this.carrier;
        if (i < 3 && this.t < 3.2) { go(p, qb.x, FIELD.z + (i - 1) * 0.7, 1.15, dt); p.lean = 0.35; p.arms = REACH; return; }
        p.lean = 0; p.arms = null;
        if (c2 && (this.thrown || !this.pass)) go(p, c2.x + way * Math.min(2, Math.hypot(p.x - c2.x, p.z - c2.z) * 0.35), c2.z, 4.45 - i * 0.05, dt);
        else if (i > 4) { const w = att[i]; go(p, w.x + way * 1.5, w.z * 0.9 + FIELD.z * 0.1, 4.3, dt, qb); }
        else go(p, los + way * 3.4, FIELD.z + (i === 3 ? -1.8 : 1.8), 2.4, dt, qb);
      });
      const ran = this.carrier;
      if (ran && (ran !== qb || !this.pass)) {
        if ((ran.x - FIELD.x) * way > HALF) {
          this.score[this.off] += 7;
          if (this.score[this.off] > 48) { this.score = [0, 0]; this.clock = 900; }
          this.mode = "party"; this.t = 0; this.fans.joy = this.off ? 0.3 : 1;
        } else {
          const by = def.find((p) => Math.hypot(p.x - ran.x, p.z - ran.z) < 0.62);
          if (by) { by.lean = 1.1; by.arms = REACH; ran.lean = 1.25; this.whistle(ran); }
        }
      }
      if (this.t > 11) this.whistle(ran);
    } else if (this.mode === "party") {
      att.forEach((p, i) => { p.lean = 0; p.arms = UP; p.speed = 0; p.y = Math.abs(Math.sin(this.t * 6 + i)) * 0.35; p.face += dt * (i % 2 ? 3 : -3); });
      def.forEach((p) => { p.arms = null; go(p, FIELD.x, p.z, 1, dt); });
      if (this.t > 4.2) { att.forEach((p) => { p.y = 0; }); this.turnover(); this.line = -this.way * 6; this.mode = "line up"; this.t = 0; }
    } else {
      for (const p of [...att, ...def]) p.speed *= Math.exp(-6 * dt);
      if (this.t > 1.5) { this.mode = "line up"; this.t = 0; }
    }
    if (this.clock < 0) this.clock = 900;
    this.mark();
  }

  /** The play is over. The next one starts where the ball ended up. */
  private whistle(at: Person | null) {
    const gained = at ? at.x - FIELD.x : this.line;
    if (at && (gained - this.line) * this.way > 4) this.fans.joy = Math.max(this.fans.joy, this.off ? 0.12 : 0.5);
    this.line = Math.max(-9.6, Math.min(9.6, gained));
    if (++this.down > 4) this.turnover();
    this.mode = "after"; this.t = 0; this.carrier = null;
  }
}

/** Four a side, with rallies that go bump, set, spike. */
class Volleyball {
  private teams: Person[][];
  private flight: Flight;
  private side = 0;
  private touch = 0;
  private who: Person;
  private wait = 1.5;
  private miss = false;
  constructor(scene: THREE.Scene, people: People, private fans: Fans) {
    this.teams = [0, 1].map((side) => HOME.map((_, i) => { const h = this.home(side, i); return people.add(side ? kit(i, 0xe8aa35, 0x1b2a4c, { bun: i === 1 }) : kit(i + 3, 0x223a70, 0x1b2a4c, { bun: i === 2 }), 1.02).at(h.x, h.z); }));
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 9), painted({ color: 0xf6e7b8 }));
    ball.castShadow = true;
    scene.add(ball);
    this.flight = new Flight(ball);
    this.who = this.teams[0][3];
  }
  private home(side: number, i: number): Vec { return { x: VOLLEY.x + (side ? 1 : -1) * HOME[i][0], z: VOLLEY.z + HOME[i][1] }; }
  /** Sends the ball towards someone, who then has until it lands to get there. */
  private send(side: number, i: number, x: number, z: number, y: number, time: number, rise: number) {
    this.side = side; this.who = this.teams[side][i];
    this.flight.throw([VOLLEY.x + (side ? 1 : -1) * x, y, VOLLEY.z + z], time, rise);
  }
  update(t: number, dt: number) {
    const f = this.flight, ball = f.ball.position;
    if (this.wait > 0) {
      // Between points the server holds the ball.
      this.wait -= dt;
      const p = this.who, x = VOLLEY.x + (this.side ? 1 : -1) * 6.8;
      go(p, x, VOLLEY.z + 2, 2.4, dt, { x: VOLLEY.x, z: VOLLEY.z });
      ball.set(p.x - Math.sign(x - VOLLEY.x) * 0.3, 1.15, p.z);
      p.arms = LOW;
      if (this.wait <= 0) { p.arms = null; ball.y = 2; this.touch = 0; this.miss = false; const to = 1 - this.side; this.send(to, 2 + Math.floor(Math.random() * 2), between(3.4, 5.6), between(-3, 3), 0.95, 1.5, 2.6); }
    } else if (f.update(dt)) {
      if (this.miss) { this.fans.joy = Math.max(this.fans.joy, 0.45); this.side = 1 - this.side; this.who = this.teams[this.side][3]; this.wait = 2; this.miss = false; }
      else {
        const side = this.side;
        this.touch++;
        if (this.touch === 1) this.send(side, 0, 1.1, -0.8, 2.15, 1.05, 2.1);
        else if (this.touch === 2) this.send(side, 1, 0.9, between(1.4, 2.6), 2.75, 1.05, 1.7);
        else {
          this.touch = 0;
          const deep = between(2.6, 6), z = between(-3.4, 3.4);
          this.miss = Math.random() < 0.3;
          this.send(1 - side, z < 0 ? 2 : 3, deep, z, this.miss ? 0.2 : 0.95, 0.62, 0.45);
        }
      }
    }
    this.teams.forEach((team, side) => team.forEach((p, i) => {
      if (this.wait > 0 && p === this.who) return;
      const mine = p === this.who && this.wait <= 0, left = (1 - f.t) * f.time;
      if (mine) go(p, f.to.x - (side ? -0.25 : 0.25), this.miss ? f.to.z + 0.9 : f.to.z, 5.2, dt, ball);
      else { const h = this.home(side, i); go(p, h.x, h.z, 2.6, dt, ball); }
      const high = f.to.y > 2;
      p.arms = mine && left < 0.5 ? (high ? UP : LOW) : null;
      p.lean = mine && !high && left < 0.5 ? 0.35 : 0;
      p.y = mine && f.to.y > 2.6 && left < 0.32 ? Math.sin((1 - left / 0.32) * Math.PI * 0.8) * 0.55 : Math.max(0, p.y - dt * 2.4);
    }));
    if (this.wait > 0) f.ball.rotation.y = t;
  }
}
const HOME = [[1.5, -2], [1.6, 2], [5, -2], [5, 2.1]];

const RIM: [number, number, number] = [HOOPS.x, 3, HOOPS.z - HOOPS.d / 2 + 1.55];
const SPOTS = [[0, 7], [-4.2, 5.2], [4.2, 5.2], [-4.4, 1.4], [4.4, 1.4], [0, 4.2]];
/** Three on three at the burning hoop. */
class Basketball {
  private teams: Person[][];
  private flight: Flight;
  private off = 0;
  private who = 0;
  private spots = [0, 1, 2];
  private hold = 1.6;
  private passes = 2;
  private shot: "" | "in" | "off" | "drop" = "";
  constructor(scene: THREE.Scene, people: People, private fans: Fans, private blaze: () => void) {
    this.teams = [0, 1].map((side) => [0, 1, 2].map((i) => people.add(side ? kit(i + 1, 0xf2ead9, 0x2b2629) : kit(i + 4, 0xb8433f, 0x2b2629), 1.06).at(HOOPS.x + i * 2 - 2, HOOPS.z + side * 2)));
    const ball = new THREE.Mesh(new Kit().add(new THREE.SphereGeometry(0.19, 12, 9), 0xd9702f).add(new THREE.TorusGeometry(0.19, 0.012, 4, 18), 0x3a241c).add(new THREE.TorusGeometry(0.19, 0.012, 4, 18), 0x3a241c, { turn: [Math.PI / 2, 0, 0] }).geometry(), painted({ vertexColors: true }));
    ball.castShadow = true;
    scene.add(ball);
    this.flight = new Flight(ball);
  }
  private place(i: number): Vec { const [x, z] = SPOTS[this.spots[i]]; return { x: RIM[0] + x, z: RIM[2] + z }; }
  private move() { const free = SPOTS.map((_, i) => i).sort(() => Math.random() - 0.5); this.spots = free.slice(0, 3); }
  update(t: number, dt: number) {
    const att = this.teams[this.off], def = this.teams[1 - this.off], f = this.flight, ball = f.ball.position, flying = f.t < 1;
    if (f.update(dt)) {
      if (this.shot === "in") { this.shot = "drop"; this.fans.joy = Math.max(this.fans.joy, 0.7); this.blaze(); f.throw([RIM[0], 0.2, RIM[2] + 0.2], 0.5, 0); }
      else if (this.shot === "off") { this.shot = "drop"; f.throw([RIM[0] + between(-2, 2), 0.3, RIM[2] + between(1, 2.6)], 0.8, 0.9); }
      else if (this.shot === "drop") {
        // Whoever is nearest picks it up, and the other side takes over.
        this.shot = ""; this.off = 1 - this.off; this.passes = 1 + Math.floor(Math.random() * 3); this.move(); this.spots[0] = 0;
        const team = this.teams[this.off]; this.who = team.indexOf(team.reduce((a, b) => (Math.hypot(a.x - ball.x, a.z - ball.z) < Math.hypot(b.x - ball.x, b.z - ball.z) ? a : b)));
        this.hold = 2.6;
      } else this.hold = between(0.8, 1.7);
      return;
    }
    const holder = att[this.who];
    if (!flying && !this.shot) {
      this.hold -= dt;
      const a = holder.face + 0.8;
      ball.set(holder.x + Math.sin(a) * 0.45, 0.2 + Math.abs(Math.cos(t * 6.5)) * 0.8, holder.z + Math.cos(a) * 0.45);
      if (this.hold <= 0) {
        if (this.passes-- > 0) {
          if (Math.random() < 0.6) this.move();
          this.who = (this.who + 1 + Math.floor(Math.random() * 2)) % 3;
          const p = att[this.who], s = this.place(this.who), d = Math.hypot(s.x - p.x, s.z - p.z) || 1, lead = Math.min(d, 1.6);
          f.throw([p.x + ((s.x - p.x) / d) * lead, 1.2, p.z + ((s.z - p.z) / d) * lead], 0.55, 0.5);
        } else {
          this.shot = Math.random() < 0.6 ? "in" : "off";
          ball.y = 2.3; holder.y = 0.45;
          f.throw([RIM[0] + (this.shot === "in" ? 0 : 0.35), 3.1, RIM[2]], 1, 1.9);
        }
      }
    }
    att.forEach((p, i) => {
      const s = this.place(i), has = i === this.who;
      go(p, s.x, s.z, has ? 2.7 : 3.6, dt, has ? { x: RIM[0], z: RIM[2] } : holder);
      p.arms = has && this.shot && flying ? UP : has && flying ? REACH : has ? [[0.1, 0.1, 0.4], [-0.5 - Math.abs(Math.cos(t * 6.5)) * 0.35, 0.15, 0.9]] : null;
      p.y = Math.max(0, p.y - dt * 0.9);
    });
    def.forEach((p, i) => {
      const m = att[i], dx = RIM[0] - m.x, dz = RIM[2] - m.z, d = Math.hypot(dx, dz) || 1;
      go(p, m.x + (dx / d) * 1.05, m.z + (dz / d) * 1.05, 3.3, dt, m);
      p.arms = i === this.who ? [[-2.2, 0.5, 0.3], [-1.2, 0.7, 0.3]] : [[-0.6, 0.7, 0.4], [-0.6, 0.7, 0.4]];
      p.y = Math.max(0, p.y - dt * 0.9);
    });
  }
}

/** Everything being played in the sports park, with its crowds. It rests while nobody is near enough to see it. */
export function games(scene: THREE.Scene, lamps: Lamps, people: People, blaze: () => void) {
  const stands = new Fans(), beach = new Fans(), court = new Fans();
  const back = FIELD.z - FIELD.d / 2 - 1, left = FIELD.x - FIELD.w / 2 - 1;
  const green = [0x2f6a48, 0xf0b93a, 0x3d7a52, 0xe8dcc8, 0x2f5a41], fan = (i: number) => kit(i, green[i % 5], 0x37333f, { shoes: 0x2a2429, hat: i % 3 ? any([0xf0b93a, 0x2f6a48]) : undefined, scarf: i % 4 ? undefined : 0xf0b93a });
  let n = 0;
  for (let r = 0; r < 7; r++) {
    const y = 0.7 + r * 0.62, out = r * 1.15 + 0.6;
    for (let x = FIELD.x - 14; x < FIELD.x + 14; x += 1.15) if (Math.random() > 0.5) stands.add(people.add(fan(n++), 0.98).at(x + between(-0.2, 0.2), back - out, 0, y));
    for (let z = FIELD.z - 6; z < FIELD.z + 7; z += 1.3) if (Math.random() > 0.72) stands.add(people.add(fan(n++), 0.98).at(left - out * 0.62, z, Math.PI / 2, y));
  }
  const ring = (fans: Fans, at: [number, number][], look: Vec, tops: number[]) => at.forEach(([x, z], i) => fans.add(people.add(kit(i, tops[i % tops.length], 0x37333f, { bun: i % 3 === 0, hat: i % 4 === 1 ? tops[(i + 1) % tops.length] : undefined })).at(x, z, Math.atan2(look.x - x, look.z - z))));
  ring(beach, [[-43.4, -22.4], [-41.6, -22.7], [-38.4, -22.2], [-33.6, -22.6], [-31.8, -22.3], [-27, -31.6], [-27.2, -30], [-33, -36], [-34.4, -36.3], [-40.4, -36.2]], VOLLEY, [0x223a70, 0xe8aa35, 0xf1ece0]);
  ring(court, [[-48.2, -34.6], [-48, -32.8], [-48.1, -29.4], [-48.3, -27.4], [-61.9, -33.6], [-61.8, -31.4], [-61.9, -27], [-52, -22.6], [-57, -22.5]], HOOPS, [0xb8433f, 0x2b2629, 0xf2ead9]);
  const football = new Football(scene, lamps, people, stands), volley = new Volleyball(scene, people, beach), hoops = new Basketball(scene, people, court, blaze);
  return (t: number, dt: number, eye: Vec) => {
    if (Math.hypot(eye.x + 44, eye.z + 48) > 110) return;
    football.update(dt); volley.update(t, dt); hoops.update(t, dt);
    for (const f of [stands, beach, court]) f.update(t, dt);
  };
}
