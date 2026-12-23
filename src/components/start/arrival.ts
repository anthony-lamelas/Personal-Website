import { HAZE, type Sky } from "./visit";

/** Size of the pictures of the city, in their own pixels. */
const ART = { w: 960, h: 540 };
/** Seconds: the shortest time in hyperspace, the longest wait for the pictures, slowing down over the city, and diving into it. */
const JUMP = 1.7, PATIENCE = 6, SLOW = 1.7, DIVE = 0.9;
/** Where the dive heads, as a share of the picture: the landing pad, behind High Street. */
const PAD = { x: 0.53, y: 0.42 };

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const rgb = (r: number, g: number, b: number) => (255 << 24) | (b << 16) | (g << 8) | r;

// Speeders, one character per dot: body, roof, shade, tail light, headlight.
const CARS = [["rbbb", ".ss."], [".kk...", "rbbbbbh", ".sssss."], ["....kkk.....", "..bbkkkbbb..", "rrbbbbbbbbbbh", "rrssssssssss.", "....ss..ss..."]];
const PAINT = ["#d9a23c", "#b04a3c", "#8794a0", "#efe6da", "#4f858c"];
/** Streams of traffic: height, speed, size and spacing, in picture pixels. The last crosses in front of the near towers. */
const LANES = [
  { y: 122, v: 13, car: 0, gap: 52 }, { y: 134, v: -15, car: 0, gap: 64 },
  { y: 158, v: -26, car: 1, gap: 96 }, { y: 176, v: 30, car: 1, gap: 128 }, { y: 352, v: 74, car: 2, gap: 620 },
];

const picture = (src: string) => new Promise<HTMLImageElement | null>((done) => {
  const i = new Image();
  i.onload = () => done(i);
  i.onerror = () => done(null);
  i.src = src;
});

function paintCar(rows: string[], body: string, left: boolean, sky: Sky) {
  const c = document.createElement("canvas"), w = Math.max(...rows.map((r) => r.length)), g = c.getContext("2d");
  c.width = w; c.height = rows.length;
  const ink: Record<string, string> = { b: body, k: "#2c3a48", s: "#3a2a38", r: "#ff6a3c", h: "#fff4d8" };
  rows.forEach((r, y) => [...r].forEach((d, x) => {
    if (!g || !ink[d]) return;
    g.fillStyle = ink[d];
    g.fillRect(left ? w - 1 - x : x, y, 1, 1);
    // After dark the bodies sink into the night and only the lights stand out.
    if (sky === "night" && "bks".includes(d)) { g.fillStyle = "rgb(20 22 70 / 0.6)"; g.fillRect(left ? w - 1 - x : x, y, 1, 1); }
  }));
  return c;
}

/**
 * The way in, seen from the ship: stars stretch out in hyperspace, then the city drops into view and hangs there with its
 * traffic moving. Drawn on one small canvas and scaled up crisp, so it stays light on any computer.
 */
