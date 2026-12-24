import { seeded } from "@/city/toon";
import { H, W, clamp, text, type Cabinet, type Pad, type Result } from "./cabinet";

// Brolly Brawl: a fox and a heron settle things with umbrellas on a wet rooftop. Jab with yours shut, or pop it open to
// block. Blocking a jab throws the other one off balance, which is when to hit back.
type Move = "ready" | "wind" | "cut" | "recover" | "stagger" | "down";
export type Fighter = { x: number; hp: number; move: Move; t: number; guard: boolean; tired: number; walk: number; vx: number; wins: number; hit: boolean };
const REACH = 42, GROUND = 146, HP = 5, TIMES: Partial<Record<Move, [number, Move]>> = { wind: [0.2, "cut"], cut: [0.14, "recover"], recover: [0.26, "ready"], stagger: [0.55, "ready"] };
const fresh = (x: number, wins = 0): Fighter => ({ x, hp: HP, move: "ready", t: 0, guard: false, tired: 0, walk: 0, vx: 0, wins, hit: false });

export class BrollyBrawl implements Cabinet {
  result: Result | null = null;
  you = fresh(110);
  foe = fresh(210);
  round = 1;
  time = 0;
  private wait = 1.6;
  private rnd: () => number;
  private plan = { t: 0, x: 0, strike: 0.6, block: 0 };
  private sparks: { x: number; y: number; vx: number; vy: number; t: number }[] = [];
  private flash = 0;
  private score = 0;
  private over = 0;

  constructor(seed = Date.now()) { this.rnd = seeded(seed); }

