/** How much to draw. Each step down is one that's hard to notice but saves real work. */
export const LEVELS = [
  { shadows: 1, crowd: [44, 115] },
  { shadows: 2, crowd: [40, 70] },
  { shadows: 3, crowd: [34, 48] },
  { shadows: 0, crowd: [30, 38] },
] as const;
const SLOW = 1 / 42, WINDOW = 45;

/**
 * Watches how long frames take and eases off on slower computers. A step that doesn't make frames any
 * quicker is taken back, since the limit is then something else, such as a screen that only runs at 30.
 */
export class Pace {
  level = 0;
  private times: number[] = [];
  private before = 0;
  private settled = false;

  /** Call once a frame with the real time since the last one, in seconds. */
  tick(real: number) {
    // Long gaps mean the tab was in the background.
    if (this.settled || real > 0.25) return;
    this.times.push(real);
    if (this.times.length < WINDOW) return;
    const now = this.times.sort((a, b) => a - b)[Math.floor(WINDOW / 2)];
    this.times = [];
    if (this.before && now > this.before * 0.94) { this.level--; this.settled = true; return; }
    this.before = 0;
    if (now < SLOW) return;
    if (this.level === LEVELS.length - 1) { this.settled = true; return; }
    this.before = now;
    this.level++;
  }
}
