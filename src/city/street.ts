import * as THREE from "three";
import { cityBlock, diner, drumBar, shade, skybridge, type Pool, type Tower } from "./blocks";
import { astromech, gonk, mouse } from "./droids";
import { dress } from "./dress";
import { BAR, BLOCKS, CART, DINER, ROAD, STREET, TABLES } from "./layout";
import type { Vec } from "./movement";
import { AMBER, CYAN, DARK, deck, openings } from "./parts";
import { SPEEDERS, type Speeder } from "./speeders";
import { finish, kits, type Staff } from "./stores";
import { Kit, canvasTexture, glow, painted, seeded } from "./toon";

const PALE = 0xcfc3b8, SAND = 0xb9a48f, BRONZE = 0x8a6242, SLATE = 0x7d8494, STEEL = 0x9aa0ab;
const ORANGE = 0xff7a2e, GREEN = 0x7fe88a, RED = 0xff4b38, WARM = 0xffe2a0;
/** Where people cross. */
const CROSSINGS = [47.7, 74.8, 111.8];

/** Wide plates, one speeder lane and rings where the avenues meet. */
function plates(w: number, d: number) {
  const rnd = seeded(4), s = 20, X = (v: number) => (v - STREET.x0) * s, Z = (v: number) => (v - STREET.z0) * s;
  const map = canvasTexture(w * s, d * s, (c) => {
    c.fillStyle = "#94878a"; c.fillRect(0, 0, 9999, 9999);
    for (let x = 0; x < w; x += 4) for (let z = 0; z < d; z += 4) { c.fillStyle = ["#aba09a", "#a59993", "#b0a49c", "#a1958f"][Math.floor(rnd() * 4)]; c.fillRect(x * s + 1, z * s + 1, 4 * s - 2, 4 * s - 2); }
    c.fillStyle = "#4a4651"; c.fillRect(0, Z(ROAD.z0), 9999, (ROAD.z1 - ROAD.z0) * s);
    c.fillStyle = "#55515d"; for (let x = 0; x < w; x += 8) c.fillRect(x * s, Z(ROAD.z0 + 0.2), 4 * s, (ROAD.z1 - ROAD.z0 - 0.4) * s);
    c.fillStyle = "#6f6b78"; c.fillRect(0, Z(45.1), 9999, 0.3 * s);
    c.fillStyle = "#c9b9a8"; for (const x of CROSSINGS) for (let i = 0; i < 6; i++) c.fillRect(X(x - 2), Z(41.9 + i * 1.2), 4 * s, 0.6 * s);
    c.strokeStyle = "#8a5f42"; c.lineWidth = 0.3 * s;
    for (const [x, z] of [[74.8, 37.6], [47.7, 37.6], [74.8, 55]]) for (const r of [1.5, 2.5]) { c.beginPath(); c.arc(X(x), Z(z), r * s, 0, 7); c.stroke(); }
  });
  return map;
}

/** Light spilling out of the shops onto the pavement after dark. */
function spill(lamps: { value: number }, pools: Pool[]) {
  const at: number[] = [], uv: number[] = [], col: number[] = [], c = new THREE.Color();
  for (const [x, z, w, d, tint, by] of pools) { c.set(tint).multiplyScalar(by); for (const [a, b] of [[-0.5, 0], [-0.5, 1], [0.5, 0], [0.5, 0], [-0.5, 1], [0.5, 1]]) { at.push(x + a * w, 0.07, z + b * d); uv.push(a + 0.5, 1 - b); c.toArray(col, col.length); } }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    uniforms: { lamps }, transparent: true, depthWrite: false, vertexColors: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
    vertexShader: "varying vec2 at; varying vec3 c; void main(){ at = uv; c = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "uniform float lamps; varying vec2 at; varying vec3 c; void main(){ float x = smoothstep(0., .22, at.x) * smoothstep(1., .78, at.x); gl_FragColor = vec4(c * x * at.y * at.y * lamps, 0.); }",
  }));
  m.renderOrder = 3;
  return m;
}