export class Arrival {
  private g: CanvasRenderingContext2D;
  private art: { far: HTMLImageElement | null; near: HTMLImageElement | null } | null = null;
  private stars = Array.from({ length: 260 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random(), v: 0.5 + Math.random(), hue: Math.random() }));
  private cars: { lane: (typeof LANES)[number]; x: number; y: number; img: HTMLCanvasElement }[];
  private raf = 0;
  private last = 0;
  private dt = 0;
  private t = 0;
  /** Seconds since the city came into view, or null while still in hyperspace. */
  private here: number | null = null;
  private dive: { t: number; done: () => void } | null = null;
  private dots: { image: ImageData; px: Uint32Array } | null = null;
  private skipped = false;
  private stop = new AbortController();

  constructor(private canvas: HTMLCanvasElement, private sky: Sky, private how: "fly" | "there" | "still", private arrived: () => void) {
    const g = canvas.getContext("2d");
    if (!g) throw new Error("No canvas");
    this.g = g;
    this.cars = LANES.flatMap((lane) => Array.from({ length: Math.ceil(ART.w / lane.gap) + 1 }, (_, i) => ({
      lane, x: (i + Math.random() * 0.6) * lane.gap, y: Math.round((Math.random() - 0.5) * 9),
      img: paintCar(CARS[lane.car], PAINT[Math.floor(Math.random() * PAINT.length)], lane.v < 0, sky),
    })));
    if (how !== "fly") this.here = SLOW;
    const at = `/images/city/start/${sky}`;
    Promise.all([picture(`${at}-far.webp`), picture(`${at}-near.webp`)]).then(([far, near]) => { this.art = { far, near }; if (how === "still") this.draw(); });
    this.resize();
    window.addEventListener("resize", () => { this.resize(); this.draw(); }, { signal: this.stop.signal });
    if (how === "still") this.draw();
    else this.raf = requestAnimationFrame(this.frame);
  }

  /** Straight to the city, without the rest of the flight. */
  skip() { this.skipped = true; this.arrived(); }

  /** Drops towards the landing pad until the haze fills the view. */
  land(done: () => void) {
    if (this.dive) return;
    if (this.how === "still") { done(); return; }
    this.dive = { t: 0, done };
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.stop.abort();
  }

  private resize() {
    const { innerWidth: W, innerHeight: H } = window, dpr = window.devicePixelRatio || 1;
    // The smallest whole number of screen pixels per dot at which the picture still covers the window.
    const px = Math.max(Math.ceil(Math.max(W / ART.w, H / ART.h) * dpr), 1) / dpr;
    this.canvas.width = Math.ceil(W / px);
    this.canvas.height = Math.ceil(H / px);
    this.canvas.style.width = `${this.canvas.width * px}px`;
    this.canvas.style.height = `${this.canvas.height * px}px`;
    this.dots = null;
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const gap = (now - this.last) / 1000, settled = this.here !== null && this.here > SLOW && !this.dive;
    // Once it has arrived, 30 pictures a second is plenty.
    if (settled && gap < 0.03) return;
    const dt = this.last ? Math.min(gap, 0.05) : 0;
    this.last = now;
    this.t += dt;
    this.dt = dt;
    if (this.here !== null) this.here += dt;
    else if (this.art ? this.skipped || this.t > JUMP : this.t > PATIENCE) { this.here = 0; this.arrived(); }
    if (this.skipped && this.here !== null) this.here = Math.max(this.here, SLOW);
    for (const c of this.cars) {
      const span = Math.ceil(ART.w / c.lane.gap + 1) * c.lane.gap;
      c.x = (((c.x + c.lane.v * dt) % span) + span) % span;
    }
    this.draw();
    if (this.dive && (this.dive.t += dt) > DIVE) {
      cancelAnimationFrame(this.raf);
      this.dive.done();
    }
  };

  private draw() {
    if (this.here === null) this.space();
    else this.city(this.here);
  }

  /** Stars that start as points, then stretch away from the middle. */
  private space() {
    const { width: w, height: h } = this.canvas, { g } = this;
    if (!this.dots) { const image = g.createImageData(w, h); this.dots = { image, px: new Uint32Array(image.data.buffer) }; }
    const { px, image } = this.dots, reach = Math.hypot(w, h) / 2, jump = clamp((this.t - 0.35) / 0.9), rush = jump * jump;
    px.fill(rgb(10 + rush * 8, 8 + rush * 14, 26 + rush * 34));
    for (const s of this.stars) {
      s.r += s.v * this.dt * (0.02 + rush * 1.5) * (0.25 + s.r);
      if (s.r > 1.05) { s.r = Math.random() * 0.25 + 0.02; s.a = Math.random() * Math.PI * 2; }
      const long = rush * (0.08 + s.r * 0.5) * reach, from = s.r * reach, c = Math.cos(s.a), n = Math.sin(s.a);
      for (let i = 0; i <= long; i++) {
        const x = (w / 2 + c * (from + i)) | 0, y = (h / 2 + n * (from + i)) | 0;
        if (x < 0 || y < 0 || x >= w || y >= h) break;
        const lit = clamp(0.35 + s.r * 1.4) * (long ? 0.25 + (0.75 * i) / long : 1);
const dot = s.hue > 0.35 ? rgb(70 + 150 * lit, 110 + 135 * lit, 160 + 95 * lit) : rgb(110 + 145 * lit, 110 + 135 * lit, 150 + 95 * lit);
        px[y * w + x] = dot;
        // Streaks near the edge are closest, so they're twice as thick.
        if (long > 12 && s.r > 0.3 && y + 1 < h && x + 1 < w) px[Math.abs(c) > Math.abs(n) ? (y + 1) * w + x : y * w + x + 1] = dot;
      }
    }
    g.putImageData(image, 0, 0);
  }

  private city(here: number) {
    const { g, canvas: { width: w, height: h } } = this, f = clamp(here / SLOW), away = Math.pow(1 - f, 4);
    const d = clamp((this.dive?.t ?? 0) / DIVE), down = d * d * d;
    g.imageSmoothingEnabled = false;
    g.fillStyle = HAZE[this.sky];
    g.fillRect(0, 0, w, h);
    // Narrow screens show the middle of the picture. Nearer things grow faster, which is what gives it depth.
    const left = Math.round((w - ART.w) / 2), top = Math.round((h - ART.h) / 2);
    const layer = (zoom: number, paint: () => void) => {
      const x = left + ART.w * PAD.x, y = top + ART.h * PAD.y;
      g.setTransform(zoom, 0, 0, zoom, x - x * zoom, y - y * zoom);
      g.translate(left, top);
      paint();
      g.setTransform(1, 0, 0, 1, 0, 0);
    };
    const drive = (front: boolean) => { for (const c of this.cars) if ((c.lane.car === 2) === front) g.drawImage(c.img, Math.round(c.x) - 20, c.lane.y + c.y); };
    layer(1 + away * 0.5 + down * 1.3, () => { if (this.art?.far) g.drawImage(this.art.far, 0, 0); drive(false); });
    layer(1 + away * 2.4 + down * 5, () => { if (this.art?.near) g.drawImage(this.art.near, 0, 0); drive(true); });
    // Coming out of hyperspace, and going down through the haze.
    const glow = clamp(1 - here / 0.5) * 0.9;
    if (glow > 0) { g.fillStyle = `rgb(190 222 255 / ${glow})`; g.fillRect(0, 0, w, h); }
    if (d > 0.35) { g.globalAlpha = clamp((d - 0.35) / 0.6); g.fillStyle = HAZE[this.sky]; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }
  }
}
