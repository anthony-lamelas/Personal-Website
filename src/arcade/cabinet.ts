import { dotsWide, drawLetters } from "@/city/letters";

/** Every cabinet draws on a screen this many pixels across and down. */
export const W = 320, H = 180;

/** The stick and two buttons. `aHit` and `bHit` are only true on the step the button goes down. */
export type Pad = { x: number; y: number; a: boolean; b: boolean; aHit: boolean; bHit: boolean };
export const NO_PAD: Pad = { x: 0, y: 0, a: false, b: false, aHit: false, bHit: false };

export type Result = { won: boolean; title: string; line: string; score: number };
export interface Cabinet {
  /** Moves the game on by `dt` seconds. */
  step(dt: number, pad: Pad): void;
  draw(c: CanvasRenderingContext2D): void;
  /** Set once the game is over. */
  result: Result | null;
}

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** Block capitals with a dark edge. `x` is the left, middle or right of the line. */
export function text(c: CanvasRenderingContext2D, s: string, x: number, y: number, color: string, { dot = 1, align = 0, edge = "#120b18" }: { dot?: number; align?: 0 | 0.5 | 1; edge?: string | null } = {}) {
  const at = Math.round(x - dotsWide(s) * dot * align), t = Math.round(y);
  if (edge) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) drawLetters(c, s, at + dx, t + dy, dot, edge);
  drawLetters(c, s, at, t, dot, color);
}

/** A picture typed out in characters, one per pixel, each looked up in `inks`. Spaces and dots are see-through. */
export function sprite(c: CanvasRenderingContext2D, rows: string[], x: number, y: number, inks: Record<string, string>, flip = false) {
  const left = Math.round(x), top = Math.round(y);
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j];
    for (let i = 0; i < row.length; i++) {
      const ink = inks[row[i]];
      if (!ink) continue;
      let n = 1;
      while (row[i + n] === row[i]) n++;
      c.fillStyle = ink;
      c.fillRect(flip ? left + row.length - i - n : left + i, top + j, n, 1);
      i += n - 1;
    }
  }
}