/** Jay Street: two rows of shops under towers, a speeder lane, a drum-shaped bar and a diner. */
export function street(scene: THREE.Scene, lamps: { value: number }) {
  const u = kits(), { k, lit } = u, rnd = seeded(151), pools: Pool[] = [], staff: Staff[] = [];
  deck(scene, k, lit, STREET, openings(STREET), plates(STREET.x1 - STREET.x0, STREET.z1 - STREET.z0), rnd);
  const T = (x0: number, x1: number, z0: number, z1: number, from: number, to: number, r: number, c: number, crown?: Tower["crown"], fins = false): Tower => ({ at: [x0, x1, z0, z1], from, to, r, c, crown, fins });
  const [a, b, c, d, e] = BLOCKS;
  cityBlock(u, pools, staff, { x0: a.x0, back: a.z0, front: a.z1, c: SAND, podium: 5, shops: [{ kind: "bakery", name: "LEVAIN", w: 4.6, c: BRONZE, glow: AMBER }, { kind: "books", name: "STARFIELD\nLIBRARY", w: 5.2, c: 0x4f7f80, glow: CYAN }], towers: [T(33.5, 43, 23, 32.5, 5, 9.8, 2.2, SAND), T(35, 41.5, 23.6, 30, 9.8, 15.5, 2.6, PALE, "dome")], signs: [[33, 7.4, 4, GREEN]] }, 3);
  cityBlock(u, pools, staff, { x0: b.x0, back: b.z0, front: b.z1, c: PALE, podium: 7.6, shops: [{ kind: "flowers", name: "FLOWERS", w: 5.6, c: 0x5f8f6b, glow: GREEN }, { kind: "records", name: "IMPALA\nRECORDS", w: 5.8, c: 0xa04a34, glow: ORANGE }, { kind: "droids", name: "AGILITY\nROBOTICS", w: 5.6, c: 0x5a6a80, glow: CYAN }], towers: [T(53.5, 61.5, 23, 31.5, 7.6, 15.4, 2.4, SLATE, "spire", true), T(63.5, 71, 23.4, 33, 7.6, 11, 2.8, SAND, "pad")], signs: [[53.2, 7.6, 5, RED], [71.7, 6.8, 4, AMBER]] }, 5);
  cityBlock(u, pools, staff, { x0: c.x0, back: c.z0, front: c.z1, c: SLATE, podium: 7.6, shops: [{ kind: "holo", name: "CINEMA", w: 6, c: 0x7a3a34, glow: AMBER }, { kind: "coffee", name: "COFFEE", w: 5.6, c: 0x4a6a60, glow: WARM }, { kind: "cantina", name: "PECULIAR\nPUB", w: 7, c: 0x8a5a3a, glow: ORANGE }, { kind: "barber", name: "DAVE'S", w: 5, pole: true, c: 0x4f7f90, glow: CYAN }], towers: [T(80, 88.5, 23, 32, 7.6, 12.6, 3, PALE, "drum"), T(90.6, 98, 23, 31, 7.6, 17.6, 1.4, BRONZE, "spire", true), T(99.6, 104.6, 23.4, 32, 7.6, 10.2, 2.2, SAND)], signs: [[79.6, 7.2, 4, CYAN], [104.4, 6.8, 4, RED]] }, 8);
  // The second row stays low enough to see over.
  cityBlock(u, pools, staff, { x0: d.x0, back: d.z0, front: d.z1, c: SAND, podium: 5, shops: [{ kind: "noodles", name: "SOBAYA", w: 5.8, c: 0xa04a34, glow: RED }, { kind: "deli", name: "MARKET", w: 5.6, c: 0x5f7f5a, glow: GREEN }, { kind: "books", name: "ARCHIVE", w: 5.6, c: 0x5a6a80, glow: CYAN }], towers: [], signs: [[71.5, 6.2, 3, AMBER]] }, 13);
  cityBlock(u, pools, staff, { x0: e.x0, back: e.z0, front: e.z1, c: PALE, podium: 5, shops: [{ kind: "barber", name: "TAILOR", w: 5, c: 0x6a5a4a, glow: WARM }, { kind: "bakery", name: "SWEETS", w: 5.4, c: 0xb06a4a, glow: ORANGE }, { kind: "flowers", name: "GARDEN", w: 5.6, c: 0x5f8f6b, glow: GREEN }], towers: [], signs: [[79.6, 6.2, 3, CYAN]] }, 17);
  drumBar(u, BAR.x, BAR.z); diner(u, DINER.x, DINER.z);
  pools.push([BAR.x + 2, BAR.z + 3, 7, 5, ORANGE, 0.4], [DINER.x, DINER.z + 2.4, 10, 4, AMBER, 0.35]);
  skybridge(k, lit, 72, 79, 5.4, 28.5, "x"); skybridge(k, lit, 45, 52.4, 5.4, 27.5, "x");
  // Lit edges along the lane.
  for (let x = STREET.x0 + 2; x < STREET.x1 - 2; x += 3) for (const z of [ROAD.z0 - 0.15, ROAD.z1 + 0.15]) if (!CROSSINGS.some((p) => Math.abs(p - x) < 2.6)) lit.box(2.2, 0.05, 0.12, AMBER, { at: [x, 0.06, z] });
  // A fruit cart under a round canopy.
  { const { x, z } = CART;
    k.add(new THREE.CylinderGeometry(1.5, 1.4, 0.95, 16, 1, false, -1.9, 3.8), 0x6a5a58, { at: [x, 0.48, z] }).add(new THREE.CylinderGeometry(1.62, 1.62, 0.08, 18), 0xd9c49a, { at: [x, 0.99, z] }).bar([x, 0, z - 0.9], [x, 2.9, z - 0.9], 0.1, 0.08, STEEL, 6).add(new THREE.CylinderGeometry(0.5, 2.1, 0.5, 16), 0xb8563c, { at: [x, 2.9, z] });
    lit.add(new THREE.CylinderGeometry(2.14, 2.14, 0.05, 16, 1, true), AMBER, { at: [x, 2.6, z] });
    for (let i = 0; i < 12; i++) { const t = -1.5 + (i / 11) * 3; k.add(new THREE.IcosahedronGeometry(0.16, 0), [0xf08a3c, 0x8fbf4a, 0xd9402e, 0x6fc0c8, 0xf0cf4a][i % 5], { at: [x + Math.sin(t) * 1.25, 1.15, z + Math.cos(t) * 1.25] }); } }
  for (const { x, z } of TABLES) {
    k.add(new THREE.CylinderGeometry(0.62, 0.62, 0.08, 14), SLATE, { at: [x, 0.78, z] }).bar([x, 0, z], [x, 0.78, z], 0.16, 0.08, DARK, 8);
    lit.add(new THREE.CylinderGeometry(0.63, 0.63, 0.03, 14, 1, true), AMBER, { at: [x, 0.78, z] }).add(new THREE.CylinderGeometry(0.1, 0.1, 0.2, 8), WARM, { at: [x, 0.9, z] });
    for (const s of [-1, 1]) k.add(new THREE.CylinderGeometry(0.26, 0.2, 0.46, 10), shade(BRONZE, 0.9), { at: [x + s * 0.95, 0.23, z] });
  }
  astromech(k, lit, 57.4, 36.6, 0.4, 0x3f6fd0); astromech(k, lit, 84, 36.8, -0.3, 0xd9583c); mouse(k, 71.6, 37, 1.2); gonk(k, lit, 51, 36.8, 0.9);
  dress(k, lit, STREET, rnd);
  scene.add(finish(lamps, u), spill(lamps, pools));
  return { staff, ...lane(scene, lamps) };
}

