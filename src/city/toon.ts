import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

let ramp: THREE.DataTexture | undefined;
function toonRamp() {
  if (!ramp) {
    ramp = new THREE.DataTexture(new Uint8Array([70, 165, 255]), 3, 1, THREE.RedFormat);
    ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
    ramp.needsUpdate = true;
  }
  return ramp;
}

export const toon = (p: THREE.MeshToonMaterialParameters = {}) =>
  new THREE.MeshToonMaterial({ gradientMap: toonRamp(), ...p });

/** Toon material for things that never move: adds soft hand-painted patches so big surfaces aren't flat. */
export function painted(p: THREE.MeshToonMaterialParameters = {}) {
  const m = toon(p);
  m.onBeforeCompile = (s) => {
    s.vertexShader = "varying vec3 vAt;\n" + s.vertexShader.replace(
      "#include <project_vertex>", "#include <project_vertex>\nvAt = (modelMatrix * vec4(transformed, 1.)).xyz;");
    s.fragmentShader = `varying vec3 vAt;
      float h3(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
        return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
      ` + s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
        float blot = n3(vAt * .55) * .6 + n3(vAt * 2.1 + 9.) * .4;
        diffuseColor.rgb *= mix(vec3(.88, .86, .91), vec3(1.08, 1.05, 1.), floor(blot * 7.) / 5.);`);
  };
  m.customProgramCacheKey = () => "painted";
  return m;
}

/**
 * Unlit material whose brightness follows the lamps setting. Solid ones write zero alpha, which is how the
 * final pass knows what should glow.
 */
export function glow(lamps: { value: number }, color: number, extra: THREE.MeshBasicMaterialParameters = {}) {
  const m = new THREE.MeshBasicMaterial({ color, ...extra });
  m.onBeforeCompile = (s) => {
    s.uniforms.lamps = lamps;
    s.fragmentShader = "uniform float lamps;\n" + (extra.transparent
      ? s.fragmentShader.replace("#include <opaque_fragment>", "diffuseColor.a *= lamps;\n#include <opaque_fragment>")
      : s.fragmentShader.replace("#include <opaque_fragment>", "outgoingLight *= mix(.45, 1.02, lamps);\n#include <opaque_fragment>\ngl_FragColor.a = 1. - lamps;"));
  };
  m.customProgramCacheKey = () => `glow${!!extra.transparent}`;
  return m;
}

export function canvasTexture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** For a picture that's never drawn on again: lets go of the canvas once the graphics card has its own copy. */
export function drawnOnce<T extends THREE.Texture>(t: T) {
  t.onUpdate = () => { (t.image as HTMLCanvasElement).width = (t.image as HTMLCanvasElement).height = 0; t.onUpdate = null as never; };
  return t;
}

/** The same for shapes that never change: their numbers needn't be kept here as well as on the graphics card. */
export function fixed(g: THREE.BufferGeometry) {
  if (!g.attributes.position) return g;
  g.computeBoundingSphere(); g.computeBoundingBox();
  for (const a of Object.values(g.attributes) as THREE.BufferAttribute[]) a.onUpload(() => { a.array = NONE; });
  return g;
}
const NONE = new Float32Array(0);

/** Repeatable random numbers, so the city looks the same on every visit. */
export function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How wide a square of a big kit is in metres, and the fewest corners worth a draw of their own. */
const CELL = 36, SLIGHT = 3000;

type Place = { at?: [number, number, number]; turn?: [number, number, number]; scale?: [number, number, number] };

/** Collects many coloured shapes into one mesh, so the graphics card draws them in one go. */
export class Kit {
  private parts: THREE.BufferGeometry[] = [];

  add(geo: THREE.BufferGeometry, color: number, { at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1] }: Place = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.deleteAttribute("uv");
    g.applyMatrix4(new THREE.Matrix4().compose(
      new THREE.Vector3(...at),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)),
      new THREE.Vector3(...scale),
    ));
    const c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) c.toArray(col, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
    geo.dispose();
    return this;
  }

  box(w: number, h: number, d: number, color: number, place?: Place) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, place);
  }

  /** A round bar between two points. */
  bar(a: [number, number, number], b: [number, number, number], r0: number, r1: number, color: number, sides = 10) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), dir = B.clone().sub(A), len = dir.length();
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    A.add(B).multiplyScalar(0.5);
    return this.add(new THREE.CylinderGeometry(r1, r0, len, sides), color, { at: [A.x, A.y, A.z], turn: [e.x, e.y, e.z] });
  }

  /** Moves everything out of another kit into this one, placed as a whole. */
  take(from: Kit, { at = [0, 0, 0], turn = [0, 0, 0], scale = [1, 1, 1] }: Place = {}) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), new THREE.Vector3(...scale));
    for (const g of from.parts) this.parts.push(g.applyMatrix4(m));
    from.parts = [];
    return this;
  }

  geometry() {
    if (!this.parts.length) return new THREE.BufferGeometry();
    const g = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    this.parts = [];
    return g;
  }

  /**
   * The same shapes, but a kit that covers a lot of ground comes back as one piece for each square of it, so
   * the squares out of view needn't be drawn. Anything too big or too slight for a square shares one piece.
   */
  cells() {
    const all = new THREE.Box3(), size = new THREE.Vector3(), boxes = this.parts.map((p) => { p.computeBoundingBox(); all.union(p.boundingBox!); return p.boundingBox!; });
    all.getSize(size);
    if (this.parts.length < 2 || Math.max(size.x, size.z) <= CELL * 1.5) return [this.geometry()];
    const by = new Map<string, THREE.BufferGeometry[]>(), rest: THREE.BufferGeometry[] = [];
    this.parts.forEach((p, i) => {
      const b = boxes[i].getSize(size), key = `${Math.floor((boxes[i].min.x + b.x / 2) / CELL)} ${Math.floor((boxes[i].min.z + b.z / 2) / CELL)}`;
      if (Math.max(b.x, b.y, b.z) > CELL) rest.push(p); else by.set(key, [...(by.get(key) ?? []), p]);
    });
    const lists = [...by.values()].filter((list) => list.reduce((n, p) => n + p.attributes.position.count, 0) >= SLIGHT || !rest.push(...list));
    if (rest.length) lists.push(rest);
    this.parts = [];
    return lists.map((list) => { const g = mergeGeometries(list); list.forEach((p) => p.dispose()); return g; });
  }

  mesh(material: THREE.Material = painted({ vertexColors: true })) {
    const m = new THREE.Mesh(this.geometry(), material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  /** `mesh`, in as many pieces as `cells` makes of it, for shapes that won't be changed afterwards. */
  meshes(material: THREE.Material = painted({ vertexColors: true })) {
    return this.cells().map((g) => { const m = new THREE.Mesh(fixed(g), material); m.castShadow = m.receiveShadow = true; return m; });
  }
}
