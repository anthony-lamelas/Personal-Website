import * as THREE from "three";

// Every colour that depends on the time of day lives here, and nothing is painted into models or
// textures. The city blends between these through the day.
export type Lighting = {
  sun: number; sunPower: number; sunFrom: [number, number, number];
  sky: number; bounce: number; ambientPower: number;
  hazeNear: number; hazeFar: number; glare: number;
  /** The open sky in the lower view, at the horizon and overhead. */
  skyLow: number; skyHigh: number;
  lamps: number; stars: number;
  /** Colour of rain and snow in the air. */
  air: number;
};

const SUNSET: Lighting = {
  sun: 0xffd0a0, sunPower: 3, sunFrom: [0.85, 0.66, -0.42],
  sky: 0xb3a2d0, bounce: 0x9c8488, ambientPower: 1.75,
  hazeNear: 0xc8705f, hazeFar: 0xb98ab8, glare: 0xff9a55,
  skyLow: 0xf6a272, skyHigh: 0x7b5f9e,
  lamps: 1, stars: 0, air: 0xe9e2f2,
};
const NIGHT: Lighting = {
  sun: 0x9db8ff, sunPower: 1.05, sunFrom: [0.3, 0.95, 0.62],
  sky: 0x6674c4, bounce: 0x3c3a66, ambientPower: 1.15,
  hazeNear: 0x3a3570, hazeFar: 0x20285a, glare: 0x4a5cb8,
  skyLow: 0x3b3f7c, skyHigh: 0x12153a,
  lamps: 1, stars: 1, air: 0xb9c4ec,
};
const NOON: Lighting = {
  sun: 0xfff3dc, sunPower: 3.5, sunFrom: [0.6, 1.25, 0.42],
  sky: 0xc4d8f4, bounce: 0xb5a294, ambientPower: 2,
  hazeNear: 0x9cc4d6, hazeFar: 0xc2deec, glare: 0xfff0cf,
  skyLow: 0xc9e4ee, skyHigh: 0x5f9fd6,
  lamps: 0.12, stars: 0, air: 0xffffff,
};
const SUNRISE: Lighting = {
  sun: 0xffc3a8, sunPower: 2.7, sunFrom: [-0.42, 0.62, 0.85],
  sky: 0xb0aedb, bounce: 0x9a8590, ambientPower: 1.7,
  hazeNear: 0xd98f94, hazeFar: 0xb9a3d2, glare: 0xffb08c,
  skyLow: 0xffc0a4, skyHigh: 0x7f8fce,
  lamps: 0.75, stars: 0, air: 0xf0e8f4,
};
const DUSK: Lighting = {
  sun: 0xe09aa8, sunPower: 0, sunFrom: SUNSET.sunFrom,
  sky: 0x8a80cc, bounce: 0x5f5078, ambientPower: 1.6,
  hazeNear: 0x7d4a7c, hazeFar: 0x5a4a8e, glare: 0xb0628c,
  skyLow: 0x9a628e, skyHigh: 0x363568,
  lamps: 1, stars: 0.5, air: 0xcfc8ea,
};

/** Level 718, where the only daylight is whatever finds its way down. Neon does the rest. */
export const DEEP: Lighting = {
  sun: 0xd0c8a0, sunPower: 1.25, sunFrom: [0.35, 0.95, 0.5],
  sky: 0x7d8a7c, bounce: 0x6a5238, ambientPower: 1.45,
  hazeNear: 0x2e2c1c, hazeFar: 0x0b0f0d, glare: 0x6a5a2a,
  skyLow: 0x1a1e16, skyHigh: 0x070a09,
  lamps: 1, stars: 0, air: 0xa8b0a0,
};

