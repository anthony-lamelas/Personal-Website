import { describe, expect, it } from "vitest";
import { FILMS } from "@/data/letterboxd";
import { SPOT, piece } from "../graffiti";
import { spell } from "../marquee";
import { BACKS, FILLS, PAINTS, SPOTS, STAMPS, readMark, rude, tidy, type Stamp } from "../marks";
import { jetHeight } from "../tally";

describe("the painted wall", () => {
  const good = { spot: 4, stamp: "cat", paint: "mint", blend: "violet", fill: "fade", back: "cloud", initials: "AL" } as const;

  it("takes a mark as it is and drops anything extra", () => {
    expect(readMark({ ...good, visitor: "someone" })).toEqual(good);
  });

  it("takes a mark with no initials, and one from before there were patterns", () => {
    expect(readMark({ ...good, initials: "" })).toEqual({ ...good, initials: "" });
    expect(readMark({ spot: 4, stamp: "cat", paint: "mint", initials: "AL" })).toEqual({ ...good, blend: "mint", fill: "plain", back: "none" });
  });

  it.each([
    ["no mark", null], ["a spot off the wall", { ...good, spot: SPOTS }], ["part of a spot", { ...good, spot: 1.5 }], ["a spot before the first", { ...good, spot: -1 }],
    ["a stamp there isn't", { ...good, stamp: "toString" }], ["a colour there isn't", { ...good, paint: "#fff" }],
    ["a second colour there isn't", { ...good, blend: "black" }], ["a pattern there isn't", { ...good, fill: "tartan" }], ["a backdrop there isn't", { ...good, back: 3 }],
    ["initials that aren't text", { ...good, initials: null }], ["too many initials", { ...good, initials: "ABCD" }], ["small letters", { ...good, initials: "al" }], ["rude initials", { ...good, initials: "KKK" }],
  ])("turns down %s", (_, mark) => expect(readMark(mark)).toBeNull());

  it("tidies initials as they're typed", () => {
    expect(tidy("é.l7 zz")).toBe("ELZ");
    expect(rude("ANT")).toBe(false);
  });

  it("draws every stamp on the same grid", () => {
    for (const rows of Object.values(STAMPS)) expect(rows.map((r) => r.length)).toEqual(Array(11).fill(11));
    expect(Object.values(PAINTS).every((p) => /^#[\da-f]{6}$/.test(p))).toBe(true);
  });

  it("keeps the widest initials and every stamp, with their outlines, inside the spot", () => {
    for (const stamp of Object.keys(STAMPS) as Stamp[]) for (const initials of ["", "MWM"]) {
      const dots = piece({ ...good, stamp, back: "none", initials }), solid = (x: number, y: number) => dots[(y * SPOT + x) * 4 + 3] > 0;
      const light = (x: number, y: number) => solid(x, y) && dots[(y * SPOT + x) * 4] + dots[(y * SPOT + x) * 4 + 1] > 80;
      for (let i = 0; i < SPOT; i++) expect([light(0, i), light(SPOT - 1, i), light(i, 0)]).toEqual([false, false, false]);
    }
  });

  it("makes every pattern and backdrop look different, and the same each time", () => {
    const seen = new Set([...FILLS.map((fill) => ({ ...good, fill })), ...BACKS.map((back) => ({ ...good, back }))].map((m) => piece(m).join()));
    expect(seen.size).toBe(FILLS.length + BACKS.length - 1);
    expect(piece(good)).toEqual(piece(good));
  });
});

describe("the cinema", () => {
  it("lists each film once, best first, with stars Letterboxd could give", () => {
    const stars = FILMS.map((f) => f.stars);
    expect(stars).toEqual([...stars].sort((a, b) => b - a));
    expect(stars.every((s) => s >= 0.5 && s <= 5 && Number.isInteger(s * 2))).toBe(true);
    expect(new Set(FILMS.map((f) => f.link)).size).toBe(FILMS.length);
  });

  it("spells a title with the letters they have", () => {
    expect(spell("Amélie & Léon’s “Trip” (2001)")).toBe("AMELIE AND LEONS TRIP 2001");
  });
});

describe("the counting fountain", () => {
  it("rises with every visitor but never reaches the number above it", () => {
    const heights = [0, 1, 10, 100, 1000].map(jetHeight);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
    expect(new Set(heights).size).toBe(5);
    expect(jetHeight(1e9)).toBeLessThan(4);
  });
});
