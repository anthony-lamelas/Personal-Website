import { describe, expect, it } from "vitest";
import { FILMS } from "@/data/letterboxd";
import { dotsWide } from "../letters";
import { SPOT } from "../graffiti";
import { spell } from "../marquee";
import { PAINTS, SPOTS, STAMPS, readMark, rude, tidy } from "../marks";
import { jetHeight } from "../tally";

describe("the painted wall", () => {
  const good = { spot: 4, stamp: "cat", paint: "mint", initials: "AL" };

  it("takes a mark as it is and drops anything extra", () => {
    expect(readMark({ ...good, visitor: "someone" })).toEqual(good);
  });

  it.each([
    ["no mark", null], ["a spot off the wall", { ...good, spot: SPOTS }], ["part of a spot", { ...good, spot: 1.5 }], ["a spot before the first", { ...good, spot: -1 }],
    ["a stamp there isn't", { ...good, stamp: "toString" }], ["a colour there isn't", { ...good, paint: "#fff" }],
    ["no initials", { ...good, initials: "" }], ["too many initials", { ...good, initials: "ABCD" }], ["small letters", { ...good, initials: "al" }], ["rude initials", { ...good, initials: "KKK" }],
  ])("turns down %s", (_, mark) => expect(readMark(mark)).toBeNull());

  it("tidies initials as they're typed", () => {
    expect(tidy("é.l7 zz")).toBe("ELZ");
    expect(rude("ANT")).toBe(false);
  });

  it("draws every stamp on the same grid, with room for the widest initials", () => {
    for (const rows of Object.values(STAMPS)) expect(rows.map((r) => r.length)).toEqual(Array(11).fill(11));
    expect(Object.values(PAINTS).every((p) => /^#[\da-f]{6}$/.test(p))).toBe(true);
    expect(dotsWide("MWM")).toBeLessThanOrEqual(SPOT.w);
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