/** The Outlander Club, which has never seen daylight. Its lamps are red on one side and purple on the other. */
export const CLUB: Lighting = {
  sun: 0xffd8c8, sunPower: 1.1, sunFrom: [0.35, 0.95, 0.4],
  sky: 0x9a7a9a, bounce: 0x6a4a5a, ambientPower: 1.7,
  hazeNear: 0x1a0f1c, hazeFar: 0x0a060c, glare: 0x5a2a3a,
  skyLow: 0x140a16, skyHigh: 0x060408,
  lamps: 1, stars: 0, air: 0xffffff,
};

/** The day in order. Sun and moon swap places at the two moments when neither gives any light. */
const DAY: [hour: number, l: Lighting][] = [
  [0, NIGHT], [4.4, NIGHT],
  [5.3, { ...DUSK, sunFrom: NIGHT.sunFrom }], [5.35, { ...DUSK, sunFrom: SUNRISE.sunFrom }],
  [6.6, SUNRISE],
  [9, { ...NOON, sun: 0xffe9cc, sunPower: 3.3, sunFrom: [-0.05, 0.95, 0.9] }],
  [12.5, NOON],
  [15.8, { ...NOON, sun: 0xffe6c0, sunPower: 3.3, sunFrom: [0.95, 0.95, 0.05], lamps: 0.2 }],
  [18, SUNSET],
  [19.4, DUSK], [19.45, { ...DUSK, sunFrom: NIGHT.sunFrom }],
  [20.8, NIGHT], [24, NIGHT],
];

const WHITE = new THREE.Color(1, 1, 1);
const TINTS = ["sun", "sky", "bounce", "hazeNear", "hazeFar", "glare", "skyLow", "skyHigh", "air"] as const;
type Tint = (typeof TINTS)[number];

/** Any number of hours as a time from 0 up to 24. */
export const wrapHour = (h: number) => ((h % 24) + 24) % 24;

/** The shorter way round the clock from one time to another, in hours. */
export const hoursTo = (from: number, to: number) => wrapHour(to - from + 12) - 12;

/** The time where the visitor is, to the minute. */
export const hourNow = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

const step = (hour: number, l: Lighting) => ({
  hour, l, from: new THREE.Vector3(...l.sunFrom).normalize(),
  tint: Object.fromEntries(TINTS.map((t) => [t, new THREE.Color(l[t])])) as Record<Tint, THREE.Color>,
});
const STEPS = DAY.map(([hour, l]) => step(hour, l));

/** The settings either side of a time, and how far it is between them. */
function around(hour: number) {
  const h = wrapHour(hour), i = STEPS.findIndex((s) => s.hour > h), a = STEPS[i - 1], b = STEPS[i];
  return { a, b, f: (h - a.hour) / (b.hour - a.hour) };
}

/** Which way the sun is at a time, or the moon at night. */
export function sunAt(hour: number, to = new THREE.Vector3()) {
  const { a, b, f } = around(hour);
  return to.lerpVectors(a.from, b.from, f).normalize();
}

/** The colour of the sky at a time, for drawing the dial. */
export function skyColor(hour: number) {
  const { a, b, f } = around(hour), sky = (s: typeof a) => s.tint.skyLow.clone().lerp(s.tint.skyHigh, 0.35);
  return sky(a).lerp(sky(b), f);
}

/** Lamps that stay on all day, for fires and signs people need to read. */
export const ALWAYS = { value: 1 };
/** Glints on water, which take the colour of the light. */
export const sparkle = { value: new THREE.Color() };

type Step = ReturnType<typeof step>;

export class CityLights {
  sun = new THREE.DirectionalLight();
  ambient = new THREE.HemisphereLight();
  haze = { near: new THREE.Color(), far: new THREE.Color(), glare: new THREE.Color(), low: new THREE.Color(), high: new THREE.Color() };
  /** Lamp glow, shared by every glowing material. */
  lamps = { value: 1 };
  /** How clearly the stars show. */
  stars = { value: 0 };
  air = { value: new THREE.Color() };
  /** Which way the sun is, or the moon at night. */
  from = new THREE.Vector3();
  private right = new THREE.Vector3();
  private up = new THREE.Vector3();
  private half = 27;
  private size = 2048;

