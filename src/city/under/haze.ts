import * as THREE from "three";
import { seeded } from "../toon";
import { SLIVERS } from "./plan";

/** Something giving off smoke: where from, how big the clouds get, how fast they rise, and their colour. */
export type Source = { x: number; y: number; z: number; size: number; rise: number; c: number; /** From 0 to 1, how much is coming out right now. */ on?: () => number };
const EACH = 8;

/** Drifting smoke and steam, all drawn in one go. */
export function smoke(scene: THREE.Scene, from: Source[]) {
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.2, depthWrite: false }), from.length * EACH), o = new THREE.Object3D(), c = new THREE.Color(), rnd = seeded(31);
  const puffs = from.flatMap((s, i) => Array.from({ length: EACH }, (_, j) => { mesh.setColorAt(i * EACH + j, c.set(s.c)); return { s, t: j / EACH, sway: rnd() * 6, amount: 0 }; }));
  mesh.frustumCulled = false;
  scene.add(mesh);
  return (dt: number) => {
    puffs.forEach((p, i) => {
      p.t += dt / 3.4;
      if (p.t >= 1) { p.t -= 1; p.amount = p.s.on ? p.s.on() : 1; }
      const { s, t } = p, grown = s.size * p.amount * (0.25 + t * 0.9) * Math.min(1, (1 - t) * 3.5);
      o.position.set(s.x + Math.sin(p.sway + t * 4) * 0.14 * s.size * 3 + t * 0.4, s.y + t * s.rise, s.z + Math.cos(p.sway + t * 3) * 0.1);
      o.scale.setScalar(Math.max(0.001, grown));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  };
}

const TOP = 26;
/**
 * Daylight that finds its way down through the grating thousands of levels up. It takes its colour, its strength and
 * its slant from the real sun above, so it's gold in the evening and gone at night.
 */
export function slivers(scene: THREE.Scene) {
  const at: number[] = [], uv: number[] = [], patch: number[] = [], puv: number[] = [], seeds: number[] = [], pseeds: number[] = [];
  SLIVERS.forEach(([x, z, long, wide], n) => {
    // Two crossed sheets of light for each, so they show from any side.
    for (const [dx, dz] of [[long / 2, wide / 2], [long / 2, -wide / 2]]) {
      const quad = [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]];
      for (const [s, v] of quad) { at.push(x + dx * s, v * TOP, z + dz * s); uv.push(s * 0.5 + 0.5, v); seeds.push(n); }
    }
    for (const [s, v] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) { patch.push(x + (s * long) / 2, 0.035, z + v * wide); puv.push(s * 0.5 + 0.5, v * 0.5 + 0.5); pseeds.push(n); }
  });
  const uniforms = { sun: { value: new THREE.Color() }, day: { value: 0 }, lean: { value: new THREE.Vector2() }, time: { value: 0 } };
  const mesh = (p: number[], t: number[], s: number[], fragment: string) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(t, 2)); g.setAttribute("seed", new THREE.Float32BufferAttribute(s, 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
      vertexShader: "uniform vec2 lean; attribute float seed; varying vec2 vUv; varying float vN; void main(){ vUv = uv; vN = seed; vec3 p = position; p.xz += lean * p.y; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }",
      fragmentShader: `uniform vec3 sun; uniform float day, time; varying vec2 vUv; varying float vN;
        void main(){ float drift = .8 + .2 * sin(time * .5 + vN * 2.3); ${fragment} }`,
    }));
    m.frustumCulled = false;
    scene.add(m);
    return m;
  };
  const beams = mesh(at, uv, seeds, `
    float edge = smoothstep(0., .18, vUv.x) * smoothstep(1., .82, vUv.x), bars = .55 + .45 * step(.35, fract(vUv.x * 5. + vN * .37));
    gl_FragColor = vec4(sun * day * drift * edge * bars * .034 * (1. - vUv.y * .6), 0.);`);
  const pools = mesh(patch, puv, pseeds, `
    float bars = step(.3, fract(vUv.x * 5. + vN * .37)), edge = smoothstep(0., .1, vUv.x) * smoothstep(1., .9, vUv.x) * smoothstep(0., .25, vUv.y) * smoothstep(1., .75, vUv.y);
    gl_FragColor = vec4(sun * day * drift * edge * (.08 + .3 * bars), 0.);`);
  return (time: number, day: number, sun: THREE.Color, from: THREE.Vector3) => {
    uniforms.time.value = time; uniforms.day.value = day; uniforms.sun.value.copy(sun);
    uniforms.lean.value.set(from.x, from.z).multiplyScalar(0.32 / Math.max(0.5, from.y));
    beams.visible = pools.visible = day > 0.01;
  };
}
