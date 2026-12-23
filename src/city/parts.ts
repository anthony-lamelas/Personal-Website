import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Kit, canvasTexture, painted, seeded } from "./toon";

// Pieces shared by every district.
export const STONE = 0xc7b2a2, PALE = 0xd8c5b2, TRIM = 0x8a7577, DARK = 0x4a4049, AMBER = 0xff9a36, TEAL = 0x4b918b, CORAL = 0xe06a45, COPPER = 0xb5653f, CYAN = 0x6fe3ee;
export const box = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 2, r);
export const TILES = ["#b9a598", "#b29d91", "#c0ac9e", "#ab978c", "#b6a093"];

/** Paving joint: a dark line with a thin lit edge, which reads as a real gap between slabs. */
export function joint(c: CanvasRenderingContext2D, path: () => void, w: number) {
  c.lineWidth = w; c.strokeStyle = "#7c6965"; c.beginPath(); path(); c.stroke();
  c.save(); c.translate(w * 0.6, w * 0.6); c.lineWidth = w * 0.4; c.strokeStyle = "rgba(238,215,192,.5)"; c.beginPath(); path(); c.stroke(); c.restore();
}

export function paving(w: number, d: number, seed: number, extra?: (c: CanvasRenderingContext2D, k: number) => void) {
  const rnd = seeded(seed), k = 56;
  return canvasTexture(w * k, d * k, (c) => {
    // Rows of slabs with staggered joints.
    const row = 1.75;
    for (let j = 0; j * row < d; j++) {
      let x = -rnd() * 2;
      while (x < w) {
        const len = 1.8 + rnd() * 1.5, y = j * row;
        c.fillStyle = TILES[Math.floor(rnd() * 5)];
        c.fillRect(x * k, y * k, len * k + 1, row * k + 1);
        const x0 = x;
        joint(c, () => { c.moveTo(x0 * k, y * k); c.lineTo(x0 * k, (y + row) * k); }, 3);
        x += len;
      }
      joint(c, () => { c.moveTo(0, j * row * k); c.lineTo(w * k, j * row * k); }, 3);
    }
    extra?.(c, k);
  });
}

export function floor(geo: THREE.BufferGeometry, map: THREE.Texture, x: number, y: number, z: number) {
  const m = new THREE.Mesh(geo, painted({ map }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  return m;
}

export const LEAF = [0x3f7a45, 0x4f8f48, 0x6da850, 0x35693f];
/** Bushy tree: clumps of leaves in rings that narrow toward the top. */
export function tree(k: Kit, x: number, z: number, base: number, h: number, rnd: () => number) {
  k.bar([x, base, z], [x, base + h * 0.5, z], 0.13, 0.08, 0x6b4a3c, 6);
  const rings = 7;
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), r = (1 - t * 0.88) * h * 0.3, n = Math.max(1, Math.round(15 * (1 - t)));
    for (let j = 0; j < n; j++) {
      const a = (j / n) * 6.28 + i + rnd() * 0.5, s = (0.36 - t * 0.12) * h * 0.27 * (0.85 + rnd() * 0.4);
      k.add(new THREE.IcosahedronGeometry(s, 1), LEAF[rnd() < t * 0.55 ? 2 : Math.floor(rnd() * 4)], {
        at: [x + Math.cos(a) * r * (0.75 + rnd() * 0.3), base + h * (0.24 + t * 0.62) + rnd() * 0.12, z + Math.sin(a) * r * 0.75], turn: [rnd() * 3, rnd() * 3, 0], scale: [1, 0.8, 1],
      });
    }
  }
}

export function planter(k: Kit, lit: Kit, x: number, z: number, s: number, rnd: () => number) {
  k.add(box(s, 0.62, s, 0.1), STONE, { at: [x, 0.31, z] });
  k.add(box(s + 0.14, 0.14, s + 0.14, 0.05), PALE, { at: [x, 0.62, z] });
  k.box(s - 0.3, 0.1, s - 0.3, 0x4d3a38, { at: [x, 0.67, z] });
  lit.box(s * 0.62, 0.06, 0.03, CYAN, { at: [x, 0.33, z + s / 2 + 0.01] }).box(0.03, 0.06, s * 0.62, CYAN, { at: [x + s / 2 + 0.01, 0.33, z] });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * 6.28, r = s * 0.35;
    k.add(new THREE.IcosahedronGeometry(0.2 + rnd() * 0.12, 1), LEAF[i % 4], { at: [x + Math.cos(a) * r, 0.78, z + Math.sin(a) * r] });
    if (i % 3 === 0) k.add(new THREE.IcosahedronGeometry(0.07, 0), [0xffd9a0, 0xff8f6b][i % 2], { at: [x + Math.cos(a) * (r + 0.12), 0.98, z + Math.sin(a) * (r + 0.12)] });
  }
  tree(k, x, z, 0.6, s * 1.5, rnd);
}