/** Speeders of different makes going up one side of the lane and back down the other. */
function lane(scene: THREE.Scene, lamps: { value: number }) {
  const mid = (ROAD.z0 + ROAD.z1) / 2, S = SPEEDERS, paint = painted({ vertexColors: true }), shine = glow(lamps, 0xffffff, { vertexColors: true });
  const fleet: [Speeder, number, number][] = [[S.taxi, 0xe2ab2c, 0.15], [S.coupe, 0xa32c34, 0.1], [S.airbus, 0xb8563c, 0.2], [S.racer, 0xe8b830, 0.1], [S.patrol, 0, 0.25], [S.runabout, 0x7fb0a8, 0.1]];
  const rad = 1.95, left = 34.4, long = 75, lap = 2 * long + 2 * Math.PI * rad;
  const vans = fleet.map(([make, c, y], i) => {
    const k = new Kit(), lit = new Kit(), body = new THREE.Group();
    make(k, lit, c);
    body.add(k.mesh(paint), new THREE.Mesh(lit.geometry(), shine));
    scene.add(body);
    return { s: (i * lap) / fleet.length, v: 5, x: 0, z: 0, y, body };
  });
  const spot = (s: number) => {
    const d = ((s % lap) + lap) % lap, bend = Math.PI * rad;
    if (d < long) return { x: left + d, z: mid + rad, a: 0 };
    if (d < long + bend) { const t = (d - long) / rad; return { x: left + long + Math.sin(t) * rad, z: mid + Math.cos(t) * rad, a: t }; }
    if (d < 2 * long + bend) return { x: left + long - (d - long - bend), z: mid - rad, a: Math.PI };
    const t = (d - 2 * long - bend) / rad; return { x: left - Math.sin(t) * rad, z: mid - Math.cos(t) * rad, a: Math.PI + t };
  };
  return {
    vans: vans as Vec[],
    /** Speeders wait for anyone standing in the road ahead, and for each other. */
    update(t: number, dt: number, people: Vec[]) {
      vans.forEach((v, i) => {
        const now = spot(v.s), ahead = spot(v.s + 3.9), front = vans[(i + 1) % vans.length], gap = (((front.s - v.s) % lap) + lap) % lap;
        const wait = gap < 8 || people.some((p) => Math.hypot(p.x - ahead.x, p.z - ahead.z) < 2.1);
        v.v += ((wait ? 0 : 5) - v.v) * (1 - Math.exp(-(wait ? 9 : 2) * dt));
        v.s += v.v * dt; v.x = now.x; v.z = now.z;
        v.body.position.set(now.x, v.y + Math.sin(t * 2.2 + i * 2) * 0.05, now.z);
        v.body.rotation.y = now.a;
      });
    },
  };
}
