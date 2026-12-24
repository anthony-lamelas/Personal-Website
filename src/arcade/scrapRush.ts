import { seeded } from "@/city/toon";
import { H, W, clamp, sprite, text, type Cabinet, type Pad, type Result } from "./cabinet";

// Scrap Rush: two crews of four salvage robots race to fuel their rockets before the yard shuts. A crane drops glowing
// cells; carry them to your own rocket, shove rivals to make them spill theirs, or siphon some out of the other rocket.
export type Team = 0 | 1;
type Kind = "hauler" | "skimmer";
type Job = "fetch" | "guard" | "thief";
type Deck = { x0: number; x1: number; y: number };
export type Bot = {
  team: Team; kind: Kind; you: boolean; job: Job; x: number; y: number; vx: number; vy: number; face: 1 | -1; ground: boolean;
  carry: number; stun: number; dash: number; wait: number; pipe: number; roll: number;
  hop: { x0: number; y0: number; x1: number; y1: number; t: number; time: number } | null;
};
export const NEED = 16, TIME = 90;
const FLOOR = 164, GRAVITY = 460;
export const DECKS: Deck[] = [
  { x0: 0, x1: W, y: FLOOR },
  { x0: 52, x1: 122, y: 137 }, { x0: 198, x1: 268, y: 137 }, { x0: 134, x1: 186, y: 118 },
  { x0: 14, x1: 78, y: 110 }, { x0: 242, x1: 306, y: 110 }, { x0: 92, x1: 140, y: 91 }, { x0: 180, x1: 228, y: 91 },
];
const HATCH = [18, W - 18], room = (b: Bot) => (b.kind === "hauler" ? 2 : 1);
const deckAt = (x: number, y: number) => { let best = 0; DECKS.forEach((d, i) => { if (i && x >= d.x0 - 3 && x <= d.x1 + 3 && d.y >= y - 2 && d.y < DECKS[best].y) best = i; }); return best; };
const reach = (a: Deck, b: Deck) => Math.abs(a.y - b.y) <= 28 && Math.max(a.x0, b.x0) - Math.min(a.x1, b.x1) < 24;
/** The next deck on the shortest way from one to another. */
export const NEXT: number[][] = DECKS.map((_, to) => {
  const step = DECKS.map(() => -1), queue = [to];
  step[to] = to;
  for (const at of queue) DECKS.forEach((d, i) => { if (step[i] < 0 && reach(d, DECKS[at])) { step[i] = at; queue.push(i); } });
  return step;
});
/** Each deck's twin on the other side, so both crews pick mirrored routes. */
const TWIN = DECKS.map((d) => DECKS.findIndex((e) => e.y === d.y && e.x0 === W - d.x1));

export class ScrapRush implements Cabinet {
  bots: Bot[] = [];
  cells: { x: number; y: number; vx: number; vy: number }[] = [];
  load = [0, 0];
  time = 0;
  result: Result | null = null;
  private rnd: () => number;
  private crane = { x: W / 2, to: W / 2, t: 0.4 };
  private sparks: { x: number; y: number; vx: number; vy: number; t: number; c: string }[] = [];
  private news = { s: "", t: 0 };
  private score = 0;
  private ending = 0;
  private winner: Team = 0;
  private odd = false;

  /** `role` is the robot the visitor drives. "none" leaves every robot to the computer. */
  constructor(role: Kind | "none" = "hauler", seed = Date.now()) {
    this.rnd = seeded(seed);
    for (const team of [0, 1] as Team[]) (["fetch", "guard", "thief", "fetch"] as Job[]).forEach((job, i) => {
      const kind: Kind = i === 2 ? "skimmer" : "hauler", s = team ? -1 : 1;
      this.bots.push({ team, kind, job, you: team === 0 && role === kind && (i === 0 || i === 2), x: HATCH[team] + s * (14 + i * 12), y: FLOOR, vx: 0, vy: 0, face: s as 1 | -1, ground: true, carry: 0, stun: 0, dash: 0, wait: this.rnd(), pipe: 0, roll: 0, hop: null });
    });
    for (const x of [110, 210, 150, 170, 60, 260]) this.cells.push({ x, y: 20, vx: 0, vy: 0 });
  }
  get you() { return this.bots.find((b) => b.you) ?? null; }

