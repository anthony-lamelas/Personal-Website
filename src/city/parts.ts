import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { BRIDGES, type Bridge } from "./layout";
import type { Rect } from "./movement";
import { Kit, canvasTexture, drawnOnce, fixed, glow, painted, seeded } from "./toon";
import { ALWAYS, sparkle } from "./lighting";

// Pieces shared by every district.
export const STONE = 0xc7b2a2, PALE = 0xd8c5b2, TRIM = 0x8a7577, DARK = 0x4a4049, AMBER = 0xff9a36, TEAL = 0x4b918b, CORAL = 0xe06a45, COPPER = 0xb5653f, CYAN = 0x6fe3ee;
export const box = (w: number, h: number, d: number, r = 0.08) => new RoundedBoxGeometry(w, h, d, 1, r);
export const TILES = ["#b9a598", "#b29d91", "#c0ac9e", "#ab978c", "#b6a093"];

/** Paving joint: a dark line with a thin lit edge, which reads as a real gap between slabs. */
export function joint(c: CanvasRenderingContext2D, path: () => void, w: number) {
  c.lineWidth = w; c.strokeStyle = "#7c6965"; c.beginPath(); path(); c.stroke();
  c.save(); c.translate(w * 0.6, w * 0.6); c.lineWidth = w * 0.4; c.strokeStyle = "rgba(238,215,192,.5)"; c.beginPath(); path(); c.stroke(); c.restore();
}

export function paving(w: number, d: number, seed: number, extra?: (c: CanvasRenderingContext2D, k: number) => void, k = 56) {
  const rnd = seeded(seed);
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

/** Ground with a picture on it. The picture is taken to be finished: drawing on its canvas later does nothing. */
export function floor(geo: THREE.BufferGeometry, map: THREE.Texture, x: number, y: number, z: number) {
  const m = new THREE.Mesh(geo, painted({ map: drawnOnce(map) }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, z);
  m.receiveShadow = true;
  return m;
}

export const LEAF = [0x3f7a45, 0x4f8f48, 0x6da850, 0x35693f];
/** Bushy tree: clumps of leaves in rings that narrow toward the top. */
/** A soft round clump, much lighter to draw than a ball. */
export function puff(r: number) {
  const g = new THREE.IcosahedronGeometry(r, 0), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); g.attributes.normal.setXYZ(i, v.x, v.y, v.z); }
  return g;
}
export function tree(k: Kit, x: number, z: number, base: number, h: number, rnd: () => number) {
  k.bar([x, base, z], [x, base + h * 0.5, z], 0.13, 0.08, 0x6b4a3c, 6);
  const rings = 6;
  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1), r = (1 - t * 0.88) * h * 0.3, n = Math.max(1, Math.round(11 * (1 - t)));
    for (let j = 0; j < n; j++) {
      const a = (j / n) * 6.28 + i + rnd() * 0.5, s = (0.4 - t * 0.12) * h * 0.3 * (0.85 + rnd() * 0.4);
      k.add(puff(s), LEAF[rnd() < t * 0.55 ? 2 : Math.floor(rnd() * 4)], {
        at: [x + Math.cos(a) * r * (0.75 + rnd() * 0.3), base + h * (0.24 + t * 0.62) + rnd() * 0.12, z + Math.sin(a) * r * 0.75], turn: [rnd() * 3, rnd() * 3, 0], scale: [1, 0.8, 1],
      });
    }
  }
}

/** A round tub with a ring of light, ferns and a small tree. */
export function planter(k: Kit, lit: Kit, x: number, z: number, s: number, rnd: () => number) {
  const r = s * 0.56;
  k.add(new THREE.CylinderGeometry(r, r * 0.8, 0.6, 16), STONE, { at: [x, 0.3, z] }).add(new THREE.CylinderGeometry(r + 0.07, r + 0.07, 0.12, 16), PALE, { at: [x, 0.62, z] }).add(new THREE.CylinderGeometry(r - 0.12, r - 0.12, 0.04, 14), 0x4d3a38, { at: [x, 0.69, z] });
  lit.add(new THREE.CylinderGeometry(r * 0.97, r * 0.94, 0.07, 16, 1, true), AMBER, { at: [x, 0.44, z] });
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + rnd() * 0.3; k.bar([x + Math.cos(a) * r * 0.45, 0.66, z + Math.sin(a) * r * 0.45], [x + Math.cos(a) * r * 1.05, 1.05 + (i % 3) * 0.16, z + Math.sin(a) * r * 1.05], 0.1, 0.02, LEAF[i % 4], 4); }
  tree(k, x, z, 0.6, s * 1.5, rnd);
}

