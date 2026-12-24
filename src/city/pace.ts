/** How much to draw. Each step down is one that's hard to notice but saves real work. */
export const LEVELS = [
  { shadows: 1, crowd: [44, 115] },
  { shadows: 2, crowd: [40, 70] },
  { shadows: 3, crowd: [34, 48] },
  { shadows: 0, crowd: [30, 38] },
] as const;
/** Frames slower than SLOW ask for less; only ones quicker than QUICK, for PATIENCE counts in a row, ask for more again. */
const SLOW = 1 / 42, QUICK = 1 / 55, WINDOW = 45, PATIENCE = 8, LAST = LEVELS.length - 1;

/**
 * Watches how long frames take and eases off on slower computers, a step at a time for as long as frames are
 * slow, and back up again once they've been quick for a while. Frames often come in whole multiples of the
 * screen's own pace, so one step may show nothing: only if every step together makes no difference is the limit
 * taken to be something else, such as a screen that only runs at 30, and everything goes back on.
 */
export class Pace {
  level = 0;
  private times: number[] = [];
  /** How slow frames were with everything on when easing off began, or 0 when it began part of the way down. */
  private first = 0;
  /** A frame time that easing off did nothing for. Frames no slower than this are left alone. */
  private limit = 0;
  /** Quick counts in a row, how many it takes to try a step up, and whether one is being tried. */
  private calm = 0;
  private patience = PATIENCE;
  private trying = false;

  /** Call once a frame with the real time since the last one, in seconds. */
  tick(real: number) {
    // Long gaps mean the tab was in the background.
    if (real > 0.25) return;
    this.times.push(real);
    if (this.times.length < WINDOW) return;
    const now = this.times.sort((a, b) => a - b)[Math.floor(WINDOW / 2)], trying = this.trying;
    this.times = [];
    this.trying = false;
    if (now < SLOW) {
      this.first = this.limit = 0;
      if (trying) this.patience = PATIENCE;
      this.calm = this.level && now < QUICK ? this.calm + 1 : 0;
      if (this.calm >= this.patience) { this.level--; this.calm = 0; this.trying = true; }
      return;
    }
    this.calm = 0;
    // A step up that was too much is taken back, and the next try waits twice as long.
    if (trying) { this.level++; this.patience = Math.min(64, this.patience * 2); return; }
    if (this.limit && now < this.limit * 1.12) return;
    this.limit = 0;
    if (this.level < LAST) { if (!this.level) this.first = now; this.level++; return; }
    if (this.first && now > this.first * 0.94) { this.limit = now; this.level = 0; }
    this.first = 0;
  }
}
