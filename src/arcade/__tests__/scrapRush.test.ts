import { describe, expect, it } from "vitest";
import { NO_PAD } from "../cabinet";
import { DECKS, NEXT, ScrapRush } from "../scrapRush";

describe("Scrap Rush", () => {
  it("has a way between every pair of decks", () => {
    expect(DECKS.flatMap((_, to) => DECKS.map((_, from) => NEXT[to][from])).includes(-1)).toBe(false);
  });

  it("always finishes, and is fair to both crews", () => {
    const games = Array.from({ length: 60 }, (_, i) => { const g = new ScrapRush("none", i + 1); while (!g.result && g.time < 200) g.step(1 / 60, NO_PAD); return g; });
    const times = games.map((g) => Math.round(g.time)).sort((a, b) => a - b), copper = games.filter((g) => g.result?.won).length;
    if (process.env.SHOW) console.log(JSON.stringify({ copper, shortest: times[0], middle: times[30], longest: times[59], loads: games.slice(0, 8).map((g) => g.load) }));
    expect(games.every((g) => g.result)).toBe(true);
    expect(copper).toBeGreaterThan(18);
    expect(copper).toBeLessThan(42);
  });

  it("gives a dead heat to the player's crew", () => {
    const g = new ScrapRush("hauler", 3);
    g.bots = [];
    g.load = [16, 16];
    while (!g.result && g.time < 10) g.step(1 / 60, NO_PAD);
    expect(g.result).toMatchObject({ won: true, title: "Copper crew lifts off", line: "16 cells to 16" });
  });

  it("lets a robot pick up a cell and load it", () => {
    const g = new ScrapRush("hauler", 3), you = g.you!;
    g.bots = [you];
    g.cells = [{ x: 60, y: 160, vx: 0, vy: 0 }];
    Object.assign(you, { x: 60 });
    g.step(1 / 60, NO_PAD);
    expect(you.carry).toBe(1);
    for (let i = 0; i < 80; i++) g.step(1 / 60, { ...NO_PAD, x: you.x > 18 ? -1 : 0 });
    expect(g.load[0]).toBe(1);
  });

  it("makes a shoved rival spill what it was carrying", () => {
    const g = new ScrapRush("skimmer", 3), you = g.you!, foe = g.bots.find((b) => b.team === 1)!;
    g.bots = [you, foe];
    g.cells = [];
    Object.assign(you, { x: 150, face: 1, wait: 0 });
    Object.assign(foe, { x: 166, y: you.y, carry: 1, wait: 5 });
    g.step(1 / 60, { ...NO_PAD, b: true, bHit: true });
    for (let i = 0; i < 6; i++) g.step(1 / 60, NO_PAD);
    expect(foe.carry).toBe(0);
    expect(foe.stun).toBeGreaterThan(0);
  });
});
