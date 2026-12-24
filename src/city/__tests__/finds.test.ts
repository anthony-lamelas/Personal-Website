import { beforeEach, describe, expect, it } from "vitest";
import { savedFinds, saveFinds } from "../finds";
import { EGGS } from "../layout";

describe("easter eggs", () => {
  beforeEach(() => localStorage.clear());

  it("hides the eight that were asked for", () => {
    expect(EGGS.map((e) => e.id).sort()).toEqual(["belen", "box", "cinema", "dragon", "heat", "merry", "packers", "yoda"]);
  });

  it("gives the camera something close by to glide over to for each", () => {
    for (const { id, shot, spot } of EGGS) {
      expect(shot, id).toBeDefined();
      expect(Math.hypot(shot!.x - spot.x, shot!.z - spot.z), id).toBeLessThan(16);
    }
  });

  it("remembers what was found", () => {
    expect(savedFinds()).toEqual([]);
    saveFinds(["yoda", "box"]);
    expect(savedFinds().sort()).toEqual(["box", "yoda"]);
  });

  it("ignores anything it doesn't know", () => {
    localStorage.setItem("city-easter-eggs", '["yoda","nope"]');
    expect(savedFinds()).toEqual(["yoda"]);
    localStorage.setItem("city-easter-eggs", "{broken");
    expect(savedFinds()).toEqual([]);
  });
});