  private burst(x: number, y: number, c: string, n = 8) { for (let i = 0; i < n; i++) { const a = this.rnd() * 6.283, v = 20 + this.rnd() * 70; this.sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, t: 0.45, c }); } }
  private say(s: string) { this.news = { s, t: 1.6 }; }

  step(dt: number, pad: Pad) {
    this.time += dt;
    this.news.t -= dt;
    for (const s of this.sparks) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 180 * dt; }
    this.sparks = this.sparks.filter((s) => s.t > 0);
    if (this.result) return;
    if (this.ending) { this.ending -= dt; if (this.ending <= 0) this.finish(); return; }
    const c = this.crane;
    c.x += clamp(c.to - c.x, -90 * dt, 90 * dt);
    if ((c.t -= dt) <= 0 && Math.abs(c.to - c.x) < 1) { if (this.cells.length < 9) this.cells.push({ x: c.x, y: 22, vx: 0, vy: 0 }); c.t = 1.5; c.to = 56 + this.rnd() * (W - 112); }
    for (const q of this.cells) {
      const was = q.y;
      q.vy += GRAVITY * 0.6 * dt; q.y += q.vy * dt; q.x = clamp(q.x + q.vx * dt, 40, W - 40); q.vx *= Math.exp(-3 * dt);
      for (const d of DECKS) if (q.vy > 0 && was <= d.y - 3.5 && q.y >= d.y - 4 && q.x > d.x0 - 2 && q.x < d.x1 + 2) { q.y = d.y - 4; q.vy = 0; break; }
    }
    // Whoever moves first gets the closest cells, so the crews take turns at it.
    this.odd = !this.odd;
    for (const b of this.odd ? this.bots : [...this.bots].reverse()) {
      b.wait = Math.max(0, b.wait - dt); b.dash = Math.max(0, b.dash - dt);
      if (b.stun > 0) { b.stun -= dt; b.vx *= Math.exp(-5 * dt); b.x += b.vx * dt; b.vy += GRAVITY * dt; this.fall(b, dt, false); }
      else if (b.dash > 0) { b.x += b.face * 190 * dt; b.vy = 0; this.shove(b); if (!b.hop) this.fall(b, dt, false); }
      else if (b.you) this.steer(b, dt, pad);
      else this.think(b, dt);
      b.x = clamp(b.x, 5, W - 5);
      b.roll += Math.abs(b.vx) * dt;
      if (b.stun <= 0) this.handle(b, dt);
    }
    const [a, z] = this.load, late = this.time >= TIME;
    if (a >= NEED || z >= NEED || (late && a !== z)) { this.winner = a >= z ? 0 : 1; this.ending = 2.6; this.say(this.winner ? "TEAL LAUNCHES" : "COPPER LAUNCHES"); if (!this.winner) this.score += 800; }
    else if (late && this.news.t < -1) this.say("NEXT CELL WINS");
  }

  private finish() {
    const won = this.winner === 0, [a, z] = this.load;
    this.result = { won, title: won ? "Copper crew lifts off" : "Teal crew lifts off", line: `${a} cells to ${z}`, score: this.score };
  }

  private fall(b: Bot, dt: number, drop: boolean) {
    const was = b.y;
    b.y = Math.max(16, b.y + b.vy * dt); b.ground = false;
    if (b.vy >= 0) for (const d of DECKS) if (was <= d.y + 0.5 && b.y >= d.y && b.x > d.x0 - 3 && b.x < d.x1 + 3 && !(drop && d.y < FLOOR)) { b.y = d.y; b.vy = 0; b.ground = true; break; }
  }

  private steer(b: Bot, dt: number, pad: Pad) {
    if (pad.x) b.face = pad.x > 0 ? 1 : -1;
    const fly = b.kind === "skimmer", v = (fly ? 82 : 66) - b.carry * 6;
    b.vx += (pad.x * v - b.vx) * Math.min(1, dt * (b.ground ? 13 : 6));
    if (fly) { b.vy += (pad.a ? -270 : 230) * dt; b.vy = clamp(b.vy, -88, pad.y > 0 ? 170 : 92); }
    else { if (pad.aHit && b.ground) b.vy = -176; b.vy += GRAVITY * dt; }
    b.x += b.vx * dt;
    this.fall(b, dt, pad.y > 0.5);
    if (pad.bHit && !b.wait) { b.dash = 0.17; b.wait = 0.8; }
  }

  private shove(b: Bot) {
    for (const f of this.bots) if (f.team !== b.team && f.stun <= 0 && Math.abs(f.x - b.x) < 12 && Math.abs(f.y - b.y) < 13) {
      f.stun = 1.1; f.hop = null; f.vx = b.face * 90; f.vy = -90; f.pipe = 0;
      for (; f.carry; f.carry--) this.cells.push({ x: f.x, y: f.y - 8, vx: b.face * (30 + this.rnd() * 50), vy: -110 });
      this.burst(f.x, f.y - 7, "#fff0b0");
      if (b.you) this.score += 40;
    }
  }

  /** Takes a computer-driven robot along a deck, or across to the next one. */
  private go(b: Bot, x: number, y: number, dt: number) {
    const speed = (b.kind === "skimmer" ? 70 : 57) - b.carry * 5;
    if (b.hop) {
      const h = b.hop, f = Math.min(1, (h.t += dt) / h.time);
      b.x = h.x0 + (h.x1 - h.x0) * f; b.y = h.y0 + (h.y1 - h.y0) * f - 4 * (h.y1 < h.y0 ? 12 : 5) * f * (1 - f); b.ground = f === 1;
      if (f === 1) { b.hop = null; b.y = h.y1; }
      return;
    }
    const from = deckAt(b.x, b.y), to = deckAt(x, y), here = DECKS[from];
    let want = x;
    if (from !== to) {
      const next = DECKS[b.team ? TWIN[NEXT[TWIN[to]][TWIN[from]]] : NEXT[to][from]], lo = Math.max(here.x0, next.x0) + 3, hi = Math.min(here.x1, next.x1) - 3;
      want = lo <= hi ? clamp(b.x, lo, hi) : next.x0 > here.x1 ? here.x1 - 1 : here.x0 + 1;
      if (Math.abs(want - b.x) < 2) { const x1 = clamp(b.x, next.x0 + 3, next.x1 - 3); b.hop = { x0: b.x, y0: b.y, x1, y1: next.y, t: 0, time: 0.42 + Math.abs(x1 - b.x) / 160 }; return; }
    }
    const d = want - b.x, s = Math.min(Math.abs(d), speed * dt) * Math.sign(d);
    if (Math.abs(d) > 1) b.face = d > 0 ? 1 : -1;
    b.vx = s / dt; b.x += s; b.y = here.y; b.vy = 0; b.ground = true;
  }

  private think(b: Bot, dt: number) {
    const rivals = this.bots.filter((f) => f.team !== b.team && f.stun <= 0), home = HATCH[b.team], away = HATCH[1 - b.team];
    if (!b.wait && !b.hop) for (const f of rivals) if (Math.abs(f.y - b.y) < 9 && Math.abs(f.x - b.x) < 24 && (f.carry || f.pipe)) { b.wait = 1.3 + this.rnd() * 1.6; if (this.rnd() < 0.55) { b.face = f.x > b.x ? 1 : -1; b.dash = 0.17; return; } }
    if (b.job === "guard") { const pest = rivals.find((f) => Math.abs(f.x - home) < 60 && f.y > FLOOR - 20); if (pest && !b.carry) { this.go(b, pest.x, pest.y, dt); return; } }
    if (b.job === "thief" && !b.carry && this.load[1 - b.team] > 1) { this.go(b, away, FLOOR, dt); return; }
    let best = null as { x: number; y: number } | null, far = Infinity;
    if (b.carry < room(b)) for (const q of this.cells) {
      const d = Math.abs(q.x - b.x) + Math.abs(q.y - b.y) * 1.7 + Math.abs(q.x - home) * 0.2 + (this.bots.some((m) => m !== b && m.team === b.team && !m.you && Math.abs(m.x - q.x) + Math.abs(m.y - q.y) < Math.abs(b.x - q.x)) ? 60 : 0);
      if (d < far) { best = q; far = d; }
    }
    if (b.carry && (!best || far > 70)) this.go(b, home, FLOOR, dt);
    else if (best) this.go(b, best.x, best.y + 4, dt);
    else this.go(b, W / 2 + (b.team ? 30 : -30), FLOOR, dt);
  }

  private handle(b: Bot, dt: number) {
    const low = b.y > FLOOR - 12;
    if (low && b.carry && Math.abs(b.x - HATCH[b.team]) < 10) { this.load[b.team] += b.carry; if (b.you) this.score += 60 * b.carry; this.burst(b.x, FLOOR - 22, b.team ? "#6ff0dc" : "#ffb070", 5); b.carry = 0; }
    if (b.carry < room(b)) {
      const i = this.cells.findIndex((q) => Math.abs(q.x - b.x) < 8 && Math.abs(q.y + 4 - b.y) < 11);
      if (i >= 0) { this.cells.splice(i, 1); b.carry++; }
    }
    if (low && b.carry < room(b) && this.load[1 - b.team] && Math.abs(b.x - HATCH[1 - b.team]) < 10) { if ((b.pipe += dt) > 1.2) { b.pipe = 0; this.load[1 - b.team]--; b.carry++; if (b.you) this.score += 30; } } else b.pipe = 0;
  }

  draw(c: CanvasRenderingContext2D) {
    this.back ??= yard();
    c.drawImage(this.back, 0, 0);
    const k = this.crane;
    c.fillStyle = "#1a1626"; c.fillRect(0, 13, W, 3); c.fillRect(k.x - 9, 11, 18, 7); c.fillRect(k.x - 1, 18, 2, 4); c.fillStyle = "#e8c84a"; c.fillRect(k.x - 8, 12, 16, 5); c.fillStyle = "#8a93a6"; c.fillRect(k.x - 5, 21, 10, 3);
    for (const t of [0, 1] as Team[]) this.rocket(c, t);
    for (const q of this.cells) cell(c, q.x, q.y);
    for (const b of this.bots) this.bot(c, b);
    for (const p of this.sparks) { c.fillStyle = p.c; c.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); }
    text(c, `${this.load[0]} OF ${NEED}`, 6, 3, "#ffb070"); text(c, `${this.load[1]} OF ${NEED}`, W - 6, 3, "#6ff0dc", { align: 1 });
    text(c, `${Math.max(0, Math.ceil(TIME - this.time))}`, W / 2, 3, "#ffffff", { align: 0.5 });
    const you = this.you;
    if (!you) text(c, "DEMO", W / 2, H - 11, "#ffffff", { align: 0.5 }); else text(c, `${this.score}`, W / 2, H - 11, "#ffffff", { align: 0.5 });
    if (this.news.t > 0) text(c, this.news.s, W / 2, 34, "#ffffff", { align: 0.5, dot: 2 });
    else if (you && this.time < 8) text(c, this.time < 4 ? "TAKE CELLS TO THE COPPER ROCKET" : you.kind === "hauler" ? "A: JUMP  B: SHOVE" : "HOLD A: FLY  B: SHOVE", W / 2, 34, "#ffffff", { align: 0.5 });
  }
  private back: HTMLCanvasElement | null = null;

  private rocket(c: CanvasRenderingContext2D, t: Team) {
    const go = this.ending && this.winner === t ? (2.6 - this.ending) ** 2 * 34 : 0, x = HATCH[t], y = FLOOR - go, ink = t ? "#2f9f98" : "#c8703a", pale = t ? "#7fe0d4" : "#f0a870";
    c.fillStyle = "#1a1626"; c.fillRect(x - 11, y - 44, 22, 42); c.fillRect(x - 7, y - 52, 14, 9); c.fillRect(x - 15, y - 14, 30, 13);
    c.fillStyle = ink; c.fillRect(x - 10, y - 43, 20, 40); c.fillRect(x - 6, y - 50, 12, 8); c.fillRect(x - 14, y - 13, 4, 11); c.fillRect(x + 10, y - 13, 4, 11);
    c.fillStyle = pale; c.fillRect(x - 10, y - 43, 4, 40); c.fillStyle = "#1a1626"; c.fillRect(x - 4, y - 40, 9, 35);
    for (let i = 0; i < NEED; i++) { c.fillStyle = i < this.load[t] ? "#d8ff5a" : "#3a3450"; c.fillRect(x - 3 + (i % 2) * 4, y - 9 - Math.floor(i / 2) * 4, 3, 3); }
    if (go) { c.fillStyle = "#fff0b0"; c.fillRect(x - 6, y - 2, 12, 9); c.fillStyle = "#ff8a3c"; c.fillRect(x - 4, y + 7, 8, 8 + Math.sin(this.time * 50) * 4); }
  }

  private bot(c: CanvasRenderingContext2D, b: Bot) {
    const rows = b.kind === "hauler" ? HAULER : SKIMMER, x = b.x - 6, y = b.y - rows.length, shake = b.stun > 0 ? Math.round(Math.sin(this.time * 60)) : 0;
    const ink = b.team ? { b: "#38b8ac", d: "#1f6a70" } : { b: "#e08a4a", d: "#8a4a2c" };
    sprite(c, rows, x + shake, y, { ...ink, k: "#1a1626", w: b.stun > 0 ? "#5a5470" : "#f4ffe0", g: "#a8b0c0" }, b.face < 0);
    if (b.kind === "skimmer") { const s = Math.floor(this.time * 20) % 2 ? 7 : 4; c.fillStyle = "#e8ecf4"; c.fillRect(Math.round(b.x) - s, Math.round(y) - 1, s * 2, 1); }
    else { c.fillStyle = "#a8b0c0"; const s = Math.floor(b.roll / 4) % 3; c.fillRect(Math.round(b.x) - 3 + s * 2, Math.round(b.y) - 2, 2, 1); }
    for (let i = 0; i < b.carry; i++) cell(c, b.x, y - 5 - i * 7);
    if (b.dash > 0) { c.fillStyle = "#ffffff"; c.fillRect(Math.round(b.x - b.face * 13) - 2, Math.round(b.y) - 8, 5, 1); c.fillRect(Math.round(b.x - b.face * 11) - 2, Math.round(b.y) - 4, 5, 1); }
    if (b.pipe) { c.fillStyle = "#d8ff5a"; c.fillRect(Math.round(b.x) - 6, Math.round(y) - 4, Math.round(b.pipe * 10), 2); }
    if (b.you) { const t = Math.round(y - 8 - b.carry * 7 + Math.sin(this.time * 6)); c.fillStyle = "#1a1626"; c.fillRect(Math.round(b.x) - 4, t - 1, 8, 5); c.fillStyle = "#ffffff"; c.fillRect(Math.round(b.x) - 3, t, 6, 1); c.fillRect(Math.round(b.x) - 2, t + 1, 4, 1); c.fillRect(Math.round(b.x) - 1, t + 2, 2, 1); }
  }
}
const HAULER = ["..kkkkkkkk..", ".kbbbbbbbbk.", ".kbbbkwwwkk.", ".kbbbkwwwkk.", ".kbbbbbbbbk.", "kgkddddddkgk", "kgkbbbbbbkgk", ".kkkkkkkkkk.", "..kggggggk..", "...kkkkkk..."];
const SKIMMER = [".....gg.....", ".....gg.....", "...kkkkkk...", "..kbbbbbbk..", ".kbbbkwwwbk.", ".kbbbkwwwbk.", ".kddbbbbbdk.", "..kddddddk..", "...kg..gk...", "...k....k..."];
function cell(c: CanvasRenderingContext2D, x: number, y: number) { const l = Math.round(x), t = Math.round(y); c.fillStyle = "#1a1626"; c.fillRect(l - 3, t - 4, 6, 8); c.fillStyle = "#a8d83a"; c.fillRect(l - 2, t - 2, 4, 5); c.fillStyle = "#f0ffb0"; c.fillRect(l - 1, t - 2, 1, 4); c.fillStyle = "#c8ccd8"; c.fillRect(l - 1, t - 3, 2, 1); }

