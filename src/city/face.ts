import * as THREE from "three";
import type { Kit } from "./toon";

type Dot = [number, number, number];

/** Height, half width, front and back of each slice through the head: wide cheekbones, then a square jaw and chin. */
const SLICES = [
  [0.17, 0.09, 0.09, -0.06], [0.13, 0.142, 0.142, -0.1], [0.055, 0.158, 0.16, -0.14], [0.03, 0.16, 0.15, -0.14], [-0.03, 0.166, 0.158, -0.15],
  [-0.075, 0.152, 0.148, -0.13], [-0.125, 0.146, 0.15, -0.08], [-0.165, 0.104, 0.153, -0.03], [-0.18, 0.074, 0.135, 0],
];

/** A head cut in flat planes, so the light picks out the cheekbones and jaw. */
function carved() {
  const rings = SLICES.map(([y, w, front, back]): Dot[] => {
    const half = [[w * 0.42, front], [w * 0.86, front * 0.72], [w, front * 0.2], [w, back * 0.5], [w * 0.5, back]];
    return [...half, ...half.map(([x, z]) => [-x, z]).reverse()].map(([x, z]) => [x, y, z]);
  });
  const at: number[] = [], n = rings[0].length;
  const face = (a: Dot, b: Dot, c: Dot) => at.push(...a, ...b, ...c);
  for (let j = 0; j < n; j++) {
    const next = (j + 1) % n, last = rings.length - 1;
    for (let i = 0; i < last; i++) {
      const up = rings[i], down = rings[i + 1];
      face(up[j], down[j], up[next]);
      face(up[next], down[j], down[next]);
    }
    face([0, SLICES[0][0], 0], rings[0][j], rings[0][next]);
    face([0, SLICES[last][0], 0], rings[last][next], rings[last][j]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.computeVertexNormals();
  return g;
}

/** A lock of hair following a line, narrowing to a point. */
function lock(points: Dot[], r: number) {
  const path = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), long = 12, round = 7;
  const g = new THREE.TubeGeometry(path, long, r, round), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= long; i++) {
    const t = i / long, middle = path.getPointAt(t), thick = 1 - 0.82 * Math.max(0, (t - 0.5) / 0.5) ** 1.6;
    for (let j = 0; j <= round; j++) {
      const at = i * (round + 1) + j;
      v.fromBufferAttribute(p, at).sub(middle).multiplyScalar(thick).add(middle);
      p.setXYZ(at, v.x, v.y, v.z);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** From the parting outwards and down, front to back: over the brow, past the ears, and to the nape. */
const LOCKS: { r: number; path: Dot[] }[] = [
  { r: 0.03, path: [[0.006, 0.17, 0.116], [0.04, 0.168, 0.143], [0.09, 0.118, 0.153], [0.136, 0.05, 0.132], [0.163, -0.03, 0.1]] },
  { r: 0.036, path: [[0.006, 0.184, 0.1], [0.05, 0.194, 0.121], [0.106, 0.145, 0.129], [0.15, 0.07, 0.106], [0.173, -0.014, 0.077]] },
  { r: 0.034, path: [[0.006, 0.196, 0.08], [0.06, 0.218, 0.095], [0.12, 0.172, 0.1], [0.162, 0.09, 0.078], [0.18, 0.0, 0.052]] },
  { r: 0.036, path: [[0.006, 0.204, 0.035], [0.065, 0.226, 0.035], [0.13, 0.182, 0.035], [0.168, 0.095, 0.02], [0.184, -0.02, 0]] },
  { r: 0.038, path: [[0.006, 0.204, -0.02], [0.065, 0.222, -0.025], [0.128, 0.175, -0.035], [0.163, 0.085, -0.045], [0.174, -0.045, -0.055]] },
  { r: 0.04, path: [[0.006, 0.192, -0.075], [0.06, 0.2, -0.09], [0.113, 0.148, -0.108], [0.143, 0.06, -0.115], [0.15, -0.075, -0.108]] },
  { r: 0.04, path: [[0.006, 0.162, -0.118], [0.045, 0.152, -0.142], [0.083, 0.085, -0.158], [0.1, 0, -0.156], [0.102, -0.105, -0.138]] },
  { r: 0.042, path: [[0.004, 0.125, -0.148], [0.018, 0.06, -0.172], [0.034, -0.02, -0.168], [0.036, -0.115, -0.146]] },
];

/** Your face: a square jaw, straight brows, a slight smirk, and hair parted in the middle. */
export function myHead(k: Kit, skin: number, hair: number) {
  const shade = (c: number, by: number) => new THREE.Color(c).multiplyScalar(by).getHex(), light = shade(hair, 2.1), mouth = 0x8a4438;
  k.add(carved(), skin);
  k.add(new THREE.SphereGeometry(0.17, 16, 10, 0, Math.PI * 2, 0, 1.85), hair, { at: [0, 0.022, -0.026], turn: [-0.62, 0, 0] });
  for (const s of [-1, 1]) {
    k.add(new THREE.SphereGeometry(0.042, 10, 8), shade(skin, 0.86), { at: [s * 0.168, -0.022, 0.004], scale: [0.6, 1.15, 0.9] });
    k.box(0.034, 0.034, 0.02, 0x24161a, { at: [s * 0.062, 0.008, 0.166] });
    k.box(0.076, 0.024, 0.024, hair, { at: [s * 0.068, 0.047, 0.164], turn: [0, s * 0.2, s * 0.06] });
    LOCKS.forEach(({ r, path }, i) => k.add(lock(path.map(([x, y, z]) => [s * x, y, z]), r), i % 2 ? light : hair));
  }
  k.box(0.032, 0.042, 0.034, shade(skin, 0.9), { at: [0, -0.034, 0.18] });
  k.box(0.07, 0.013, 0.02, mouth, { at: [0, -0.1, 0.156] }).box(0.018, 0.013, 0.02, mouth, { at: [0.04, -0.091, 0.151] });
}