  constructor(scene: THREE.Scene, hour: number | Lighting) {
    const s = this.sun.shadow;
    this.sun.castShadow = true;
    s.mapSize.set(this.size, this.size);
    Object.assign(s.camera, { near: 1, far: 130 });
    this.reach(this.half);
    s.bias = -0.0006;
    scene.add(this.sun, this.sun.target, this.ambient);
    if (typeof hour === "number") this.apply(hour);
    else { const one = step(0, hour); this.set(one, one, 0); }
  }

  /** Lights the city for a time of day. */
  apply(hour: number) {
    const { a, b, f } = around(hour);
    this.set(a, b, f);
  }

  /** Lights the place in one fixed way. */
  settle(l: Lighting) { const one = step(0, l); this.set(one, one, 0); }

  /** How much daylight there is, from 0 at night to 1 at noon. */
  get day() { return this.moon ? 0 : THREE.MathUtils.clamp(this.sun.intensity / 3.2, 0, 1); }
  private moon = false;

  private set(a: Step, b: Step, f: number) {
    this.moon = a.from.equals(STEPS[0].from);
    const num = (k: "sunPower" | "ambientPower" | "lamps" | "stars") => a.l[k] + (b.l[k] - a.l[k]) * f;
    const tint = (to: THREE.Color, k: Tint) => to.lerpColors(a.tint[k], b.tint[k], f);
    tint(this.sun.color, "sun");
    this.sun.intensity = num("sunPower");
    this.from.lerpVectors(a.from, b.from, f).normalize();
    this.right.set(0, 1, 0).cross(this.from).normalize();
    this.up.crossVectors(this.from, this.right);
    tint(this.ambient.color, "sky");
    tint(this.ambient.groundColor, "bounce");
    this.ambient.intensity = num("ambientPower");
    tint(this.haze.near, "hazeNear");
    tint(this.haze.far, "hazeFar");
    tint(this.haze.glare, "glare");
    tint(this.haze.low, "skyLow");
    tint(this.haze.high, "skyHigh");
    sparkle.value.copy(this.haze.glare).lerp(WHITE, 0.4);
    this.stars.value = num("stars");
    this.lamps.value = num("lamps");
    tint(this.air.value, "air");
  }

  /** How far from the middle of the view shadows are drawn. */
  reach(half: number) {
    this.half = half;
    Object.assign(this.sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.steady();
  }

  /** How finely shadows are drawn: the width of their picture, or 0 for none. A slower computer gets a smaller one. */
  detail(size: number) {
    // With none, the sun still counts as throwing them. Saying it doesn't would have every material in the city
    // made again on the spot: a long pause, on just the computers this is meant to spare.
    this.sun.shadow.intensity = size ? 1 : 0;
    if (!size || size === this.size) return;
    this.size = size;
    const s = this.sun.shadow;
    s.mapSize.set(size, size);
    // The old picture is dropped, and a new one is made the next time shadows are drawn.
    s.map?.dispose();
    s.map = null;
    this.steady();
  }

  /** Coarser shadows are held a little further off the surfaces they fall on, or those would shade themselves in stripes. */
  private steady() {
    this.sun.shadow.normalBias = Math.max(0.07, ((2 * this.half) / this.size) * 1.7);
  }

  /** Moves the shadow area with the camera in whole shadow pixels, so edges don't shimmer. */
  follow(p: THREE.Vector3) {
    const step = (2 * this.half) / this.size;
    const a = Math.round(p.dot(this.right) / step) * step;
    const b = Math.round(p.dot(this.up) / step) * step;
    this.sun.target.position.set(0, 0, 0)
      .addScaledVector(this.right, a).addScaledVector(this.up, b).addScaledVector(this.from, p.dot(this.from));
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.from, 65);
  }
}