  step(dt: number, pad: Pad) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt);
    for (const s of this.sparks) { s.t -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 260 * dt; }
    this.sparks = this.sparks.filter((s) => s.t > 0);
    if (this.result) return;
    if (this.over) { this.over -= dt; if (this.over <= 0) this.next(); this.drift(dt); return; }
    if (this.wait > 0) { this.wait -= dt; return; }
    this.think(dt);
    this.act(this.you, pad.x, pad.aHit, pad.b, dt);
    this.act(this.foe, this.plan.x, this.plan.strike <= 0, this.plan.block > 0, dt);
    if (this.plan.strike <= 0) this.plan.strike = 0.5 + this.rnd() * (1.1 - this.round * 0.16);
    this.strike(this.you, this.foe);
    this.strike(this.foe, this.you);
    this.drift(dt);
    const loser = this.you.hp <= 0 ? this.you : this.foe.hp <= 0 ? this.foe : null;
    if (loser) { const winner = loser === this.you ? this.foe : this.you; loser.move = "down"; loser.t = 0; winner.wins++; winner.move = "ready"; if (winner === this.you) this.score += 300 + winner.hp * 60; this.over = 1.9; }
  }

  /** What the other fighter makes of things: close in, watch for a strike coming, then hit an opening. */
  private think(dt: number) {
    const { plan, foe, you } = this, gap = foe.x - you.x;
    plan.t -= dt; plan.block -= dt;
    if (you.move === "wind" && you.t < dt * 1.5 && gap < REACH + 14 && this.rnd() < 0.3 + this.round * 0.1) plan.block = 0.45;
    if (you.move === "stagger" && gap < REACH) plan.strike = Math.min(plan.strike, 0.08);
    if (plan.t <= 0) { plan.t = 0.25 + this.rnd() * 0.4; plan.x = gap > REACH - 5 ? -1 : gap < 26 ? 1 : this.rnd() < 0.3 ? 1 : 0; if (foe.hp <= 2 && this.rnd() < 0.3) plan.x = 1; }
    if (gap < REACH + 2) plan.strike -= dt;
  }

  private act(f: Fighter, x: number, strike: boolean, block: boolean, dt: number) {
    f.t += dt;
    const next = TIMES[f.move];
    if (next && f.t >= next[0]) { f.move = next[1]; f.t = 0; f.hit = false; }
    f.tired = Math.max(0, f.tired - dt * 0.5);
    f.guard = block && f.move === "ready" && f.tired < 1;
    if (f.guard) f.tired += dt * 0.85;
    if (f.tired >= 1 && f.guard) { f.guard = false; f.tired = 1.6; }
    if (f.move !== "ready") return;
    if (strike && !f.guard) { f.move = "wind"; f.t = 0; f.hit = false; f.vx += (f === this.you ? 1 : -1) * 40; return; }
    const v = f.guard ? 26 : 66;
    f.vx += (x * v - f.vx) * Math.min(1, dt * 12);
    f.walk += Math.abs(f.vx) * dt * 0.12;
  }

  private strike(a: Fighter, b: Fighter) {
    if (a.move !== "cut" || a.hit || Math.abs(a.x - b.x) > REACH) return;
    a.hit = true;
    const way = Math.sign(b.x - a.x) || 1, x = (a.x + b.x) / 2;
    if (b.guard || b.move === "cut") {
      this.clash(x, 6);
      if (b.guard) { a.move = "stagger"; a.t = 0; a.vx = -way * 60; b.vx = way * 45; b.tired += 0.12; if (b === this.you) this.score += 25; } else { a.vx = -way * 130; b.vx = way * 130; b.hit = true; }
      return;
    }
    b.hp--;
    b.vx = way * 120; a.vx = -way * 20;
    b.move = "stagger"; b.t = 0.2;
    if (a === this.you) this.score += 100;
    this.clash(b.x - way * 6, 12);
  }
  private clash(x: number, n: number) { this.flash = 0.09; for (let i = 0; i < n; i++) { const a = this.rnd() * 6.283, v = 40 + this.rnd() * 90; this.sparks.push({ x, y: GROUND - 34, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, t: 0.45 }); } }

  private drift(dt: number) {
    for (const f of [this.you, this.foe]) { if (f.move !== "ready") f.vx *= Math.exp(-6 * dt); f.x += f.vx * dt; }
    this.you.x = clamp(this.you.x, 18, W - 48); this.foe.x = clamp(this.foe.x, 48, W - 18);
    const lap = 22 - (this.foe.x - this.you.x);
    if (lap > 0) { this.you.x -= lap / 2; this.foe.x += lap / 2; }
  }

  private next() {
    this.over = 0;
    const { you, foe } = this;
    if (you.wins === 2 || foe.wins === 2) { const won = you.wins === 2; this.result = { won, title: won ? "The roof is yours" : "The heron keeps the roof", line: `${you.wins} rounds to ${foe.wins}`, score: this.score }; return; }
    this.round++;
    this.you = fresh(110, you.wins); this.foe = fresh(210, foe.wins);
    this.wait = 1.4;
  }

  draw(c: CanvasRenderingContext2D) {
    this.back ??= hall();
    c.drawImage(this.back, 0, 0);
    for (let i = 0; i < 70; i++) { const y = (i * 53 + this.time * 260) % 190, x = (i * 97 + 400 - y * 0.25) % W; c.fillStyle = "rgba(190,220,255,.4)"; c.fillRect(Math.round(x), Math.round(y), 1, 6); }
    this.fighter(c, this.foe, -1);
    this.fighter(c, this.you, 1);
    for (const s of this.sparks) { c.fillStyle = s.t > 0.25 ? "#ffffff" : "#ffd36a"; c.fillRect(Math.round(s.x), Math.round(s.y), 2, 2); }
    if (this.flash) { c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(0, 0, W, H); }
    for (const [f, side, ink] of [[this.you, 0, "#ffc83a"], [this.foe, 1, "#a88af0"]] as const) {
      const w = 110, x = side ? W - 8 - w : 8;
      c.fillStyle = "#120b18"; c.fillRect(x - 1, 7, w + 2, 9); c.fillStyle = "#4a3040"; c.fillRect(x, 8, w, 7);
      const n = Math.round((w * Math.max(0, f.hp)) / HP); c.fillStyle = ink; c.fillRect(side ? x : x + w - n, 8, n, 7);
      const g = Math.round(w * 0.6 * clamp(1 - f.tired, 0, 1)); c.fillStyle = f.tired >= 1 ? "#e2472f" : "#ffd36a"; c.fillRect(side ? x : x + w - g, 18, g, 2);
      for (let i = 0; i < 2; i++) { c.fillStyle = "#120b18"; c.fillRect((side ? x + i * 10 : x + w - 8 - i * 10) - 1, 23, 9, 7); c.fillStyle = i < f.wins ? "#ffd36a" : "#4a3040"; c.fillRect(side ? x + i * 10 : x + w - 8 - i * 10, 24, 7, 5); }
    }
    if (this.wait > 0) text(c, this.wait > 0.5 ? `ROUND ${this.round}` : "FIGHT", W / 2, 54, "#fff3d2", { align: 0.5, dot: 3 });
    else if (this.over) text(c, this.you.hp > 0 ? "ROUND WON" : "ROUND LOST", W / 2, 54, this.you.hp > 0 ? "#8df3ff" : "#ff8a6a", { align: 0.5, dot: 3 });
    else if (this.round === 1 && this.time < 7) text(c, "A: JAB  HOLD B: OPEN UP", W / 2, 40, "#ffffff", { align: 0.5 });
  }
  private back: HTMLCanvasElement | null = null;

  private fighter(c: CanvasRenderingContext2D, f: Fighter, face: 1 | -1) {
    const fox = face > 0, down = f.move === "down", coat = fox ? "#ffc83a" : "#7a5ac8", shade = fox ? "#c88a1c" : "#4f388c", K = "#141a30", fur = fox ? "#e0703a" : "#c8d4e4";
    const x = Math.round(f.x) + (f.move === "stagger" ? -4 * face : 0), hop = Math.abs(Math.sin(f.walk * 2)) * 3 * Math.min(1, Math.abs(f.vx) / 30), y = GROUND - (down ? 0 : hop), fx = (d: number, w: number) => (fox ? x + d : x - d - w);
    const r = (d: number, t: number, w: number, h: number, ink: string) => { c.fillStyle = ink; c.fillRect(Math.round(fx(d, w)), Math.round(t), w, h); };
    c.fillStyle = "rgba(0,0,0,.35)"; c.fillRect(x - 15, GROUND - 1, 30, 3);
    if (down) { r(-20, y - 11, 34, 11, K); r(-19, y - 10, 24, 9, coat); r(5, y - 9, 9, 8, fur); r(8, y - 7, 2, 2, K); for (let i = 0; i < 3; i++) { const a = this.time * 4 + i * 2.1; c.fillStyle = "#ffe27a"; c.fillRect(x + Math.cos(a) * 11, y - 22 + Math.sin(a) * 3, 2, 2); } return; }
    // Boots, a coat that flares at the hem, and a tail.
    if (fox) { r(-21, y - 17, 13, 8, K); r(-20, y - 16, 12, 6, fur); r(-21, y - 16, 4, 6, "#fff3e0"); } else { r(-17, y - 20, 9, 5, K); r(-16, y - 19, 9, 3, "#8a9ab4"); }
    const s = Math.sin(f.walk * 3) * 4 * Math.min(1, Math.abs(f.vx) / 30);
    for (const [d, w] of [[-6 + s, 5], [2 - s, 5]]) { r(d - 1, y - 9, w + 2, 9, K); r(d, y - 8, w, 7, fox ? "#3f9f8a" : "#e0a040"); }
    r(-9, y - 36, 18, 20, K); r(-11, y - 17, 22, 10, K); r(-8, y - 35, 16, 20, coat); r(-10, y - 16, 20, 8, coat); r(-8, y - 35, 4, 26, shade); r(3, y - 30, 2, 2, K); r(3, y - 23, 2, 2, K);
    if (fox) { r(-7, y - 50, 15, 15, K); r(-7, y - 55, 5, 6, K); r(2, y - 55, 5, 6, K); r(-6, y - 49, 13, 13, fur); r(-6, y - 54, 3, 6, fur); r(3, y - 54, 3, 6, fur); r(2, y - 42, 10, 5, K); r(2, y - 41, 9, 3, "#fff3e0"); r(10, y - 42, 2, 2, K); r(3, y - 46, 2, 3, K); }
    else { r(-3, y - 47, 8, 13, K); r(-2, y - 47, 6, 13, fur); r(-5, y - 58, 13, 12, K); r(-4, y - 57, 11, 10, fur); r(-10, y - 58, 8, 3, "#3a4a78"); r(6, y - 53, 14, 4, K); r(6, y - 52, 13, 2, "#f0a83a"); r(2, y - 54, 2, 3, K); }
    // The umbrella: shut for a jab, open for a guard.
    const out = f.move === "wind" ? -7 * Math.min(1, f.t / 0.2) : f.move === "cut" ? 17 * Math.min(1, f.t / 0.08) : f.move === "recover" ? 17 * (1 - Math.min(1, f.t / 0.26)) : 0, hy = y - 27, hx = 8 + out, ink = fox ? "#e0406a" : "#2fa0a8", pale = fox ? "#ffe0e4" : "#d0f4f0";
    r(2, hy - 1, Math.max(6, hx), 5, K); r(2, hy, Math.max(5, hx - 1), 3, coat);
    if (f.guard) {
      const px = x + face * (hx + 9);
      c.fillStyle = K; c.beginPath(); c.ellipse(px, hy, 10, 25, 0, 0, 7); c.fill();
      for (let i = 0; i < 6; i++) { c.fillStyle = i % 2 ? pale : ink; c.fillRect(px - (i === 0 || i === 5 ? 5 : 8), hy - 22 + i * 7.4, i === 0 || i === 5 ? 10 : 16, 7); }
      r(hx + 18, hy - 1, 5, 2, "#e8ecf4");
    } else { const up = f.move === "ready" ? -5 : 0; c.strokeStyle = K; c.lineWidth = 7; c.beginPath(); c.moveTo(x + face * hx, hy + 1); c.lineTo(x + face * (hx + 24), hy + 1 + up); c.stroke(); c.strokeStyle = ink; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = "#e8ecf4"; c.lineWidth = 2; c.beginPath(); c.moveTo(x + face * (hx + 25), hy + 1 + up); c.lineTo(x + face * (hx + 30), hy + 1 + up * 1.2); c.stroke(); }
    if (f.move === "cut") { c.fillStyle = "rgba(255,255,255,.6)"; for (const d of [-6, 0, 6]) r(hx - 8, hy + d, 14, 1, "rgba(255,255,255,.6)"); }
  }
}

