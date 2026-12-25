import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SIDES } from "./facing";
import { DOME, GARDEN, HALL, HARBOUR, MARKET, MEADOW, PARK, PIER, PLAZA, QUARTER, SIGNAL, SKYPORT, SPIRE, STATION, QUAYS, STREET, WALKABLE } from "./layout";
import { LOOP } from "./rail";
import { Kit, canvasTexture, glow, seeded, toon, weld } from "./toon";

type Lamps = { value: number };
/** Widths are parts of the tower's own width, heights are metres measured from its roof. */
type Tier = { w: number; from: number; to: number; taper?: number; sides?: number; x?: number; z?: number; deep?: number };
const FOOT = -190;
/** Towers close by are shorter versions of the ones on the horizon. */
const SQUASH = 0.5;
const SHAPES: Tier[][] = [
  // Stepped slab with a mast.
  [{ w: 0.05, from: 22, to: 0, taper: 0.2 }, { w: 0.3, from: 3, to: -4, taper: 0.6 }, { w: 0.5, from: -4, to: -16 }, { w: 0.56, from: -15, to: -16.4 }, { w: 0.72, from: -16, to: -38 }, { w: 0.78, from: -37, to: -38.6 }, { w: 0.9, from: -38, to: -70 }, { w: 1, from: -70, to: FOOT }],
  // Needle with collars.
  [{ w: 0.07, from: 30, to: 0, taper: 0.1, sides: 8 }, { w: 0.26, from: 0, to: -14, taper: 0.3, sides: 10 }, { w: 0.46, from: -14, to: -15.4, sides: 10 }, { w: 0.42, from: -15, to: -42, taper: 0.62, sides: 10 }, { w: 0.74, from: -42, to: -44, sides: 10 }, { w: 0.7, from: -44, to: -84, taper: 0.62, sides: 10 }, { w: 1.04, from: -84, to: -86, sides: 10 }, { w: 1, from: -86, to: FOOT, taper: 0.75, sides: 10 }],
  // Rounded bullet, like the old Republic towers.
  [{ w: 0.05, from: 12, to: 0, taper: 0.1, sides: 6 }, { w: 0.3, from: 1.5, to: -2, taper: 0.25, sides: 12 }, { w: 0.56, from: -2, to: -8, taper: 0.54, sides: 12 }, { w: 0.78, from: -8, to: -20, taper: 0.72, sides: 12 }, { w: 0.92, from: -20, to: -42, taper: 0.85, sides: 12 }, { w: 0.97, from: -42, to: -43.4, sides: 12 }, { w: 1, from: -43, to: FOOT, taper: 0.92, sides: 12 }],
  // Landing disc on a stalk.
  [{ w: 0.05, from: 18, to: 0, taper: 0.2, sides: 6 }, { w: 0.5, from: 2, to: -2, taper: 0.4, sides: 12 }, { w: 1.3, from: -2, to: -5, taper: 0.5, sides: 14 }, { w: 1.34, from: -5, to: -6.4, sides: 14 }, { w: 1.2, from: -6.4, to: -10, taper: 1.1, sides: 14 }, { w: 0.6, from: -9, to: -60, taper: 0.8, sides: 12 }, { w: 0.9, from: -60, to: FOOT, taper: 0.8, sides: 12 }],
  // Two blades sharing a base.
  [{ w: 0.36, from: 0, to: FOOT, x: -0.3, deep: 0.8, taper: 0.9 }, { w: 0.36, from: -14, to: FOOT, x: 0.3, deep: 0.8, taper: 0.9 }, { w: 0.05, from: 16, to: 0, x: -0.3, taper: 0.2 }, { w: 0.62, from: -34, to: -36, deep: 0.7 }, { w: 1, from: -62, to: FOOT }],
  // Tapering ziggurat.
  [{ w: 0.05, from: 14, to: 0, taper: 0.2, sides: 6 }, { w: 0.34, from: 0, to: -8, taper: 0.7, sides: 8 }, { w: 0.58, from: -8, to: -20, taper: 0.82, sides: 8 }, { w: 0.86, from: -20, to: -38, taper: 0.86, sides: 8 }, { w: 1.16, from: -38, to: FOOT, taper: 0.9, sides: 8 }],
];

/** A tier with a top and no underside, which nobody can see. */
function lidded(top: number, foot: number, h: number, sides: number) {
  const g = new THREE.CylinderGeometry(top, foot, h, sides);
  g.setIndex(Array.from(g.index!.array).slice(0, -sides * 3));
  g.clearGroups();
  return g;
}

