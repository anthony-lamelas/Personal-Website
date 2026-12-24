import { describe, expect, it } from "vitest";
import { NO_PAD, type Cabinet, type Pad } from "../cabinet";
import { BrollyBrawl } from "../brollyBrawl";
import { ColdSnap } from "../coldSnap";
import { DEPTH, DeepLantern } from "../deepLantern";

/** Plays a game to the end, with `hands` choosing what to press at each step. */
function play<G extends Cabinet>(g: G, hands: (g: G, n: number) => Partial<Pad>, limit = 240) {
  let was: Pad = NO_PAD, n = 0;
  for (; n < limit * 60 && !g.result; n++) {
    const now = { ...NO_PAD, ...hands(g, n) };
    g.step(1 / 60, { ...now, aHit: now.a && !was.a, bHit: now.b && !was.b });
    was = now;
  }
  return { g, seconds: n / 60 };
}
const wins = (n: number, one: (seed: number) => { g: Cabinet; seconds: number }) => { const all = Array.from({ length: n }, (_, i) => one(i + 1)); return { won: all.filter((r) => r.g.result?.won).length, done: all.every((r) => r.g.result), time: all.map((r) => Math.round(r.seconds)).sort((a, b) => a - b)[n >> 1] }; };
const report = (name: string, r: unknown) => process.env.SHOW && console.log(name, JSON.stringify(r));

describe("Cold Snap", () => {
  it("can be won by steering round the ice and boosting, but not by doing nothing", () => {
    const drive = wins(12, (s) => play(new ColdSnap(s), (g) => {
      const rock = g.rocks.find((r) => !r.arch && r.z > g.z + 4 && r.z < g.z + 70 && Math.abs(r.x - g.x) < 0.34), to = rock ? (rock.x > 0 ? rock.x - 0.5 : rock.x + 0.5) : 0;
      return { x: Math.sign(to - g.x) * Math.min(1, Math.abs(to - g.x) * 6), a: g.heat < 0.8 };
    }));
    const idle = wins(6, (s) => play(new ColdSnap(s), () => ({})));
    report("sled", { drive, idle });
    expect(drive.done && idle.done).toBe(true);
    expect(drive.won).toBeGreaterThan(5);
    expect(idle.won).toBe(0);
  });
});

describe("Deep Lantern", () => {
  it("can be won with a steady hand, but not by doing nothing", () => {
    const dive = wins(12, (s) => play(new DeepLantern(s), (g) => {
      const wall = g.rocks.find((b) => b.z - g.z > 3 && b.z - g.z < 30), boss = g.z > DEPTH;
      const dodge = g.shots.some((b) => !b.mine && b.z < 12 && Math.hypot(b.x + (b.vx * (b.z - 3)) / -b.vz - g.x, b.y + (b.vy * (b.z - 3)) / -b.vz - g.y) < 0.16);
      const x = boss ? (dodge ? g.x + (g.x > 0 ? -1 : 1) : g.fish.x) : wall && wall.x1 - wall.x0 < 1.5 ? (wall.x0 < -0.5 ? 0.5 : -0.5) : g.x, y = boss ? g.fish.y : wall && wall.x1 - wall.x0 > 1.5 ? (wall.y0 ? 0.3 : 0.75) : 0.5;
      return { x: Math.abs(x - g.x) < 0.05 ? 0 : Math.sign(x - g.x), y: Math.abs(y - g.y) < 0.05 ? 0 : -Math.sign(y - g.y), a: true };
    }));
    const idle = wins(6, (s) => play(new DeepLantern(s), () => ({})));
    report("deep", { dive, idle });
    expect(dive.done && idle.done).toBe(true);
    expect(dive.won).toBeGreaterThan(5);
    expect(idle.won).toBe(0);
  });
});

describe("Brolly Brawl", () => {
  it("rewards blocking and hitting back over mashing", () => {
    const smart = wins(20, (s) => play(new BrollyBrawl(s), (g, n) => {
      const gap = g.foe.x - g.you.x, danger = g.foe.move === "wind" || g.foe.move === "cut";
      return { x: gap > 40 ? 1 : 0, b: danger && gap < 48, a: !danger && gap < 42 && (g.foe.move === "stagger" || g.foe.move === "recover") && n % 6 < 3 };
    }));
    const mash = wins(20, (s) => play(new BrollyBrawl(s), (_, n) => ({ x: 1, a: n % 10 < 5 }))), idle = wins(6, (s) => play(new BrollyBrawl(s), () => ({})));
    report("duel", { smart, mash, idle });
    expect(smart.done && mash.done && idle.done).toBe(true);
    expect(smart.won).toBeGreaterThan(12);
    expect(mash.won).toBeLessThan(smart.won);
    expect(idle.won).toBe(0);
  });
});
