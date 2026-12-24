import { seeded } from "@/city/toon";
import { H, W, clamp, text, type Cabinet, type Pad, type Result } from "./cabinet";

// Deep Lantern: a little submarine follows a sea canyon down, past rock shelves, urchins and jellyfish, to the old
// anglerfish at the bottom. Its lamp is the only soft spot, and it can only be hit while it's lit.
const F = 118, FAR = 62, SPEED = 32, GAP = 26;
export const DEPTH = 820;
type Rock = { z: number; x0: number; x1: number; y0: number; y1: number; hit: boolean };
type Foe = { z: number; x: number; y: number; jelly: boolean; wait: number; phase: number; gone: boolean };
type Shot = { x: number; y: number; z: number; vx: number; vy: number; vz: number; mine: boolean; gone: boolean };

export class DeepLantern implements Cabinet {
  result: Result | null = null;
  x = 0;
  y = 0.55;
  z = 0;
  hull = 6;
  air = 40;
  time = 0;
  rocks: Rock[] = [];
  foes: Foe[] = [];
  shots: Shot[] = [];
  fish = { hp: 12, x: 0, y: 0.5, t: 0, lit: false, wait: 1.4, here: false };
  private rnd: () => number;
  private vx = 0;
  private vy = 0;
  private cool = 0;
  private hurt = 0;
  private sore = 0;
  private score = 0;
  private ending = 0;
  private won = false;
  private motes: number[][];

  constructor(seed = Date.now()) {
    const rnd = (this.rnd = seeded(seed));
    this.motes = Array.from({ length: 46 }, () => [rnd() * W, rnd() * H, 4 + rnd() * 12]);
    let last = -1;
    for (let z = 70; z < DEPTH - 50; z += 33 + rnd() * 18) {
      let kind = Math.floor(rnd() * 4);
      if (kind === last) kind = (kind + 1) % 4;
      last = kind;
      this.rocks.push({ z, hit: false, ...[{ x0: -1, x1: 1, y0: 0, y1: 0.4 }, { x0: -1, x1: 1, y0: 0.64, y1: 1.1 }, { x0: -1, x1: -0.1, y0: 0, y1: 1.1 }, { x0: 0.1, x1: 1, y0: 0, y1: 1.1 }][kind] });
      if (rnd() < 0.6) this.foes.push({ z: z + 15, x: rnd() * 1.4 - 0.7, y: 0.1, jelly: false, wait: rnd(), phase: 0, gone: false });
      if (rnd() < 0.4) this.foes.push({ z: z + 21, x: rnd() - 0.5, y: 0.5, jelly: true, wait: 9, phase: rnd() * 6, gone: false });
    }
  }

  private ouch() { if (this.hurt > 0 || this.ending) return; this.hull--; this.hurt = 1; if (this.hull <= 0) this.end(false); }
  private end(won: boolean) { if (this.ending) return; this.won = won; this.ending = won ? 3 : 1.6; if (won) this.score += 1000 + this.hull * 150 + Math.round(this.air * 20); }

