import { seeded } from "@/city/toon";
import { H, W, clamp, text, type Cabinet, type Pad, type Result } from "./cabinet";

// Cold Snap: a night race down a frozen river against seven other rocket sleds. The burner is quick, but too much of it
// melts the ice under you.
const SKY = 70, K = 330, WIDE = 2.1, TOP = 118, NEAR = 3.2;
/** Stretches of track: how long each one is and how hard it bends. */
const BENDS: [number, number][] = [[420, 0], [420, 0.7], [240, 0], [380, -0.9], [300, 0.5], [260, 0], [360, 1.1], [220, -0.4], [420, -1.1], [300, 0], [380, 0.8], [340, -0.8], [260, 0], [420, 1.1], [480, 0]];
export const LENGTH = BENDS.reduce((n, [l]) => n + l, 0);
const TRACK: number[] = [];
for (const [len, bend] of BENDS) for (let i = 0; i < len / 20; i++) TRACK.push(bend * Math.min(1, (i + 1) / 5, (len / 20 - i) / 5));
const bendAt = (z: number) => TRACK[Math.floor(z / 20)] ?? 0;

type Sled = { z: number; x: number; speed: number; pace: number; lane: number; c: string; phase: number };
const PLACE = ["1ST", "2ND", "3RD", "4TH", "5TH", "6TH", "7TH", "8TH"];

export class ColdSnap implements Cabinet {
  result: Result | null = null;
  z = 0;
  x = 0.3;
  speed = 0;
  heat = 0;
  /** Seconds before a flooded burner lights again. */
  dead = 0;
  time = -3;
  rocks: { z: number; x: number; arch: boolean }[] = [];
  sleds: Sled[];
  private shake = 0;
  private lean = 0;
  private ending = 0;
  private boosting = false;

  constructor(seed = Date.now()) {
    const rnd = seeded(seed);
    for (let z = 520; z < LENGTH - 260; z += 62 + rnd() * 70) this.rocks.push({ z, x: (rnd() * 2 - 1) * 0.86, arch: false });
    for (let z = 400; z < LENGTH; z += 760) this.rocks.push({ z, x: 0, arch: true });
    this.rocks.push({ z: LENGTH, x: 0, arch: true });
    this.rocks.sort((a, b) => a.z - b.z);
    this.sleds = Array.from({ length: 7 }, (_, i) => ({ z: 12 + i * 9, x: i % 2 ? 0.5 : -0.5, speed: 0, pace: 78 + i * 2.6 + rnd() * 2, lane: i % 2 ? 0.5 : -0.5, c: ["#d9583c", "#6fae5a", "#e9b04a", "#8a7fd0", "#d8d2c4", "#4f9fb8", "#c9702e"][i], phase: rnd() * 6 }));
  }

  get place() { return this.sleds.filter((p) => p.z > this.z).length + 1; }

