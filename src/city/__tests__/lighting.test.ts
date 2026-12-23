import { Color, Scene } from "three";
import { describe, expect, it } from "vitest";
import { CityLights, hoursTo, skyColor, wrapHour } from "../lighting";

describe("time of day", () => {
  it("goes the short way round the clock", () => {
    expect(hoursTo(23, 1)).toBeCloseTo(2);
    expect(hoursTo(1, 23)).toBeCloseTo(-2);
    expect(hoursTo(9, 15)).toBeCloseTo(6);
    expect(wrapHour(-0.5)).toBeCloseTo(23.5);
    expect(wrapHour(24)).toBe(0);
  });

  it("keeps the lamps off by day and on after dark", () => {
    const l = new CityLights(new Scene(), 12.5);
    expect(l.lamps.value).toBeLessThan(0.2);
    expect(l.stars.value).toBe(0);
    l.apply(23);
    expect(l.lamps.value).toBe(1);
    expect(l.stars.value).toBe(1);
  });

  it("never jumps, all the way round", () => {
    const l = new CityLights(new Scene(), 0), step = 1 / 60;
    let sky = skyColor(0), power = l.sun.intensity, from = l.from.clone();
    for (let h = step; h <= 24 + step; h += step) {
      l.apply(h);
      const next = skyColor(h), gap = (a: Color, b: Color) => Math.max(Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b));
      expect(gap(sky, next)).toBeLessThan(0.03);
      expect(Math.abs(l.sun.intensity - power)).toBeLessThan(0.08);
      // The sun and moon may only swap places while neither is lighting anything.
      if (Math.max(l.sun.intensity, power) > 0.08) expect(from.distanceTo(l.from)).toBeLessThan(0.05);
      expect(l.from.length()).toBeCloseTo(1);
      sky = next; power = l.sun.intensity; from = l.from.clone();
    }
  });
});