export function lamp(k: Kit, lit: Kit, x: number, z: number, color = 0xffa845) {
  k.add(box(0.5, 0.35, 0.5, 0.06), DARK, { at: [x, 0.17, z] }).box(0.34, 0.9, 0.34, DARK, { at: [x, 0.75, z] }).box(0.4, 0.08, 0.4, COPPER, { at: [x, 1.2, z] });
  lit.box(0.2, 1.7, 0.2, color, { at: [x, 2.08, z] });
  for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(0.06, 1.75, 0.06, DARK, { at: [x + a * 0.13, 2.08, z + b * 0.13] });
  k.box(0.4, 0.1, 0.4, DARK, { at: [x, 2.98, z] }).box(0.26, 0.12, 0.26, COPPER, { at: [x, 3.08, z] });
}

/** Teal water with drifting bands of light, stepped to suit the pixel look. */
export function water(time: { value: number }, x: number, z: number, r: number) {
  const m = painted({ color: 0x2f9d9f });
  const base = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (s, gl) => {
    base(s, gl);
    s.uniforms.time = time;
    s.fragmentShader = "uniform float time;\n" + s.fragmentShader.replace("#include <opaque_fragment>", `
      float w = n3(vec3(vAt.x * 1.6 + time * .25, vAt.z * 1.6 - time * .2, time * .35)) + .5 * n3(vec3(vAt.zx * 3.3 - time * .3, time * .4));
      outgoingLight = mix(outgoingLight * .82, outgoingLight * 1.18, step(.62, w)) + vec3(1., .72, .42) * step(1.08, w) * .5;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "water";
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), m);
  mesh.position.set(x, 0.28, z);
  mesh.receiveShadow = true;
  return mesh;
}

/** A round platform at the origin with its kerb open toward -z, where a bridge joins. */
export function platform(k: Kit, lit: Kit, R: number, half: number) {
  // Thick rim with lit windows below, then a tapering stem.
  k.add(new THREE.RingGeometry(R - 0.1, R + 0.55, 72), PALE, { at: [0, 0.15, 0], turn: [-Math.PI / 2, 0, 0] });
  k.add(new THREE.CylinderGeometry(R + 0.55, R + 0.55, 0.5, 72, 1, true), PALE, { at: [0, -0.1, 0] });
  k.add(new THREE.CylinderGeometry(R + 0.55, R - 0.3, 0.5, 72, 1, true), TRIM, { at: [0, -0.6, 0] });
  k.add(new THREE.CylinderGeometry(R - 0.3, R - 0.6, 2.4, 72, 1, true), DARK, { at: [0, -2.05, 0] });
  k.add(new THREE.CylinderGeometry(R + 0.1, R - 0.6, 0.5, 72, 1, true), TRIM, { at: [0, -3.5, 0] });
  k.add(new THREE.CylinderGeometry(R - 0.8, 4, 6, 48, 1, true), 0x5f4c55, { at: [0, -6.7, 0] });
  k.add(new THREE.CylinderGeometry(4, 5, 50, 24, 1, true), 0x5f4c55, { at: [0, -34, 0] });
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    if (i % 4 === 3) k.box(0.4, 2.5, 0.5, COPPER, { at: [c * (R - 0.35), -2.05, s * (R - 0.35)], turn: [0, -a, 0] });
    else lit.box(0.1, 1.6, 1.15, 0xf09a3e, { at: [c * (R - 0.42), -2, s * (R - 0.42)], turn: [0, -a, 0] });
  }
  // Kerb and light strip, open where the bridge joins.
  const gap = Math.asin((half + 0.1) / R), N = 64, span = Math.PI * 2 - gap * 2;
  for (let i = 0; i < N; i++) {
    const a = gap + ((i + 0.5) / N) * span, x = Math.sin(a), z = -Math.cos(a), w = (span / N) * R;
    k.box(w + 0.05, 0.36, 0.62, i % 8 === 0 ? TEAL : i % 2 ? STONE : 0xb9a394, { at: [x * R, 0.18, z * R], turn: [0, -a, 0] });
    if (i % 8 === 4) {
      k.box(0.3, 0.75, 0.3, DARK, { at: [x * R, 0.5, z * R], turn: [0, -a, 0] });
      lit.box(0.32, 0.16, 0.32, 0xffa845, { at: [x * R, 0.78, z * R], turn: [0, -a, 0] });
    }
    if (i % 8 !== 0) lit.box(w + 0.02, 0.05, 0.2, AMBER, { at: [x * (R - 0.55), 0.03, z * (R - 0.55)], turn: [0, -a, 0] });
  }
}