function hall() {
  const el = document.createElement("canvas"), c = el.getContext("2d")!, rnd = seeded(27);
  el.width = W; el.height = H;
  const g = c.createLinearGradient(0, 0, 0, 126); g.addColorStop(0, "#1c2a50"); g.addColorStop(1, "#4a6a90");
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = "#dfe8f0"; c.beginPath(); c.arc(252, 40, 15, 0, 7); c.fill();
  // Chimneys and lit windows across the road.
  for (let x = -6; x < W; x += 34) { const h = 34 + rnd() * 46; c.fillStyle = "#22345c"; c.fillRect(x, 126 - h, 31, h); c.fillRect(x + 5, 119 - h, 6, 9); for (let i = 0; i < 6; i++) { c.fillStyle = rnd() < 0.45 ? "#ffcf70" : "#2f4674"; c.fillRect(x + 5 + (i % 3) * 8, 134 - h + Math.floor(i / 3) * 13, 5, 7); } }
  c.fillStyle = "#141a30"; c.fillRect(0, 118, W, 5); for (let x = 8; x < W; x += 24) c.fillRect(x, 118, 3, 14);
  c.fillStyle = "#54607c"; c.fillRect(0, 130, W, 50); c.fillStyle = "#7a88a4"; c.fillRect(0, 130, W, 2);
  for (let j = 0; j < 4; j++) for (let i = -1; i < 14; i++) { c.fillStyle = "#465270"; c.fillRect(i * 26 + (j % 2) * 13, 133 + j * 12, 24, 10); }
  c.fillStyle = "rgba(200,225,250,.35)"; for (const [x, y, w] of [[40, 160, 52], [150, 152, 38], [230, 166, 60]]) c.fillRect(x, y, w, 3);
  return el;
}