  step(dt: number, pad: Pad) {
    this.time += dt;
    if (this.result) return;
    if (this.ending) {
      this.ending -= dt;
      if (this.ending <= 0) this.result = { won: this.won, title: this.won ? "The lamp goes out" : this.hull <= 0 ? "Hull breached" : "Out of air", line: this.won ? "The big fish sulks off into the dark." : "The canyon keeps its secret.", score: this.score };
      return;
    }
    this.hurt = Math.max(0, this.hurt - dt); this.sore = Math.max(0, this.sore - dt); this.cool -= dt;
    this.vx += (pad.x * 1.6 - this.vx) * Math.min(1, dt * 6); this.vy += (-pad.y * 1.25 - this.vy) * Math.min(1, dt * 6);
    this.x = clamp(this.x + this.vx * dt, -0.86, 0.86); this.y = clamp(this.y + this.vy * dt, 0.1, 0.94);
    this.z += SPEED * dt;
    if (pad.a && this.cool <= 0) { this.cool = 0.22; this.shots.push({ x: this.x, y: this.y, z: 3, vx: 0, vy: 0, vz: 80, mine: true, gone: false }); }
    for (const b of this.rocks) if (!b.hit && b.z - this.z < 3.2) { b.hit = true; if (this.x > b.x0 - 0.09 && this.x < b.x1 + 0.09 && this.y > b.y0 - 0.06 && this.y < b.y1 + 0.06) this.ouch(); else this.score += 20; }
    this.rocks = this.rocks.filter((b) => b.z > this.z);
    for (const f of this.foes) {
      const gap = f.z - this.z;
      f.phase += dt;
      if (f.jelly) f.y = 0.52 + Math.sin(f.phase * 1.6) * 0.34;
      else if (gap < 42 && gap > 10 && (f.wait -= dt) < 0) { f.wait = 2.4; this.spit(f.x, f.y, gap, 50); }
      if (gap < 3) { if (Math.abs(f.x - this.x) < 0.2 && Math.abs(f.y - this.y) < 0.2) this.ouch(); f.gone = true; }
    }
    if (this.z > DEPTH) this.duel(dt);
    for (const b of this.shots) {
      const was = b.z;
      b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
      if (!b.mine) { if (b.z < 3) { if (Math.hypot(b.x - this.x, b.y - this.y) < 0.12) this.ouch(); b.gone = true; } continue; }
      for (const f of this.foes) { const g = f.z - this.z; if (!f.gone && g >= was - 2 && g <= b.z + 1 && Math.abs(f.x - b.x) < 0.22 && Math.abs(f.y - b.y) < 0.24) { f.gone = b.gone = true; this.score += 90; break; } }
      const a = this.fish;
      if (a.here && !b.gone && b.z >= GAP && was < GAP) { b.gone = true; if (a.lit && Math.abs(b.x - a.x) < 0.27 && Math.abs(b.y - a.y) < 0.3) { a.hp--; this.sore = 0.15; this.score += 60; if (a.hp <= 0) this.end(true); } }
      if (b.z > 58) b.gone = true;
    }
    this.foes = this.foes.filter((f) => !f.gone); this.shots = this.shots.filter((b) => !b.gone);
  }
  private spit(x: number, y: number, z: number, v: number) { const t = (z - 3) / v; this.shots.push({ x, y, z, vx: (this.x - x) / t, vy: (this.y - y) / t, vz: -v, mine: false, gone: false }); }

  /** The fish sways about, its lamp going on and off. It only spits in the dark. */
  private duel(dt: number) {
    const a = this.fish;
    a.here = true; a.t += dt;
    this.air = Math.max(0, this.air - dt);
    a.x = Math.sin(a.t * 0.8) * 0.5; a.y = 0.58 + Math.sin(a.t * 1.3) * 0.2; a.lit = a.t % 4.4 > 1.8;
    if (!a.lit && a.t > 0.6 && (a.wait -= dt) < 0) { a.wait = 0.75; this.spit(a.x, a.y - 0.2, GAP - 2, 34); }
    if (!this.air) this.end(false);
  }

