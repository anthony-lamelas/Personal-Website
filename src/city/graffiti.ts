import * as THREE from "three";
import { HOUSES } from "./layout";
import { runs } from "./letters";
import { ALWAYS } from "./lighting";
import { PAINTS, STAMPS, WALL, type Mark } from "./marks";
import { canvasTexture, glow, seeded } from "./toon";

/** Dots along each side of a spot on the wall. */
export const SPOT = 32;
type Color = readonly [number, number, number];
const hex = (h: string): Color => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as unknown as Color;
const mix = (a: Color, b: Color, t: number): Color => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const DARK = hex("#1b111f"), WHITE = hex("#fffaf0"), PRIMER = hex("#43364a");

/** Which dots of a spot something covers. */
type Shape = { has: (x: number, y: number) => boolean; top: number; bottom: number };
function shape(dots: Iterable<readonly [number, number]>): Shape {
  const on = new Set<number>();
  let top = SPOT, bottom = 0;
  for (const [x, y] of dots) { on.add(y * SPOT + x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
  return { has: (x, y) => x >= 0 && x < SPOT && y >= 0 && y < SPOT && on.has(y * SPOT + x), top, bottom };
}

/** A stamp at twice the size, with its slopes smoothed. */
function* stampDots(rows: string[], left: number, top: number) {
  const at = (x: number, y: number) => rows[y]?.[x] === "x";
  for (let y = 0; y < 11; y++) for (let x = 0; x < 11; x++) {
    const me = at(x, y), n = at(x, y - 1), s = at(x, y + 1), w = at(x - 1, y), e = at(x + 1, y), edge = n !== s && w !== e;
    const four = [edge && w === n ? w : me, edge && n === e ? e : me, edge && w === s ? w : me, edge && s === e ? e : me];
    for (let i = 0; i < 4; i++) if (four[i]) yield [left + x * 2 + (i & 1), top + y * 2 + (i >> 1)] as const;
  }
}

// Fat letters: each column and row of the plain ones is stretched by these amounts.
const ACROSS = [0, 2, 3, 5, 6, 8], DOWN = [0, 2, 3, 4, 6, 7, 8, 10];
function* letterDots(text: string, top: number) {
  const left = (SPOT - (text.length * 9 - 1)) >> 1;
  for (const [cx, cy, l] of runs(text)) {
    const n = Math.floor(cx / 6), c = cx % 6, hop = text.length > 1 ? n % 2 : 0;
    for (let x = ACROSS[c]; x < ACROSS[c + l]; x++) for (let y = DOWN[cy]; y < DOWN[cy + 1]; y++) yield [left + n * 9 + x, top + y - hop] as const;
  }
}

const GRAIN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** One mark as the colours of its dots: whatever is sprayed behind it, then the stamp, then the initials over its foot, all with a dark outline and a few drips. */
export function piece({ stamp, paint, blend, fill, back, initials }: Omit<Mark, "spot">) {
  const out = new Uint8ClampedArray(SPOT * SPOT * 4), a = hex(PAINTS[paint]), b = hex(PAINTS[blend]);
  const rnd = seeded([...`${stamp}${back}${initials}`].reduce((n, l) => n * 31 + l.charCodeAt(0), 7) | 0);
  const put = (x: number, y: number, c: Color) => { if (x >= 0 && x < SPOT && y >= 0 && y < SPOT) out.set([...c, 255], (y * SPOT + x) * 4); };
  const all = (each: (x: number, y: number) => void) => { for (let y = 0; y < SPOT; y++) for (let x = 0; x < SPOT; x++) each(x, y); };
  const near = (s: Shape, x: number, y: number, r: number) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1 && s.has(x + i, y + j)) return true; return false; };

  const body = shape(stampDots(STAMPS[stamp], 5, initials ? 1 : 4)), name = initials ? shape(letterDots(initials, 19)) : null;
  const layers = name ? [body, name] : [body], any = (x: number, y: number, r: number) => layers.some((s) => near(s, x, y, r));

  const soft = mix(b, PRIMER, 0.35), rim = mix(b, PRIMER, 0.68), cy = 15;
  if (back === "sticker") all((x, y) => { if (any(x, y, 2)) put(x, y, paint === blend ? WHITE : b); });
  if (back === "glow") all((x, y) => { const r = [1, 2, 3, 4, 5].find((n) => any(x, y, n)); if (r && rnd() < 1.25 - r * 0.21) put(x, y, r < 3 ? b : soft); });
  if (back === "cloud" || back === "splat" || back === "burst") {
    const lumps = Array.from({ length: 24 }, () => rnd());
    /** How far the backdrop reaches in one direction. */
    const reach = (turn: number) => {
      const t = ((turn / (Math.PI * 2)) + 1) % 1;
      if (back === "burst") return 9.5 + 6.5 * Math.abs(((t * 10) % 1) * 2 - 1);
      if (back === "cloud") return 11 + 4.6 * Math.sqrt(1 - (((t * 7) % 1) * 2 - 1) ** 2);
      const i = Math.floor(t * 12), f = t * 12 - i, bump = Math.sin(f * Math.PI);
      return 9.5 + bump * bump * (i % 2 ? 1.5 : 4 + lumps[i] * 3);
    };
    all((x, y) => { const d = Math.hypot(x - 15.5, y - cy) - reach(Math.atan2(y - cy, x - 15.5)); if (d < 0) put(x, y, d > -1.3 ? (back === "splat" ? soft : rim) : soft); });
    if (back === "splat") for (let i = 0; i < 9; i++) { const turn = rnd() * 6.3, d = 14 + rnd() * 3, x = Math.round(15.5 + Math.cos(turn) * d), y = Math.round(cy + Math.sin(turn) * d); put(x, y, soft); if (i % 2) { put(x + 1, y, soft); put(x, y + 1, soft); put(x + 1, y + 1, soft); } }
  }

  layers.forEach((s, n) => {
    // The initials swap the two colours round, so they stand out from the stamp.
    const [one, two] = n ? [b, a] : [a, b], tall = s.bottom - s.top + 1;
    const ink = (x: number, y: number): Color => {
      const t = (y - s.top) / tall, grain = (GRAIN[(y % 4) * 4 + (x % 4)] + 0.5) / 16;
      switch (fill) {
        case "plain": return one;
        case "fade": return mix(one, two, Math.min(1, Math.floor(t * 5 + grain - 0.3) / 4));
        case "stripes": return (x + y) % 8 < 4 ? one : two;
        case "dots": return (x + (y & 4 ? 2 : 0)) % 4 < 2 && y % 4 < 2 ? two : one;
        case "chrome": return t < 0.5 ? mix(WHITE, one, Math.floor(t * 8 + grain) / 4) : t < 0.6 ? mix(two, DARK, 0.55) : mix(two, WHITE, Math.floor((t - 0.6) * 8 + grain) / 5);
      }
    };
    all((x, y) => { if (!s.has(x, y) && near(s, x, y, 1)) put(x, y, DARK); });
    all((x, y) => {
      if (!s.has(x, y)) return;
      const c = ink(x, y);
      put(x, y, !s.has(x, y - 1) ? mix(c, WHITE, 0.5) : !s.has(x, y + 1) || !s.has(x + 1, y) ? mix(c, DARK, 0.25) : c);
    });
    if (n < layers.length - 1) return;
    for (let i = 0; i < 3; i++) {
      const x = 7 + Math.floor(rnd() * 18), long = 1 + Math.floor(rnd() * 4);
      let foot = SPOT - 1;
      while (foot > 0 && !s.has(x, foot)) foot--;
      if (foot < s.bottom - 5) continue;
      for (let y = foot + 1; y <= foot + long + 1; y++) put(x, y, mix(ink(x, foot), DARK, 0.12));
    }
  });
  return out;
}