  step(dt: number, pad: Pad) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt);
    if (this.time < 0 || this.result) return;
    if (this.ending) { this.ending -= dt; this.z += this.speed * dt; if (this.ending <= 0) this.finish(); return; }
    this.dead = Math.max(0, this.dead - dt);
    this.boosting = pad.a && !this.dead;
    this.heat = clamp(this.heat + (this.boosting ? 0.3 : -0.24) * dt, 0, 1);
    if (this.heat >= 1) { this.dead = 1.8; this.heat = 0.7; }
    const rough = Math.abs(this.x) > 1, want = this.dead ? 62 : pad.b ? 40 : rough ? 58 : this.boosting ? TOP * 1.22 : TOP * 0.88;
    this.speed += (want - this.speed) * Math.min(1, dt * (want < this.speed ? 2.6 : 0.95));
    this.lean += (pad.x - this.lean) * Math.min(1, dt * 9);
    this.x += (this.lean * 1.75 - bendAt(this.z) * 0.95 * (this.speed / TOP) ** 2) * dt * Math.min(1, this.speed / 45);
    if (Math.abs(this.x) > 1.25) { this.x = clamp(this.x, -1.25, 1.25); this.shake = 0.12; }
    const before = this.z;
    this.z += this.speed * dt;
    for (const r of this.rocks) if (!r.arch && r.z > before + NEAR && r.z <= this.z + NEAR && Math.abs(r.x - this.x) < 0.2) { this.speed *= 0.32; this.shake = 0.5; }
    for (const p of this.sleds) {
      p.phase += dt;
      // They ease off a little when they get far ahead, so a bad crash isn't the end of the race.
      const lead = p.z - this.z;
      p.speed += (p.pace * (lead > 260 ? 0.9 : lead < -200 ? 1.05 : 1) - p.speed) * Math.min(1, dt * 0.9);
      p.z += p.speed * dt;
      p.x += (p.lane + Math.sin(p.phase * 0.7) * 0.32 - p.x) * dt;
      const gap = p.z - this.z - NEAR;
      if (Math.abs(gap) < 2.2 && Math.abs(p.x - this.x) < 0.26) { const s = Math.sign(this.x - p.x || 1); this.x += s * dt * 2.4; if (gap > 0) this.speed = Math.min(this.speed, p.speed * 0.94); this.shake = 0.1; }
    }
    if (this.z >= LENGTH) { this.placed = this.place; this.ending = 1.4; }
  }
  private placed = 8;

  private finish() {
    const n = this.placed, won = n === 1;
    this.result = { won, title: won ? "You won the race" : `${PLACE[n - 1].toLowerCase()} place`, line: `${this.time.toFixed(1)} seconds`, score: Math.max(0, Math.round((9 - n) * 200 + (90 - this.time) * 20)) };
  }

  /** Where a point on the track shows up: how far down the screen, the middle of the road there, and its size. */
  private mid = new Float32Array(H);
  draw(c: CanvasRenderingContext2D) {
    const jolt = this.shake > 0 ? Math.round(Math.sin(this.time * 90) * 2) : 0, sky = c.createLinearGradient(0, 0, 0, SKY);
    sky.addColorStop(0, "#101a3c"); sky.addColorStop(1, "#3f6a94");
    c.fillStyle = sky; c.fillRect(0, 0, W, SKY + 2);
    const drift = this.turned();
    // Northern lights over dark pines.
    for (let x = 0; x < W; x += 4) { const v = x * 0.03 + drift * 0.004, y = 20 + Math.sin(v + this.time * 0.4) * 9; c.fillStyle = "rgba(110,240,180,.28)"; c.fillRect(x, y, 4, 20 + Math.sin(v * 3 + this.time) * 7); c.fillStyle = "rgba(190,130,240,.22)"; c.fillRect(x, y - 9, 4, 13); }
    for (const [step, h, ink, far] of [[26, 17, "#2c4c70", 0.35], [17, 13, "#16294a", 0.7]] as const) {
      c.fillStyle = ink;
      for (let i = -1; i < W / step + 2; i++) { const o = Math.round(drift * far), n = i + Math.floor(o / step), x = i * step - (((o % step) + step) % step), t = h * (0.6 + 0.4 * Math.abs(Math.sin(n * 2.7))); c.beginPath(); c.moveTo(x - 3, SKY + 1); c.lineTo(x + step / 2, SKY - t); c.lineTo(x + step + 3, SKY + 1); c.fill(); }
    }
    // The ground, a line at a time, from the far end towards the camera.
    let x = 0, dx = 0, last = K;
    const cam = this.x;
    for (let y = H - 1; y > SKY; y--) {
      const z = K / (y - SKY), depth = Math.min(last, z);
      dx += bendAt(this.z + z) * Math.max(0, z - depth) * 0.012; x += dx; last = z;
      const half = (y - SKY) * WIDE, m = W / 2 + x - cam * half + jolt;
      this.mid[y] = m;
      const band = Math.floor((this.z + z) / 14) % 2;
      c.fillStyle = band ? "#dfeaf6" : "#d0dff0"; c.fillRect(0, y, W, 1);
      c.fillStyle = band ? "#7f9cc4" : "#93b0d4"; c.fillRect(m - half * 1.16, y, half * 2.32, 1);
      c.fillStyle = band ? "#8fd0e6" : "#80c2dc"; c.fillRect(m - half, y, half * 2, 1);
      if (band) { c.fillStyle = "#c8f0fa"; c.fillRect(m - half * 0.34, y, Math.max(1, half * 0.03), 1); c.fillRect(m + half * 0.34, y, Math.max(1, half * 0.03), 1); }
    }
    const things: { z: number; draw: (x: number, y: number, s: number) => void }[] = [];
    for (const r of this.rocks) if (r.z > this.z + 2.2 && r.z < this.z + K * 0.8) things.push({ z: r.z - this.z, draw: (m, y, s) => (r.arch ? gate(c, m, y, s, r.z === LENGTH) : floe(c, m + r.x * s * WIDE, y, s, r.z)) });
    for (const p of this.sleds) if (p.z > this.z + 2 && p.z < this.z + K * 0.8) things.push({ z: p.z - this.z, draw: (m, y, s) => sled(c, m + p.x * s * WIDE, y, s, p.c) });
    things.sort((a, b) => b.z - a.z);
    for (const t of things) { const s = K / t.z, y = Math.min(H - 1, Math.round(SKY + s)); t.draw(this.mid[y] || W / 2, SKY + s, s); }
    this.mine(c, jolt);
    // Instruments.
    text(c, this.time < 0 ? "" : PLACE[(this.ending || this.result ? this.placed : this.place) - 1], 8, 8, "#fff3d2", { dot: 2 });
    text(c, `${Math.max(0, this.time).toFixed(1)}`, W - 8, 8, "#fff3d2", { align: 1 });
    text(c, `${Math.round(this.speed * 7)}`, W - 8, H - 14, "#8df3ff", { align: 1, dot: 1 });
    c.fillStyle = "#120b18"; c.fillRect(7, H - 13, 62, 7); c.fillStyle = this.dead ? "#e2472f" : this.heat > 0.75 ? "#ff8a3c" : "#ffd36a"; c.fillRect(8, H - 12, Math.round(60 * this.heat), 5);
    text(c, this.dead ? "BURNER FLOODED" : "BURNER", 8, H - 24, this.dead ? "#ff8a6a" : "#fff3d2");
    c.fillStyle = "#120b18"; c.fillRect(W / 2 - 51, 8, 102, 5); c.fillStyle = "#8df3ff"; c.fillRect(W / 2 - 50, 9, Math.round(100 * clamp(this.z / LENGTH, 0, 1)), 3);
    if (this.time < 0) text(c, `${Math.ceil(-this.time)}`, W / 2, 40, "#ffffff", { align: 0.5, dot: 4 });
    else if (this.time < 1) text(c, "GO", W / 2, 40, "#ffd36a", { align: 0.5, dot: 4 });
    else if (this.time < 6) text(c, "HOLD A FOR THE BURNER", W / 2, 34, "#ffffff", { align: 0.5 });
    else if (this.ending) text(c, "FINISH", W / 2, 40, "#ffd36a", { align: 0.5, dot: 3 });
  }

  /** How far round the track has swung the view, for sliding the hills along. */
  private turned() { let sum = 0; for (let i = 0; i < this.z / 20; i++) sum += TRACK[i] ?? 0; return sum * 12; }

  private mine(c: CanvasRenderingContext2D, jolt: number) {
    const x = W / 2 + Math.round(this.lean * 12) + jolt, y = 160 + Math.round(Math.sin(this.time * 9)), t = Math.round(this.lean * 5);
    c.fillStyle = "rgba(20,40,80,.35)"; c.fillRect(x - 27, 171, 54, 4);
    // Snow thrown up behind the runners.
    if (this.speed > 20) for (let i = 0; i < 9; i++) { const k = (this.time * 5 + i * 0.37) % 1; c.fillStyle = "#ffffff"; c.fillRect(x + (i % 2 ? 1 : -1) * (20 + k * 20), 171 - k * 15 + (i % 3) * 3, 2, 2); }
    for (const s of [-1, 1]) { c.fillStyle = "#14203c"; c.fillRect(x + s * 20 - 3, y + 6 - s * t, 6, 7); c.fillStyle = "#e8ecf4"; c.fillRect(x + s * 20 - 2, y + 9 - s * t, 4, 3); c.fillStyle = "#14203c"; c.fillRect(x + (s < 0 ? -20 : 8), y + 3, 12, 3); }
    c.fillStyle = "#14203c"; c.fillRect(x - 14, y - 10, 28, 20); c.fillStyle = "#e0406a"; c.fillRect(x - 13, y - 9, 26, 17); c.fillStyle = "#ff8aa0"; c.fillRect(x - 13, y - 9, 26, 3); c.fillStyle = "#fff3d2"; c.fillRect(x - 2, y - 9, 4, 17);
    // One fat burner in the middle, and the driver's bobble hat above it.
    c.fillStyle = "#14203c"; c.fillRect(x - 7, y - 4, 14, 13); c.fillStyle = this.dead ? "#3a4460" : this.boosting ? "#ffffff" : "#ffcf70"; c.fillRect(x - 5, y - 2, 10, 9);
    if (!this.dead) { c.fillStyle = this.boosting ? "#6ff0ff" : "#ff8a3c"; const f = (this.boosting ? 8 : 3) + Math.round(Math.abs(Math.sin(this.time * 40)) * 3); c.fillRect(x - 3, y + 7, 6, f); }
    c.fillStyle = "#14203c"; c.fillRect(x - 6 + t, y - 21, 12, 12); c.fillStyle = "#3fae8a"; c.fillRect(x - 5 + t, y - 20, 10, 7); c.fillStyle = "#fff3d2"; c.fillRect(x - 5 + t, y - 14, 10, 3); c.fillRect(x - 2 + t, y - 24, 4, 4);
  }
}