function tower(tiers: Tier[], width: number, grain: number) {
  return weld(mergeGeometries(tiers.map(({ w, from, to, taper = 1, sides = 4, x = 0, z = 0, deep = 1 }) => {
    const four = sides === 4, r = four ? w / Math.SQRT2 : w / 2;
    const n = lidded(r * taper, r, from - to, sides).rotateY(four ? Math.PI / 4 : 0).scale(1, 1, deep).toNonIndexed();
    n.computeVertexNormals(); n.translate(x, (from + to) / 2, z);
    const uv = n.attributes.uv, p = n.attributes.position, nr = n.attributes.normal, around = Math.max(1, Math.round(((four ? 4 : Math.PI) * w * width) / grain));
    for (let i = 0; i < uv.count; i++) if (Math.abs(nr.getY(i)) > 0.9) uv.setXY(i, 0.01, 0.004); else uv.setXY(i, around * uv.getX(i), p.getY(i) / (grain * 2));
    return n;
  })));
}

/** Pale ribs and bands, and thousands of tiny windows. */
function skins(seed: number) {
  const rnd = seeded(seed), W = 128, H = 256;
  const panels = canvasTexture(W, H, (c) => {
    c.fillStyle = "#e6e2de"; c.fillRect(0, 0, W, H);
    for (let x = 0; x < W; x += 16) { c.fillStyle = "#a9a4a6"; c.fillRect(x, 0, 5, H); c.fillStyle = "#faf7f2"; c.fillRect(x + 5, 0, 2, H); if (rnd() > 0.6) { c.fillStyle = "#c9c4c4"; c.fillRect(x + 8, 0, 6, H); } }
    for (let y = 0; y < H; y += 64) { c.fillStyle = "#8c878c"; c.fillRect(0, y, W, 6); c.fillStyle = "#fffdf8"; c.fillRect(0, y + 6, W, 2); }
    for (let y = 30; y < H; y += 32) { c.fillStyle = "rgba(90,84,92,.35)"; c.fillRect(0, y, W, 2); }
  });
  const lights = canvasTexture(W, H, (c) => {
    c.fillStyle = "#000"; c.fillRect(0, 0, W, H);
    for (let y = 10; y < H; y += 5) { const busy = y % 64 < 8 ? 0 : 0.08 + rnd() * rnd() * 0.85; for (let x = 8; x < W; x += 4) { if (x % 16 < 7 || rnd() > busy) continue; c.fillStyle = ["#ffd9a0", "#fff0d2", "#ffb765", "#ffe6b8", "#a9dcff"][Math.floor(rnd() * 5)]; c.fillRect(x, y, 2, 2); } }
    for (const x of [40, 104]) for (let y = 70; y < 180; y++) { c.fillStyle = x === 40 ? "#8fd8ff" : "#ffcf8a"; c.fillRect(x + 1, y, 2, 1); }
  });
  for (const t of [panels, lights]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.NearestFilter; }
  return { panels, lights };
}
function facade(lamps: Lamps, { panels, lights }: ReturnType<typeof skins>) {
  const m = toon({ map: panels, emissive: 0xffffff, emissiveMap: lights });
  m.onBeforeCompile = (s) => {
    s.uniforms.lamps = lamps;
    s.fragmentShader = "uniform float lamps;\n" + s.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= lamps * 1.5;");
  };
  m.customProgramCacheKey = () => "skyline";
  return m;
}