const drawn = new Map<string, HTMLCanvasElement>();
/** A mark as a small picture, kept so that it's only worked out once. */
export function markPicture({ stamp, paint, blend, fill, back, initials }: Omit<Mark, "spot">) {
  const key = [stamp, paint, blend, fill, back, initials].join();
  let el = drawn.get(key);
  if (!el) {
    if (drawn.size > 400) drawn.clear();
    el = document.createElement("canvas");
    el.width = el.height = SPOT;
    const c = el.getContext("2d")!, data = c.createImageData(SPOT, SPOT);
    data.data.set(piece({ stamp, paint, blend, fill, back, initials }));
    c.putImageData(data, 0, 0);
    drawn.set(key, el);
  }
  return el;
}

/** The whole wall: marks on old painted brick. */
export function drawWall(c: CanvasRenderingContext2D, marks: Mark[], dot: number) {
  const rnd = seeded(83), W = WALL.cols * SPOT, H = WALL.rows * SPOT;
  c.imageSmoothingEnabled = false;
  c.fillStyle = "#392d40";
  c.fillRect(0, 0, W * dot, H * dot);
  for (let j = 0; j * 8 < H; j++) for (let i = -1; i * 16 < W; i++) {
    c.fillStyle = ["#43364a", "#46394e", "#403347", "#4a3c51"][Math.floor(rnd() * 4)];
    c.fillRect((i * 16 + (j % 2) * 8) * dot, j * 8 * dot, 15 * dot, 7 * dot);
  }
  for (const m of marks) c.drawImage(markPicture(m), (m.spot % WALL.cols) * SPOT * dot, Math.floor(m.spot / WALL.cols) * SPOT * dot, SPOT * dot, SPOT * dot);
}

/** The wall itself, on the side of the old quarter that faces the alley. */
export function graffiti(scene: THREE.Scene) {
  const { x1, z0, z1 } = HOUSES[2], wide = 8.5, high = (wide * WALL.rows) / WALL.cols, dot = 2;
  const map = canvasTexture(WALL.cols * SPOT * dot, WALL.rows * SPOT * dot, (c) => drawWall(c, [], dot));
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(wide, high).rotateY(Math.PI / 2), glow(ALWAYS, 0xe9e2ea, { map }));
  mesh.position.set(x1 + 0.03, 0.35 + high / 2, (z0 + z1) / 2);
  scene.add(mesh);
  return (marks: Mark[]) => {
    drawWall((map.image as HTMLCanvasElement).getContext("2d")!, marks, dot);
    map.needsUpdate = true;
  };
}