function floe(c: CanvasRenderingContext2D, x: number, y: number, s: number, n: number) {
  const w = Math.max(2, s * 0.32), h = w * (0.75 + (Math.round(n) % 5) * 0.09);
  c.fillStyle = "#3f6fa8"; c.beginPath(); c.moveTo(x - w / 2, y); c.lineTo(x - w * 0.36, y - h); c.lineTo(x + w * 0.2, y - h * 1.15); c.lineTo(x + w / 2, y); c.fill();
  c.fillStyle = "#c4ecfa"; c.beginPath(); c.moveTo(x - w * 0.4, y - h * 0.1); c.lineTo(x - w * 0.3, y - h * 0.9); c.lineTo(x + w * 0.12, y - h); c.lineTo(x, y - h * 0.1); c.fill();
}
/** Strings of lanterns across the river, with a chequered banner at the end. */
function gate(c: CanvasRenderingContext2D, x: number, y: number, s: number, end: boolean) {
  const half = s * WIDE * 1.18, h = s * 1.7, t = Math.max(1, s * 0.12);
  c.fillStyle = "#16294a"; c.fillRect(x - half - t, y - h, t, h); c.fillRect(x + half, y - h, t, h);
  for (let i = 0; i < 9; i++) { const f = i / 8, sag = Math.sin(f * Math.PI) * h * 0.16, r = Math.max(1, s * 0.13); c.fillStyle = ["#ffcf70", "#ff8aa0", "#8af0c0"][i % 3]; c.fillRect(x - half + f * half * 2 - r / 2, y - h + sag, r, r * 1.3); }
  if (end) { const n = 14, w = (half * 2) / n; for (let i = 0; i < n * 2; i++) { c.fillStyle = (i + Math.floor(i / n)) % 2 ? "#14203c" : "#ffffff"; c.fillRect(x - half + (i % n) * w, y - h * 0.8 + Math.floor(i / n) * t * 1.6, w + 1, t * 1.6); } }
}
function sled(c: CanvasRenderingContext2D, x: number, y: number, s: number, ink: string) {
  const u = s * 0.045, r = (dx: number, dy: number, w: number, h: number, f: string) => { c.fillStyle = f; c.fillRect(x + dx * u, y + dy * u, Math.max(1, w * u), Math.max(1, h * u)); };
  r(-5, -1, 10, 1, "rgba(20,40,80,.4)"); r(-5, -2, 1.4, 1.6, "#e8ecf4"); r(3.6, -2, 1.4, 1.6, "#e8ecf4"); r(-3.8, -6, 7.6, 4.6, "#14203c"); r(-3.4, -5.6, 6.8, 3.8, ink); r(-1.2, -4.6, 2.4, 2.4, "#ffcf70"); r(-1.6, -8.4, 3.2, 2.6, "#fff3d2");
}