function yard() {
  const el = document.createElement("canvas"), c = el.getContext("2d")!, rnd = seeded(14);
  el.width = W; el.height = H;
  const g = c.createLinearGradient(0, 0, 0, FLOOR); g.addColorStop(0, "#3a2f5e"); g.addColorStop(0.6, "#a8506a"); g.addColorStop(1, "#f0a060");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  // Heaps of junk against the evening sky.
  for (const [ink, top] of [["#6a3d62", 62], ["#4a2f52", 34]] as const) { c.fillStyle = ink; for (let x = -10; x < W; x += 13) { const h = top * (0.45 + rnd() * 0.55); c.fillRect(x, FLOOR - h, 9 + rnd() * 14, h); if (rnd() < 0.3) c.fillRect(x + 3, FLOOR - h - 9, 2, 9); } }
  for (const d of DECKS) {
    const w = d.x1 - d.x0, tall = d.y === FLOOR;
    c.fillStyle = "#1a1626"; c.fillRect(d.x0, d.y, w, tall ? H : 8);
    c.fillStyle = tall ? "#5a4a5e" : "#7a7f96"; c.fillRect(d.x0 + 1, d.y, w - 2, 3);
    if (tall) { for (let i = 0; i < 90; i++) { c.fillStyle = ["#3a3048", "#4a3d52"][i % 2]; c.fillRect(rnd() * W, FLOOR + 4 + rnd() * 12, 4, 2); } continue; }
    for (let x = d.x0 + 2; x < d.x1 - 5; x += 9) { c.fillStyle = "#e8c84a"; c.fillRect(x, d.y + 4, 4, 3); }
    c.fillStyle = "#1a1626"; for (const x of [d.x0 + 4, d.x1 - 6]) c.fillRect(x, d.y + 8, 2, 7);
  }
  return el;
}