function inTheWay(x: number, z: number, [sx, sz]: [number, number]) {
  const reach = 20, rects = [PARK, QUARTER, STATION, PIER, HARBOUR, MEADOW, PLAZA, SKYPORT, STREET, LOOP, ...[GARDEN, MARKET, SIGNAL, { ...DOME, r: 9 }].map((c) => ({ x0: c.x - c.r, x1: c.x + c.r, z0: c.z - c.r, z1: c.z + c.r }))];
  return rects.some((r) => x > r.x0 - (sx < 0 ? reach : 6) && x < r.x1 + (sx > 0 ? reach : 6) && z > r.z0 - (sz < 0 ? reach : 6) && z < r.z1 + (sz > 0 ? reach : 6));
}
const hidden = (x: number, z: number) => [PARK, QUARTER, STATION, QUAYS[0], MEADOW, PLAZA, SKYPORT, STREET].some((r) => x > r.x0 + 1 && x < r.x1 - 1 && z > r.z0 + 1 && z < r.z1 - 1);
/** Anywhere with a floor over it. The tallest mast is 15 metres, so a roof this low keeps its tip well under your feet. */
const roofed = (x: number, z: number) => WALKABLE.rects.some((r) => x > r.x0 - 1.5 && x < r.x1 + 1.5 && z > r.z0 - 1.5 && z < r.z1 + 1.5) || [...WALKABLE.circles, { ...HALL, r: HALL.steps }].some((c) => Math.hypot(x - c.x, z - c.z) < c.r + 1.5);
const CELLAR = -17;
/** The gap the pier hangs over, where rooftops and masts have to stay well below its deck. */
const underPier = (x: number, z: number) => x > HARBOUR.x0 - 6 && x < QUAYS[0].x0 && z > -16 && z < HARBOUR.z1 + 4;
/** The strip of city between the painted wall and the camera, where a mast would stand in front of it. */
const beforeWall = (x: number, z: number) => z > QUARTER.z1 - 2 && z < QUARTER.z1 + 60 && z - x > 46 && z - x < 63;
/** The side of the city beyond the pier and the sports park, kept low for the view. */
const vista = (x: number) => x < PARK.x0 - 2 && x > -190;
const PAINT = [0x766f7c, 0x5a5c72, 0x86705f, 0x494b63, 0x6e544e, 0x928985, 0x3f3c54];

/**
 * Towers stand close together and run deep, so the usual round test of what's in view lets nearly all of them
 * through. Each one is checked on its own instead, and only those in view are handed over to be drawn.
 */
function sifted(mesh: THREE.InstancedMesh) {
  const m = new THREE.Matrix4(), at = mesh.instanceMatrix, tint = mesh.instanceColor!, from = at.array.slice(), paint = tint.array.slice(), total = mesh.count;
  mesh.geometry.computeBoundingBox();
  const boxes = Array.from({ length: total }, (_, i) => mesh.geometry.boundingBox!.clone().applyMatrix4(m.fromArray(from, i * 16)));
  let now = new Uint16Array(total), shown = new Uint16Array(total), had = -1;
  at.setUsage(THREE.DynamicDrawUsage); tint.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  return (view: THREE.Frustum) => {
    let n = 0, same = true;
    for (let i = 0; i < total; i++) if (view.intersectsBox(boxes[i])) { same &&= shown[n] === i; now[n++] = i; }
    if (same && n === had) return;
    for (let j = 0; j < n; j++) { const i = now[j]; at.array.set(from.subarray(i * 16, i * 16 + 16), j * 16); tint.array.set(paint.subarray(i * 3, i * 3 + 3), j * 3); }
    [now, shown] = [shown, now]; had = mesh.count = n;
    at.clearUpdateRanges(); at.addUpdateRange(0, n * 16); tint.clearUpdateRanges(); tint.addUpdateRange(0, n * 3);
    at.needsUpdate = tint.needsUpdate = true;
  };
}

