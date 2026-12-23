import * as THREE from "three";

// Every colour that depends on the time of day lives here, and nothing is painted into models or
// textures. A time dial can later blend between several of these.
export type Lighting = {
  sun: number; sunPower: number; sunFrom: [number, number, number];
  sky: number; bounce: number; ambientPower: number;
  hazeNear: number; hazeFar: number; glare: number;
  /** The open sky in the lower view, at the horizon and overhead. */
  skyLow: number; skyHigh: number;
  lamps: number;
  /** Colour of rain and snow in the air. */
  air: number;
};

export const SUNSET: Lighting = {
  sun: 0xffd0a0, sunPower: 3, sunFrom: [0.85, 0.66, -0.42],
  sky: 0xb3a2d0, bounce: 0x9c8488, ambientPower: 1.75,
  hazeNear: 0xc8705f, hazeFar: 0xb98ab8, glare: 0xff9a55,
  skyLow: 0xf6a272, skyHigh: 0x7b5f9e,
  lamps: 1, air: 0xe9e2f2,
};

export class CityLights {
  sun = new THREE.DirectionalLight();
  ambient = new THREE.HemisphereLight();
  haze = { near: new THREE.Color(), far: new THREE.Color(), glare: new THREE.Color(), low: new THREE.Color(), high: new THREE.Color() };
  /** Lamp glow, shared by every glowing material. */
  lamps = { value: 1 };
  air = { value: new THREE.Color() };
  /** Which way the sun is. */
  from = new THREE.Vector3();
  private right = new THREE.Vector3();
  private up = new THREE.Vector3();
  private half = 27;
  private static MAP = 2048;

  constructor(scene: THREE.Scene, preset: Lighting) {
    const s = this.sun.shadow;
    this.sun.castShadow = true;
    s.mapSize.set(CityLights.MAP, CityLights.MAP);
    Object.assign(s.camera, { near: 1, far: 130 });
    this.reach(this.half);
    s.bias = -0.0006;
    s.normalBias = 0.07;
    scene.add(this.sun, this.sun.target, this.ambient);
    this.apply(preset);
  }

  apply(l: Lighting) {
    this.sun.color.set(l.sun);
    this.sun.intensity = l.sunPower;
    this.from.set(...l.sunFrom).normalize();
    this.right.set(0, 1, 0).cross(this.from).normalize();
    this.up.crossVectors(this.from, this.right);
    this.ambient.color.set(l.sky);
    this.ambient.groundColor.set(l.bounce);
    this.ambient.intensity = l.ambientPower;
    this.haze.near.set(l.hazeNear);
    this.haze.far.set(l.hazeFar);
    this.haze.glare.set(l.glare);
    this.haze.low.set(l.skyLow);
    this.haze.high.set(l.skyHigh);
    this.lamps.value = l.lamps;
    this.air.value.set(l.air);
  }

  /** How far from the middle of the view shadows are drawn. */
  reach(half: number) {
    this.half = half;
    Object.assign(this.sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
    this.sun.shadow.camera.updateProjectionMatrix();
  }

  /** Moves the shadow area with the camera in whole shadow pixels, so edges don't shimmer. */
  follow(p: THREE.Vector3) {
    const step = (2 * this.half) / CityLights.MAP;
    const a = Math.round(p.dot(this.right) / step) * step;
    const b = Math.round(p.dot(this.up) / step) * step;
    this.sun.target.position.set(0, 0, 0)
      .addScaledVector(this.right, a).addScaledVector(this.up, b).addScaledVector(this.from, p.dot(this.from));
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.from, 65);
  }
}