  draw(c: CanvasRenderingContext2D) {
    const g = c.createLinearGradient(0, 0, 0, H), deep = clamp(this.z / DEPTH, 0, 1), mix = (a: number, b: number) => Math.round(a + (b - a) * deep);
    g.addColorStop(0, `rgb(${mix(60, 8)},${mix(170, 26)},${mix(180, 58)})`); g.addColorStop(1, `rgb(${mix(14, 4)},${mix(70, 12)},${mix(104, 34)})`);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const cx = this.x * 0.62, cy = 0.32 + this.y * 0.5, jolt = this.hurt > 0.75 ? Math.sin(this.time * 80) * 3 : 0;
    const px = (x: number, z: number) => W / 2 + jolt + ((x * 1.35 - cx) * F) / z, py = (y: number, z: number) => 88 - ((y * 1.25 - cy) * F) / z;
    const quad = (p: [number, number, number][], ink: string) => { c.fillStyle = ink; c.beginPath(); p.forEach(([x, y, z], i) => (i ? c.lineTo(px(x, z), py(y, z)) : c.moveTo(px(x, z), py(y, z)))); c.closePath(); c.fill(); };
    // Craggy walls and a sandy bed, one slab of canyon at a time.
    const step = 6, first = Math.floor(this.z / step);
    for (let n = first + Math.ceil(FAR / step); n >= first; n--) {
      const a = Math.max(0.75, n * step - this.z), b = (n + 1) * step - this.z;
      if (b <= 0.8) continue;
      const dim = clamp(1.05 - b / FAR, 0, 1) * (1 - deep * 0.35), wob = (i: number) => Math.sin(i * 2.3) * 0.13, tint = (r: number, gg: number, bb: number) => `rgba(${r},${gg},${bb},${dim})`;
      quad([[-1.1, 0, a], [1.1, 0, a], [1.1, 0, b], [-1.1, 0, b]], n % 2 ? tint(196, 172, 120) : tint(178, 154, 108));
      for (const s of [-1, 1]) { const p = s * (1.08 + wob(n + s)), q = s * (1.08 + wob(n + 1 + s)), ha = 0.8 + wob(n * 3) * 2.4, hb = 0.8 + wob(n * 3 + 3) * 2.4; quad([[p, 0, a], [p * 1.2, ha, a], [q * 1.2, hb, b], [q, 0, b]], n % 2 ? tint(74, 84, 122) : tint(88, 74, 118)); quad([[p * 1.2, ha, a], [p * 4, ha + 0.3, a], [q * 4, hb + 0.3, b], [q * 1.2, hb, b]], tint(54, 60, 96)); if (n % 3 === 0) quad([[p, 0, a], [p * 0.86, 0, a], [p * 0.9, 0.36, a]], tint(236, 110, 130)); }
    }
    const things = [...this.rocks.map((b) => ({ z: b.z - this.z, b, f: null as Foe | null })), ...this.foes.map((f) => ({ z: f.z - this.z, b: null as Rock | null, f }))].filter((t) => t.z > 1 && t.z < FAR).sort((a, b) => b.z - a.z);
    const box = (x0: number, x1: number, y0: number, y1: number, z: number, ink: string) => { c.fillStyle = ink; const l = Math.round(px(x0, z)), t = Math.round(py(y1, z)); c.fillRect(l, t, Math.max(1, Math.round(px(x1, z)) - l), Math.max(1, Math.round(py(y0, z)) - t)); };
    if (this.fish.here) this.angler(c, px(this.fish.x, GAP), py(this.fish.y, GAP));
    for (const { z, b, f } of things) {
      if (b) { box(b.x0, b.x1, b.y0, b.y1, z, "#1c1838"); box(b.x0 + 0.02, b.x1 - 0.02, b.y0 + 0.02, b.y1 - 0.02, z, z < 26 ? "#6a5a92" : "#42406e"); const n = 5, w = (b.x1 - b.x0) / n; for (let i = 0; i < n; i++) { box(b.x0 + w * (i + 0.15), b.x0 + w * (i + 0.6), b.y1 - 0.14 - (i % 2) * 0.05, b.y1 - 0.04, z, "#8a78b4"); box(b.x0 + w * (i + 0.4), b.x0 + w * (i + 0.52), b.y0 - (b.y0 ? 0.16 : 0), b.y0 + 0.16, z, "#4fae7a"); } }
      else if (f!.jelly) { const x = px(f!.x, z), y = py(f!.y, z), s = F / z * 0.17; c.fillStyle = "rgba(255,170,220,.85)"; c.fillRect(x - s, y - s * 0.6, s * 2, s * 0.8); c.fillRect(x - s * 0.7, y - s, s * 1.4, s * 0.5); c.fillStyle = "rgba(255,220,240,.8)"; for (let i = -1; i <= 1; i++) c.fillRect(x + i * s * 0.6 - s * 0.1, y + s * 0.2, Math.max(1, s * 0.2), s * (1 + 0.3 * Math.sin(this.time * 6 + i))); }
      else { const x = px(f!.x, z), y = py(f!.y, z), s = F / z * 0.13; c.strokeStyle = "#2a1838"; c.lineWidth = Math.max(1, s * 0.16); c.beginPath(); for (let i = 0; i < 9; i++) { const a = (i / 8) * Math.PI; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * s * 1.7, y - Math.sin(a) * s * 1.7); } c.stroke(); c.fillStyle = "#7a2f6a"; c.beginPath(); c.arc(x, y, s, Math.PI, 0); c.fill(); }
    }
    for (const b of this.shots) { const s = clamp(26 / b.z, 1.5, 8), x = px(b.x, b.z), y = py(b.y, b.z); c.fillStyle = b.mine ? "#e8fbff" : "#ff7a5a"; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); c.fillStyle = b.mine ? "#7fd8f0" : "#ffd36a"; c.beginPath(); c.arc(x, y, s * 0.55, 0, 7); c.fill(); }
    for (const [x, y, v] of this.motes) { c.fillStyle = "rgba(220,250,255,.45)"; c.fillRect(Math.round(x + Math.sin(this.time + v) * 5), Math.round((((y - this.time * v) % H) + H) % H), v > 11 ? 2 : 1, v > 11 ? 2 : 1); }
    this.sub(c, px(this.x, 3), py(this.y, 3));
    for (let i = 0; i < 6; i++) { c.fillStyle = "#101428"; c.fillRect(7 + i * 10, 7, 9, 8); c.fillStyle = i < this.hull ? "#ffb63a" : "#2a3050"; c.fillRect(8 + i * 10, 8, 7, 6); }
    text(c, `${this.score}`, W - 8, 8, "#fff3d2", { align: 1 });
    if (this.fish.here && !this.ending) { c.fillStyle = "#101428"; c.fillRect(W / 2 - 41, 8, 82, 6); c.fillStyle = "#ff7a5a"; c.fillRect(W / 2 - 40, 9, Math.round((80 * Math.max(0, this.fish.hp)) / 12), 4); text(c, `AIR ${Math.ceil(this.air)}`, 8, H - 14, this.air < 10 ? "#ff8a6a" : "#e8fbff"); if (this.fish.t < 6) text(c, this.fish.lit ? "SHOOT THE LAMP" : "WAIT FOR THE LAMP", W / 2, 22, "#ffffff", { align: 0.5 }); }
    else if (this.time < 5) text(c, "STEER ROUND THE ROCKS  HOLD A TO FIRE", W / 2, 24, "#ffffff", { align: 0.5 });
    else if (!this.ending) text(c, `${Math.max(0, Math.round((DEPTH - this.z) * 5))} M TO GO`, W / 2, 8, "#ffffff", { align: 0.5 });
    if (this.ending) text(c, this.won ? "LIGHTS OUT" : "GLUB", W / 2, 50, this.won ? "#ffd36a" : "#ff8a6a", { align: 0.5, dot: 3 });
  }

  private angler(c: CanvasRenderingContext2D, x: number, y: number) {
    const a = this.fish, sink = this.won ? (3 - this.ending) * 26 : 0, by = y + 26 + sink, body = this.sore ? "#c88aa0" : "#4a3a6a";
    c.fillStyle = "#17122a"; c.beginPath(); c.ellipse(x, by, 43, 32, 0, 0, 7); c.fill(); c.fillStyle = body; c.beginPath(); c.ellipse(x, by, 41, 30, 0, 0, 7); c.fill();
    c.fillStyle = "#6a5690"; c.beginPath(); c.ellipse(x, by - 11, 30, 13, 0, 0, 7); c.fill();
    for (const s of [-1, 1]) { c.fillStyle = "#3a2c58"; c.beginPath(); c.moveTo(x + s * 38, by - 8); c.lineTo(x + s * 58, by - 18 + Math.sin(this.time * 5) * 4); c.lineTo(x + s * 54, by + 14); c.fill(); c.fillStyle = "#f4f0d8"; c.beginPath(); c.arc(x + s * 17, by - 9, 6, 0, 7); c.fill(); c.fillStyle = "#17122a"; c.fillRect(x + s * 17 - 2, by - 10, 4, 5); }
    c.fillStyle = "#17122a"; c.beginPath(); c.ellipse(x, by + 11, 29, a.lit ? 8 : 13, 0, 0, 7); c.fill(); c.fillStyle = "#f4f0d8"; for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(x + i * 6 - 2, by + 3); c.lineTo(x + i * 6 + 2, by + 3); c.lineTo(x + i * 6, by + 10); c.fill(); }
    c.strokeStyle = "#6a5690"; c.lineWidth = 3; c.beginPath(); c.moveTo(x, by - 28); c.quadraticCurveTo(x + 18, y - 18 + sink, x, y + sink); c.stroke();
    if (a.lit && !this.won) { c.fillStyle = "rgba(255,240,150,.3)"; c.beginPath(); c.arc(x, y, 19, 0, 7); c.fill(); }
    c.fillStyle = a.lit && !this.won ? "#fff6b0" : "#5a5a4a"; c.beginPath(); c.arc(x, y + sink, 8, 0, 7); c.fill();
  }

  private sub(c: CanvasRenderingContext2D, x: number, y: number) {
    if (this.hull <= 0 || (this.hurt > 0 && Math.floor(this.time * 16) % 2)) return;
    const t = this.vx * 3, spin = this.time * 22;
    c.fillStyle = "#101428"; c.beginPath(); c.arc(x, y, 14, 0, 7); c.fill(); c.fillRect(x - 21, y - 2 + t, 42, 5); c.fillRect(x - 4, y - 21, 8, 9);
    c.fillStyle = "#ff8a3c"; c.fillRect(x - 20, y - 1 + t, 40, 3); c.fillRect(x - 3, y - 20, 6, 9); c.fillStyle = "#ffb63a"; c.beginPath(); c.arc(x, y, 12.5, 0, 7); c.fill(); c.fillStyle = "#ffe08a"; c.beginPath(); c.arc(x - 3, y - 4, 6, 0, 7); c.fill(); c.fillStyle = "#c85a2c"; c.beginPath(); c.arc(x, y + 1, 6, 0, 7); c.fill();
    c.strokeStyle = "#e8ecf4"; c.lineWidth = 3; c.beginPath(); for (let i = 0; i < 3; i++) { const a = spin + i * 2.094; c.moveTo(x, y + 1); c.lineTo(x + Math.cos(a) * 9, y + 1 + Math.sin(a) * 9); } c.stroke();
  }
}