export function skyline(lamps: Lamps) {
  const into = new THREE.Group(), rnd = seeded(77), skin = skins(5);
  const close: ((view: THREE.Frustum) => void)[] = [], distant: typeof close = [];
  const m = new THREE.Matrix4(), col = new THREE.Color();
  // Close by: towers that climb out of the depths between the districts, tall only where they don't block the view from any of the four sides, so none has to move as it turns.
  const near = facade(lamps, skin), spots: { x: number; z: number; w: number; top: number; kind: number; c: number }[] = [];
  for (let gx = -22; gx <= 26; gx++) for (let gz = -28; gz <= 14; gz++) {
    const x = gx * 8 + (rnd() - 0.5) * 3, z = gz * 8 + (rnd() - 0.5) * 3, w = 4 + rnd() * 3.4, tall = rnd() > 0.45, roll = rnd();
    if (rnd() < 0.08 || Math.hypot(x - SPIRE.x, z - SPIRE.z) < 9 || hidden(x, z)) continue;
    // Rooftops stay low all along this side, which leaves the sky open and the Senate in sight.
    const low = underPier(x, z) || beforeWall(x, z) ? -20 - roll * 20 : null, open = vista(x), deepest = roofed(x, z) ? CELLAR : Infinity, tops = SIDES.map((s) => Math.min(deepest, low ?? (tall && !inTheWay(x, z, s) ? (open ? roll * 9 - 5 : 4 + roll * 26) : -8 - roll * 20)));
    spots.push({ x, z, w, top: Math.min(...tops), kind: Math.floor(rnd() * 6), c: PAINT[Math.floor(rnd() * 7)] });
  }
  SHAPES.forEach((shape, kind) => {
    const list = spots.filter((s) => s.kind === kind), body = tower(shape, 5.6, 9);
    const mesh = new THREE.InstancedMesh(body, near, list.length);
    list.forEach((s, i) => { mesh.setMatrixAt(i, m.makeScale(s.w, SQUASH, s.w).setPosition(s.x, s.top, s.z)); mesh.setColorAt(i, col.set(s.c)); });
    into.add(mesh); close.push(sifted(mesh));
  });
  // Further out, wall to wall, with giants standing over the rest.
  const far = new THREE.Group(), mat = facade(lamps, skin), outer: { x: number; z: number; w: number; top: number; kind: number; c: number }[] = [];
  for (let x = -460; x <= 490; x += 18) for (let z = -490; z <= 390; z += 18) {
    const beside = x > -118 && x < 178 && z > -172 && z < 108, up = rnd(), w = 11 + rnd() * 10, at = { x: x + (rnd() - 0.5) * 9, z: z + (rnd() - 0.5) * 9 }, kind = Math.floor(rnd() * 6), c = PAINT[Math.floor(rnd() * 7)], away = Math.hypot(at.x - 40, at.z + 30);
    if (beside || MARKS.some((k) => Math.hypot(k.x - at.x, k.z - at.z) < k.r)) continue;
    const top = vista(at.x) ? up * 12 - 8 : up > 0.95 ? 62 + rnd() * 30 : up > 0.7 ? 30 + rnd() * 26 : 2 + up * 30;
    const shade = MARKS.slice(0, 2).some((k) => { const dx = 20 - k.x, dz = 10 - k.z, l = Math.hypot(dx, dz), t = ((at.x - k.x) * dx + (at.z - k.z) * dz) / l, side = Math.abs((at.x - k.x) * dz - (at.z - k.z) * dx) / l; return t > 0 && side < k.r * 0.8; });
    if (shade && top > 6) continue;
    outer.push({ ...at, w: up > 0.965 ? w * 1.5 : w, top: top * Math.min(1, 0.25 + away / 330), kind, c });
  }
  SHAPES.forEach((shape, kind) => {
    const list = outer.filter((s) => s.kind === kind), mesh = new THREE.InstancedMesh(tower(shape, 16, 20), mat, list.length);
    list.forEach((s, i) => { mesh.setMatrixAt(i, m.makeScale(s.w, 1, s.w).setPosition(s.x, s.top, s.z)); mesh.setColorAt(i, col.set(s.c)); });
    far.add(mesh); distant.push(sifted(mesh));
  });
  landmarks(far, mat, lamps);
  far.visible = false;
  into.add(far);
  far.add(...stream(lamps, SKY, 12)); searchlights(far, lamps);
  const view = new THREE.Frustum(), seen = new THREE.Matrix4();
  /** Picks out the towers this camera can see. Call it just before drawing. */
  const sift = (camera: THREE.Camera) => {
    view.setFromProjectionMatrix(seen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    for (const pick of far.visible ? [...close, ...distant] : close) pick(view);
  };
  return { group: into, far, sift };
}

const MARKS = [{ x: -176, z: -186, r: 62 }, { x: -62, z: -262, r: 52 }, { x: -214, z: -52, r: 24 }];
/** The Senate, the Jedi Temple and one enormous apartment tower. */
function landmarks(into: THREE.Object3D, mat: THREE.Material, lamps: Lamps) {
  const add = (tiers: Tier[], w: number, x: number, y: number, z: number, c: number, grain = 16) => { const mesh = new THREE.InstancedMesh(tower(tiers, w, grain), mat, 1); mesh.setMatrixAt(0, new THREE.Matrix4().makeScale(w, 1, w).setPosition(x, y, z)); mesh.setColorAt(0, new THREE.Color(c)); into.add(mesh); };
  const lit = new Kit(), [senate, temple, block] = MARKS;
  add([{ w: 0.05, from: 15, to: 9, taper: 0.2, sides: 8 }, { w: 0.3, from: 9.4, to: 7.6, taper: 0.4, sides: 28 }, { w: 0.62, from: 7.6, to: 3.6, taper: 0.5, sides: 28 }, { w: 0.86, from: 3.6, to: -2, taper: 0.72, sides: 28 }, { w: 1, from: -2, to: -9, taper: 0.86, sides: 28 }, { w: 1.02, from: -9, to: -12, sides: 28 }, { w: 0.98, from: -12, to: -18, taper: 1.03, sides: 28 }, { w: 0.62, from: -17, to: -40, taper: 1.05, sides: 28 }, { w: 1.12, from: -40, to: -44, taper: 0.9, sides: 28 }, { w: 1.2, from: -44, to: FOOT, taper: 0.96, sides: 28 }], 74, senate.x, 22, senate.z, 0xc9c6c6);
  add([{ w: 0.7, from: 0, to: -10, taper: 0.92 }, { w: 0.86, from: -10, to: -22, taper: 0.93 }, { w: 1, from: -22, to: FOOT, taper: 0.96 }], 60, temple.x, 26, temple.z, 0xc9a98c);
  const spire: Tier[] = [{ w: 0.12, from: 8, to: 0, taper: 0.1, sides: 6 }, { w: 1.25, from: 0, to: -3, taper: 0.5, sides: 12 }, { w: 1.35, from: -3, to: -6, sides: 12 }, { w: 0.9, from: -6, to: -60, taper: 0.86, sides: 12 }];
  add(spire, 11, temple.x, 60, temple.z, 0xd0b195); for (const a of [-1, 1]) for (const b of [-1, 1]) add(spire, 7, temple.x + a * 20, 47, temple.z + b * 20, 0xc9a98c);
  add(SHAPES[0].map((t) => ({ ...t, from: t.from * 1.3, to: Math.max(FOOT, t.to * 1.3) })), 34, block.x, 74, block.z, 0x9c96a4, 18);
  for (let i = 0; i < 30; i++) { const a = (i / 30) * 6.283; lit.box(3.4, 1.1, 0.6, 0xffe2b0, { at: [senate.x + Math.sin(a) * 38, 11.4, senate.z + Math.cos(a) * 38], turn: [0, a, 0] }); }
  into.add(new THREE.Mesh(lit.geometry(), glow(lamps, 0xffffff, { vertexColors: true })));
}

type Lane = { x: number; z: number; y: number; a: number; n: number; gap: number; v: number };
const E = 0, W = Math.PI, N = Math.PI / 2, S = -Math.PI / 2;
/** Streams of traffic, one above another, crossing the whole sky. */
const SKY: Lane[] = [
  { x: -20, z: -52, y: 12.5, a: E, n: 34, gap: 12.6, v: 9 }, { x: -20, z: -58, y: 15, a: W, n: 32, gap: 13.4, v: 8 }, { x: 10, z: -168, y: 21, a: E, n: 46, gap: 13, v: 11 }, { x: 10, z: -176, y: 25, a: W, n: 46, gap: 13, v: 9 }, { x: 0, z: -205, y: 33, a: 0.1, n: 42, gap: 15, v: 12 },
  { x: -22.5, z: -60, y: 17, a: N, n: 32, gap: 12.6, v: 8 }, { x: -122, z: -120, y: 26, a: N + 0.12, n: 42, gap: 13.6, v: 10 }, { x: -130, z: -120, y: 30, a: S + 0.12, n: 42, gap: 13.6, v: 9 }, { x: 96, z: -80, y: 18, a: N, n: 32, gap: 12.6, v: 9 }, { x: -60, z: -150, y: 38, a: 0.7, n: 46, gap: 16, v: 12 },
];
/** More of it in the gaps between the districts, below the walkways. */
const DEEP: Lane[] = ([[E, 17, -6], [W, 20, -10], [W, -13, -11], [E, -95, -6], [W, -92.4, -10], [S, 14.9, -7], [N, -18.6, -5], [S, 24, -11], [N, -21.4, -10], [N, 99.6, -6], [S, -68, -8], [N, -84, -12], [S, -109, -6]] as const)
  .map(([a, at, y], i) => ({ x: a === E || a === W ? 25 : at, z: a === E || a === W ? at : -10, y, a, n: 14, gap: 28, v: 7 + (i % 5) * 1.6 }));

const clock = { value: 0 };
/** Traffic that drives itself on the graphics card, so any number of speeders costs nothing to move. */
function stream(lamps: Lamps, lanes: Lane[], seed: number) {
  const rnd = seeded(seed), total = lanes.reduce((n, l) => n + l.n, 0), o = new THREE.Object3D(), c = new THREE.Color(), run = new Float32Array(total * 3);
  const driving = <M extends THREE.Material>(m: M) => {
    m.onBeforeCompile = (s) => { s.uniforms.clock = clock; s.vertexShader = "attribute vec3 run; uniform float clock;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.x += mod(run.x + run.y * clock, run.z) - run.z * .5;"); };
    m.customProgramCacheKey = () => `driving ${m.type}`;
    return m;
  };
  const body = new Kit().add(new THREE.CylinderGeometry(0.5, 0.34, 2.5, 6).rotateZ(-Math.PI / 2), 0xffffff, { scale: [1, 0.5, 1.1] }).add(new THREE.ConeGeometry(0.32, 0.9, 5).rotateZ(-Math.PI / 2), 0xffffff, { at: [1.6, 0, 0.3], scale: [1, 0.6, 1] }).add(new THREE.ConeGeometry(0.32, 0.9, 5).rotateZ(-Math.PI / 2), 0xffffff, { at: [1.6, 0, -0.3], scale: [1, 0.6, 1] })
    .add(new THREE.SphereGeometry(0.44, 6, 4), 0x35404f, { at: [0.05, 0.22, 0], scale: [1.25, 0.6, 0.8] }).bar([-1.7, 0.02, 0.62], [-0.5, 0.02, 0.62], 0.13, 0.2, 0x77767f, 5).bar([-1.7, 0.02, -0.62], [-0.5, 0.02, -0.62], 0.13, 0.2, 0x77767f, 5).geometry();
  const lamp = new Kit().box(0.1, 0.12, 0.24, 0xfff4d8, { at: [1.95, 0, 0.3] }).box(0.1, 0.12, 0.24, 0xfff4d8, { at: [1.95, 0, -0.3] }).box(0.5, 0.14, 0.18, 0xff6a3c, { at: [-1.95, 0.02, 0.62] }).box(0.5, 0.14, 0.18, 0xff6a3c, { at: [-1.95, 0.02, -0.62] }).geometry();
  const cars = new THREE.InstancedMesh(body, driving(toon({ vertexColors: true })), total), tips = new THREE.InstancedMesh(lamp, driving(glow(lamps, 0xffffff, { vertexColors: true })), total);
  let i = 0;
  for (const l of lanes) for (let j = 0; j < l.n; j++) {
    const big = rnd() > 0.93, long = big ? 2.6 : 1.05, off = (rnd() - 0.5) * 1.4;
    run.set([((j + rnd() * 0.6) * l.gap) / long, l.v / long, (l.n * l.gap) / long], i * 3);
    o.position.set(l.x + Math.sin(l.a) * off, l.y + (rnd() - 0.5) * 0.9, l.z + Math.cos(l.a) * off); o.rotation.y = l.a; o.scale.set(long, big ? 1.9 : 1.05, big ? 1.7 : 1.05); o.updateMatrix();
    cars.setMatrixAt(i, o.matrix); tips.setMatrixAt(i, o.matrix); cars.setColorAt(i++, c.set([0xd9a23c, 0xa8463a, 0x7f8c98, 0xe6ddd0, 0x4f7f86, 0x54506a][Math.floor(rnd() * 6)]));
  }
  for (const mesh of [cars, tips]) { mesh.geometry.setAttribute("run", new THREE.InstancedBufferAttribute(run, 3)); mesh.frustumCulled = false; }
  return [cars, tips];
}
export function traffic(lamps: Lamps) {
  const group = new THREE.Group();
  group.add(...stream(lamps, DEEP, 23));
  return { group, update: (dt: number) => { clock.value = (clock.value + dt) % 36000; } };
}

/** Beams sweeping up out of the city after dark. */
function searchlights(into: THREE.Object3D, lamps: Lamps) {
  const m = new THREE.ShaderMaterial({ uniforms: { lamps }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: "varying vec2 at; void main(){ at = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "uniform float lamps; varying vec2 at; void main(){ float e = 1. - abs(at.x - .5) * 2.; gl_FragColor = vec4(vec3(.62, .74, 1.) * e * (1. - at.y) * .34 * lamps * lamps, 0.); }" });
  for (const [x, z, a] of [[-150, -210, 0.3], [-120, -240, -0.25], [-10, -260, 0.2], [70, -250, -0.32], [-190, -120, 0.1], [-250, -20, 0.28]] as const) { const g = new THREE.PlaneGeometry(1, 1), p = g.attributes.position; p.setXYZ(0, -9, 170, 0); p.setXYZ(1, 9, 170, 0); p.setXYZ(2, -1, 0, 0); p.setXYZ(3, 1, 0, 0); const b = new THREE.Mesh(g, m); b.position.set(x, 0, z); b.rotation.set(0, 0.7, a, "YXZ"); b.renderOrder = 5; b.userData.solid = true; into.add(b); }
}