/** A slim mast with a glowing core and a disc of light on top. */
export function lamp(k: Kit, lit: Kit, x: number, z: number, color = 0xffc070) {
  k.add(new THREE.CylinderGeometry(0.26, 0.34, 0.36, 10), DARK, { at: [x, 0.18, z] }).bar([x, 0.3, z], [x, 3.3, z], 0.09, 0.06, 0x8f8f9a, 7).add(new THREE.CylinderGeometry(0.58, 0.28, 0.15, 14), DARK, { at: [x, 3.36, z] });
  lit.add(new THREE.CylinderGeometry(0.52, 0.52, 0.07, 14), color, { at: [x, 3.26, z] }).add(new THREE.CylinderGeometry(0.1, 0.1, 0.9, 8), CYAN, { at: [x, 1.5, z] });
}

/** Teal water with drifting bands of light, stepped to suit the pixel look. */
export const water = (time: { value: number }, x: number, z: number, r: number) => sheet(time, new THREE.CircleGeometry(r, 40), x, 0.28, z);
export function sheet(time: { value: number }, flat: THREE.BufferGeometry, x: number, y: number, z: number) {
  const m = painted({ color: 0x2f9d9f });
  const base = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (s, gl) => {
    base(s, gl);
    Object.assign(s.uniforms, { time, sparkle });
    s.fragmentShader = "uniform float time; uniform vec3 sparkle;\n" + s.fragmentShader.replace("#include <opaque_fragment>", `
      float w = n3(vec3(vAt.x * 1.6 + time * .25, vAt.z * 1.6 - time * .2, time * .35)) + .5 * n3(vec3(vAt.zx * 3.3 - time * .3, time * .4));
      outgoingLight = mix(outgoingLight * .82, outgoingLight * 1.18, step(.62, w)) + sparkle * step(1.08, w) * .5;
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "water";
  const mesh = new THREE.Mesh(flat.rotateX(-Math.PI / 2), m);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
}

export type Gap = { a: number; half: number };
/** A round platform at the origin. Its kerb opens where bridges join; angles run clockwise from -z. */
export function platform(k: Kit, lit: Kit, R: number, gaps: Gap[]) {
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
  // Kerb and light strip, open where the bridges join.
  const cuts = gaps.map(({ a, half }) => ({ a: (a + Math.PI * 2) % (Math.PI * 2), g: Math.asin((half + 0.1) / R) })).sort((p, q) => p.a - q.a);
  cuts.forEach(({ a: a0, g }, j) => {
    const next = cuts[(j + 1) % cuts.length], from = a0 + g, to = next.a + (j + 1 === cuts.length ? Math.PI * 2 : 0) - next.g;
    const span = to - from, N = Math.max(2, Math.round((span / Math.PI) * 32));
    for (let i = 0; i < N; i++) {
      const a = from + ((i + 0.5) / N) * span, x = Math.sin(a), z = -Math.cos(a), w = (span / N) * R;
      k.box(w + 0.05, 0.36, 0.62, i % 8 === 0 ? TEAL : i % 2 ? STONE : 0xb9a394, { at: [x * R, 0.18, z * R], turn: [0, -a, 0] });
      if (i % 8 === 4) {
        k.box(0.3, 0.75, 0.3, DARK, { at: [x * R, 0.5, z * R], turn: [0, -a, 0] });
        lit.box(0.32, 0.16, 0.32, 0xffa845, { at: [x * R, 0.78, z * R], turn: [0, -a, 0] });
      }
      if (i % 8 !== 0) lit.box(w + 0.02, 0.05, 0.2, AMBER, { at: [x * (R - 0.55), 0.03, z * (R - 0.55)], turn: [0, -a, 0] });
    }
  });
}

/** A finished, separately culled piece of the city: painted shapes plus glowing ones. */
export function pieces(k: Kit, lit: Kit, lamps: { value: number }) {
  // The solid parts first: where a light lies flat on a surface, whichever was made later is the one that shows.
  const g = new THREE.Group(), solid = k.meshes(), shine = glow(lamps, 0xffffff, { vertexColors: true });
  g.add(...solid, ...lit.cells().map((c) => new THREE.Mesh(fixed(c), shine)));
  return g;
}

export type Side = "x0" | "x1" | "z0" | "z1";
/** Where bridges meet the edges of a deck. */
export const openings = (r: Rect) => BRIDGES.flatMap(({ axis, from, to, at, half }): { side: Side; at: number; half: number }[] => {
  const across = axis === "x" ? at > r.z0 && at < r.z1 : at > r.x0 && at < r.x1, near = (a: number, b: number) => Math.abs(a - b) < 0.1;
  if (!across) return [];
  const lo = `${axis}0` as Side, hi = `${axis}1` as Side;
  return near(to, r[lo]) ? [{ side: lo, at, half }] : near(from, r[hi]) ? [{ side: hi, at, half }] : [];
});
/** A rectangular rooftop: floor, parapets with openings, and the lit office block that carries it. */
export function deck(scene: THREE.Scene, k: Kit, lit: Kit, r: Rect, gaps: { side: Side; at: number; half: number }[], map: THREE.Texture, rnd: () => number) {
  const w = r.x1 - r.x0, d = r.z1 - r.z0, x = (r.x0 + r.x1) / 2, z = (r.z0 + r.z1) / 2;
  scene.add(floor(new THREE.PlaneGeometry(w, d), map, x, 0.004, z));
  k.box(w + 1, 0.5, d + 1, PALE, { at: [x, -0.28, z] }).box(w, 2.6, d, DARK, { at: [x, -1.8, z] }).box(w + 1, 0.5, d + 1, TRIM, { at: [x, -3.2, z] });
  for (let a = r.x0 + 1.4; a < r.x1 - 0.8; a += 2.08) lit.box(1.3, 1.5, 0.1, 0xf09a3e, { at: [a, -1.8, r.z1 + 0.03] });
  for (let a = r.z0 + 1.4; a < r.z1 - 0.8; a += 2.08) lit.box(0.1, 1.5, 1.3, 0xf09a3e, { at: [r.x1 + 0.03, -1.8, a] });
  for (const side of ["x0", "x1", "z0", "z1"] as const) {
    const alongX = side[0] === "z", lo = alongX ? r.x0 : r.z0, hi = alongX ? r.x1 : r.z1;
    let from = lo;
    const runs: [number, number][] = [];
    for (const g of gaps.filter((o) => o.side === side).sort((p, q) => p.at - q.at)) { runs.push([from, g.at - g.half - 0.1]); from = g.at + g.half + 0.1; }
    runs.push([from, hi]);
    for (const [a, b] of runs) {
      const l = b - a, m = (a + b) / 2, at = (y: number): [number, number, number] => (alongX ? [m, y, r[side]] : [r[side], y, m]);
      if (l < 0.2) continue;
      k.add(alongX ? box(l, 0.7, 0.55, 0.05) : box(0.55, 0.7, l, 0.05), STONE, { at: at(0.33) }).add(alongX ? box(l, 0.14, 0.72, 0.04) : box(0.72, 0.14, l, 0.04), PALE, { at: at(0.72) });
    }
  }
  // The block below, with windows on the two sides you can see.
  const bw = Math.max(1.6, w - 6), bd = Math.max(1.6, d - 6);
  k.box(bw, 60, bd, 0x5f4c55, { at: [x, -33, z] });
  for (let row = 0; row < 9; row++) {
    const y = -5 - row * 2.6;
    for (const front of [true, false]) {
      const len = front ? bw : bd, n = Math.floor((len - 1) / 2.2);
      const put = (kit: Kit, along: number, yy: number, l: number, h: number, out: number, color: number) =>
        front ? kit.box(l, h, out, color, { at: [x + along, yy, z + bd / 2 + out / 2] }) : kit.box(out, h, l, color, { at: [x + bw / 2 + out / 2, yy, z + along] });
      put(k, 0, y + 1.35, len + 0.4, row % 4 ? 0.16 : 0.5, row % 4 ? 0.2 : 0.55, row % 4 ? 0x75606a : TRIM);
      for (let i = 0; i < n; i++) {
        const on = rnd() > 0.42;
        put(on ? lit : k, (i - (n - 1) / 2) * 2.2, y, 1.35, 1.5, 0.06, on ? [0xf09a3e, 0xe08a3a, 0xffbe6a][i % 3] : 0x43353f);
      }
    }
  }
}

/** A straight bridge with parapets and a pair of coloured stripes. */
export function bridge(scene: THREE.Scene, k: Kit, lit: Kit, { axis, from, to, at, half }: Bridge, seed: number) {
  const l = to - from, m = (from + to) / 2, W = half * 2, alongX = axis === "x";
  const p = (along: number, y: number, across: number): [number, number, number] => (alongX ? [along, y, at + across] : [at + across, y, along]);
  const b = (kit: Kit, len: number, h: number, wide: number, color: number, place: [number, number, number]) => (alongX ? kit.box(len, h, wide, color, { at: place }) : kit.box(wide, h, len, color, { at: place }));
  const stripes = (c: CanvasRenderingContext2D, s: number) => {
    for (const [i, color] of [[-1, "#cf6d48"], [0, "#4b8f8a"]] as const) {
      c.fillStyle = color;
      if (alongX) c.fillRect(0, (half + i * 0.3) * s, l * s, 0.3 * s); else c.fillRect((half + i * 0.3) * s, 0, 0.3 * s, l * s);
    }
  };
  const [x, , z] = p(m, 0, 0);
  scene.add(floor(alongX ? new THREE.PlaneGeometry(l + 1, W) : new THREE.PlaneGeometry(W, l + 1), alongX ? paving(l, W, seed, stripes) : paving(W, l, seed, stripes), x, 0.012, z));
  b(k, l, 0.5, W + 1, PALE, p(m, -0.28, 0)); b(k, l, 1.6, W + 0.5, DARK, p(m, -1.3, 0)); b(k, l, 0.4, W + 1, TRIM, p(m, -2.2, 0));
  const n = Math.max(1, Math.round((l - 0.8) / 2.9)), step = (l - 0.8) / n;
  for (let i = 0; i < n; i++) {
    const a = from + 0.4 + (i + 0.5) * step;
    b(lit, 1.3, 0.9, 0.1, 0xf09a3e, p(a, -1.3, half + 0.24));
    for (const s of [-1, 1]) {
      b(k, step - 0.05, 0.7, 0.55, i % 2 ? STONE : 0xb9a394, p(a, 0.33, s * (half + 0.12)));
      b(k, step - 0.03, 0.14, 0.72, PALE, p(a, 0.72, s * (half + 0.12)));
      if (i % 2) b(k, 1.7, 0.26, 0.58, TEAL, p(a, 0.36, s * (half + 0.12)));
      else b(lit, 1.9, 0.07, 0.03, AMBER, p(a, 0.2, s * (half - 0.17)));
    }
  }
}

/** Layered flame that licks and flickers. Colours run from the outside in. */
export function flame(colors: number[], size: number) {
  const g = new THREE.Group();
  const pts = [[0, 0], [0.3, 0.12], [0.42, 0.4], [0.34, 0.8], [0.16, 1.3], [0, 1.8]].map(([x, y]) => new THREE.Vector2(x, y));
  const tongues = colors.flatMap((c, i) => Array.from({ length: i ? 1 : 3 }, (_, j) => {
    const m = new THREE.Mesh(new THREE.LatheGeometry(pts, 7), glow(ALWAYS, c)), s = 1 - i * 0.27;
    m.position.set(i ? 0 : Math.cos(j * 2.1) * 0.2, i * 0.03, i ? i * 0.16 : Math.sin(j * 2.1) * 0.2);
    g.add(m);
    return { m, s, phase: i * 2 + j * 1.9 };
  }));
  g.scale.setScalar(size);
  return {
    group: g,
    update(t: number) {
      for (const { m, s, phase } of tongues) {
        m.scale.set(s * (1 + Math.sin(t * 9 + phase) * 0.1), s * (1 + Math.sin(t * 7.3 + phase * 2) * 0.2 + Math.sin(t * 15 + phase) * 0.08), s);
        m.rotation.set(Math.sin(t * 5 + phase) * 0.12, t * 1.5 + phase, Math.cos(t * 6 + phase) * 0.12);
      }
    },
  };
}

/** Rain or snow over a rectangle, wrapped round forever in the vertex shader. */
export function weather(time: { value: number }, air: { value: THREE.Color }, r: Rect, kind: "rain" | "snow", count: number, seed: number, amount = { value: 1 }) {
  const rnd = seeded(seed), H = 11, rain = kind === "rain", at: number[] = [], tail: number[] = [];
  for (let i = 0; i < count; i++) {
    const p = [r.x0 + rnd() * (r.x1 - r.x0), rnd() * H, r.z0 + rnd() * (r.z1 - r.z0)];
    for (const end of rain ? [0, 1] : [0]) { at.push(...p); tail.push(end); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  geo.setAttribute("tail", new THREE.Float32BufferAttribute(tail, 1));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3((r.x0 + r.x1) / 2, H / 2, (r.z0 + r.z1) / 2), Math.hypot(r.x1 - r.x0, r.z1 - r.z0) / 2 + H);
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { time, air, amount },
    vertexShader: `uniform float time; attribute float tail;
      void main(){ vec3 p = position; p.y = mod(p.y - time * ${rain ? "13." : "1.1"}, ${H}.) ${rain ? "+ tail * .55" : ""};
        ${rain ? "p.x += tail * .06;" : "p.x += sin(time * .8 + position.z * 3.) * .5; p.z += cos(time * .6 + position.x * 2.) * .4;"}
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); gl_PointSize = 2.; }`,
    fragmentShader: `uniform vec3 air; uniform float amount; void main(){ gl_FragColor = vec4(air, ${rain ? ".34" : ".9"} * amount); }`,
  });
  return rain ? new THREE.LineSegments(geo, m) : new THREE.Points(geo, m);
}

/** Tapered tube through elliptical sections along z, for hulls and bodies. */
export function loft(sections: { z: number; w: number; h: number; y: number }[], sides = 16) {
  const pos: number[] = [], idx: number[] = [], n = sides + 1;
  for (const { z, w, h, y } of sections) for (let j = 0; j < n; j++) { const a = (j / sides) * Math.PI * 2; pos.push(Math.cos(a) * w, y + Math.sin(a) * h, z); }
  for (let i = 0; i < sections.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * n + j, b = a + n;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A curved-edge slab that looks as if it floats on its light. */
export function bench(k: Kit, x: number, z: number) {
  k.add(box(2, 0.16, 0.6, 0.07), 0xb98a5e, { at: [x, 0.5, z] }).add(box(1.7, 0.08, 0.42, 0.03), CYAN, { at: [x, 0.38, z] }).add(box(0.9, 0.34, 0.34, 0.06), TRIM, { at: [x, 0.17, z] });
}

type Panes = { from: number; to: number; every?: number; tall?: number; wide?: number; step?: number; frame: number; ribs?: boolean };
/** Windows on the two walls that face away from the first camera angle, for when the view is turned. */
export function rear(k: Kit, lit: Kit, { x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number }, { from, to, every = 1.9, tall = 1, wide = 0.9, step = 1.9, frame, ribs }: Panes) {
  const rnd = seeded(Math.round(x0 * 7 + z0 * 13));
  for (const side of [true, false]) {
    const a0 = side ? z0 : x0, long = side ? z1 - z0 : x1 - x0, n = Math.max(1, Math.floor((long - 0.8) / step));
    const put = (kit: Kit, a: number, y: number, w: number, h: number, thick: number, c: number) => kit.box(side ? thick : w, h, side ? w : thick, c, { at: side ? [x0, y, a] : [a, y, z0] });
    for (let i = 0; i < n; i++) {
      const a = a0 + ((i + 0.5) * long) / n;
      for (let y = from; y <= to; y += every) {
        const on = rnd() > 0.3;
        put(on ? lit : k, a, y, wide, tall, 0.1, on ? [0xffb35a, 0xf09a45, 0xffc878][Math.floor(rnd() * 3)] : 0x43353f);
        put(k, a, y - tall / 2 - 0.05, wide + 0.2, 0.1, 0.3, frame);
        if (tall > 2) for (const up of [-0.17, 0.17]) put(k, a, y + tall * up, wide, 0.08, 0.16, 0x7a4c33);
      }
      if (ribs && i) put(k, a0 + (i * long) / n, from, 0.22, tall + 0.4, 0.34, COPPER);
    }
  }
}
