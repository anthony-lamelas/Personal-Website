import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { DOME, GARDEN, HARBOUR, atSea, MARKET, MEADOW, PARK, PIER, PLAZA, QUARTER, SIGNAL, SKYPORT, SPIRE, STATION, STREET } from "./layout";
import { SIDES, facing } from "./facing";
import { LOOP } from "./rail";
import { Kit, canvasTexture, glow, seeded, toon } from "./toon";

/** Corners in one box, as the kit stores it. */
const BOX = 36;
type Lamps = { value: number };
type Tier = { w: number; from: number; to: number; round?: boolean; taper?: number };

/** One tower: stacked tiers measured down from its roof at y = 0, with window rows at a steady real-world size. */
function tower(tiers: Tier[], width: number) {
  const parts = tiers.map(({ w, from, to, round, taper = 1 }) => {
    const h = from - to;
    const g = round ? new THREE.CylinderGeometry((w / 2) * taper, w / 2, h, 16) : new THREE.CylinderGeometry((w / Math.SQRT2) * taper, w / Math.SQRT2, h, 4).rotateY(Math.PI / 4);
    const n = g.toNonIndexed();
    if (!round) n.computeVertexNormals();
    n.translate(0, (from + to) / 2, 0);
    const uv = n.attributes.uv, p = n.attributes.position, nr = n.attributes.normal;
    const around = (round ? Math.PI : 4) * w * width;
    for (let i = 0; i < uv.count; i++) {
      if (Math.abs(nr.getY(i)) > 0.8) uv.setXY(i, 0.002, 0.002);
      else uv.setXY(i, Math.round(around / 6.4) * uv.getX(i), p.getY(i) / 12.8);
    }
    return n;
  });
  return mergeGeometries(parts);
}

const SHAPES: Tier[][] = [
  [{ w: 0.5, from: 0, to: -1.2 }, { w: 0.82, from: -1.2, to: -9 }, { w: 1, from: -9, to: -60 }, { w: 1.08, from: -9, to: -9.7 }, { w: 1.08, from: -24, to: -24.8 }],
  [{ w: 0.3, from: 1.4, to: 0, round: true, taper: 0.1 }, { w: 0.8, from: 0, to: -0.7, round: true, taper: 0.6 }, { w: 0.92, from: -0.7, to: -60, round: true }, { w: 1.04, from: -4, to: -4.8, round: true }, { w: 1.04, from: -16, to: -16.8, round: true }],
  [{ w: 0.05, from: 7, to: 0 }, { w: 0.4, from: 1.6, to: 0, taper: 0.4 }, { w: 0.62, from: 0, to: -5 }, { w: 0.8, from: -5, to: -14 }, { w: 1, from: -14, to: -60 }],
  [{ w: 1.06, from: 0, to: -1 }, { w: 1, from: -1, to: -60 }, { w: 0.34, from: 0.9, to: 0 }],
];

/** True when a tower rising above walking height at this spot would stand in a district, or between it and a camera on this side. */
function inTheWay(x: number, z: number, [sx, sz]: [number, number]) {
  const reach = 17;
  const rects = [PARK, QUARTER, STATION, PIER, HARBOUR, MEADOW, PLAZA, SKYPORT, STREET, LOOP, ...[GARDEN, MARKET, SIGNAL, { ...DOME, r: 9 }].map((c) => ({ x0: c.x - c.r, x1: c.x + c.r, z0: c.z - c.r, z1: c.z + c.r }))];
  return rects.some((r) => x > r.x0 - (sx < 0 ? reach : 5) && x < r.x1 + (sx > 0 ? reach : 5) && z > r.z0 - (sz < 0 ? reach : 5) && z < r.z1 + (sz > 0 ? reach : 5));
}

/** Lets each tower stand at a different height for each camera angle, gliding between them as the view turns. */
function rising<M extends THREE.Material>(m: M) {
  const before = m.onBeforeCompile, key = `${m.customProgramCacheKey()} rising`;
  m.onBeforeCompile = (s, r) => {
    before.call(m, s, r);
    s.uniforms.facing = facing;
    s.vertexShader = "attribute vec4 rise; uniform vec4 facing;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.y += dot(rise, facing);");
  };
  m.customProgramCacheKey = () => key;
  return m;
}

/** Under a deck, where nobody would ever see it. */
const hidden = (x: number, z: number) => [PARK, QUARTER, STATION, HARBOUR, MEADOW, PLAZA, SKYPORT, STREET].some((r) => x > r.x0 + 1 && x < r.x1 - 1 && z > r.z0 + 1 && z < r.z1 - 1);

export function skyline(lamps: Lamps) {
  const rnd = seeded(11), group = new THREE.Group();
  const windows = canvasTexture(128, 256, (c) => {
    c.fillStyle = "#000";
    c.fillRect(0, 0, 128, 256);
    for (let y = 6; y < 256; y += 12) {
      const busy = rnd() * 0.75;
      for (let x = 4; x < 128; x += 8) {
        if (rnd() > busy) continue;
        c.fillStyle = ["#ffbe5e", "#ffa347", "#ffd890", "#e8823c"][Math.floor(rnd() * 4)];
        c.fillRect(x, y, 4, 7);
      }
    }
  });
  windows.wrapS = windows.wrapT = THREE.RepeatWrapping;
  const facade = () => {
    const m = toon({ emissive: 0xffffff, emissiveMap: windows });
    m.onBeforeCompile = (s) => {
      s.uniforms.lamps = lamps;
      s.fragmentShader = "uniform float lamps;\n" + s.fragmentShader.replace(
        "#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= lamps * .95;");
    };
    return m;
  };
  const mat = facade(), near = rising(facade());

  const colors = [0x6d4f5c, 0x5b4657, 0x7c5658, 0x4d4456, 0x85615a];
  const spots: { x: number; z: number; w: number; top: number; rise: number[]; kind: number; c: number }[] = [];
  for (let gx = -23; gx <= 27; gx++) for (let gz = -29; gz <= 14; gz++) {
    if (rnd() < 0.16) continue;
    const x = gx * 7.5 + (rnd() - 0.5) * 3.4, z = gz * 7.5 + (rnd() - 0.5) * 3.4;
    // Towers beyond the walkways may rise past them; those in front stay low so they never block the view. Which is which depends on the camera angle.
    const w = 3 + rnd() * 2.8, tall = rnd() > 0.75, roll = rnd();
    if (Math.hypot(x - SPIRE.x, z - SPIRE.z) < 8 || hidden(x, z) || atSea({ x, z })) continue;
    const tops = SIDES.map((side) => (tall && !inTheWay(x, z, side) ? roll * 12 : -9 - roll * 22));
    spots.push({ x, z, w, top: tops[0], rise: tops.map((t) => t - tops[0]), kind: Math.floor(rnd() * 4), c: colors[Math.floor(rnd() * 5)] });
  }
  const m = new THREE.Matrix4(), col = new THREE.Color();
  SHAPES.forEach((shape, kind) => {
    const list = spots.filter((s) => s.kind === kind), body = tower(shape, 4.4);
    body.setAttribute("rise", new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap((s) => s.rise)), 4));
    const mesh = new THREE.InstancedMesh(body, near, list.length);
    list.forEach((s, i) => {
      mesh.setMatrixAt(i, m.makeScale(s.w, 1, s.w).setPosition(s.x, s.top, s.z));
      mesh.setColorAt(i, col.set(s.c));
    });
    group.add(mesh);
  });

  // Bigger towers all the way out, only for the lower view.
  const far = new THREE.Group(), more = seeded(47);
  const outer: Omit<(typeof spots)[number], "rise">[] = [];
  for (let x = -440; x <= 470; x += 17) for (let z = -470; z <= 370; z += 17) {
    const beside = x > -180 && x < 212 && z > -226 && z < 112, w = 6 + more() * 6, up = more(), kind = Math.floor(more() * 4), c = colors[Math.floor(more() * 5)];
    const at = { x: x + (more() - 0.5) * 9, z: z + (more() - 0.5) * 9 };
    if (beside || more() < 0.2 || atSea(at)) continue;
    outer.push({ ...at, w, top: up > 0.9 ? 8 + more() * 24 : -34 + up * 40, kind, c });
  }
  SHAPES.forEach((shape, kind) => {
    const list = outer.filter((s) => s.kind === kind), mesh = new THREE.InstancedMesh(tower(shape, 9), mat, list.length);
    list.forEach((s, i) => {
      mesh.setMatrixAt(i, m.makeScale(s.w, 1.4, s.w).setPosition(s.x, s.top, s.z));
      mesh.setColorAt(i, col.set(s.c));
    });
    far.add(mesh);
  });
  far.visible = false;
  group.add(far);

  // Tall glowing signs, which go up and down with their tower.
  const signs = new Kit(), rise: number[] = [], tints = [0xff6d52, 0xff9345, 0x55e0bd, 0xff7f63, 0x4fc9d8];
  for (const s of spots) {
    if (s.kind === 1 || rnd() > 0.34) continue;
    const h = 4 + rnd() * 8, w = 0.9 + rnd() * 1.1, y = s.top - 14.8 - h / 2 - rnd() * 3, out = s.w / 2 + 0.08, side = rnd() > 0.5, c = tints[Math.floor(rnd() * 5)];
    const shift = (rnd() - 0.5) * s.w * 0.4;
    // One on the front and one on the back, so there's something to see from every angle.
    for (const o of [out, -out]) {
      signs.box(side ? 0.1 : w, h, side ? w : 0.1, c, { at: side ? [s.x + o, y, s.z + shift] : [s.x + shift, y, s.z + o] });
      signs.box(side ? 0.14 : w * 0.5, h * 0.05, side ? w * 0.5 : 0.14, 0xfff0d0, { at: side ? [s.x + o, y + h * 0.3, s.z + shift] : [s.x + shift, y + h * 0.3, s.z + o] });
    }
    for (let i = 0; i < 4 * BOX; i++) rise.push(...s.rise);
  }
  const boards = signs.geometry();
  boards.setAttribute("rise", new THREE.Float32BufferAttribute(rise, 4));
  group.add(new THREE.Mesh(boards, rising(glow(lamps, 0xffffff, { vertexColors: true }))));
  return { group, far };
}

export function traffic(lamps: Lamps) {
  const rnd = seeded(23), group = new THREE.Group(), LONG = 400;
  const paint = [0xd9583c, 0x4f8a86, 0xe8dcc8, 0x6f6480, 0xe0a03c];
  // Every lane keeps to a gap between the districts.
  const lanes = [{ x: true, at: 17, y: -6 }, { x: true, at: 20, y: -10 }, { x: true, at: -13, y: -11 }, { x: true, at: -95, y: -6 }, { x: true, at: -92.4, y: -10 }, { x: false, at: 14.9, y: -7 }, { x: false, at: -18.6, y: -5 }, { x: false, at: 24, y: -11 }, { x: false, at: -21.4, y: -10 }, { x: false, at: 99.6, y: -6 }],
    each = 13;
  const cars = Array.from({ length: lanes.length * each }, (_, i) => {
    const lane = lanes[i % lanes.length];
    return { ...lane, at2: lane.at + (rnd() - 0.5), y: lane.y + (rnd() - 0.5) * 0.6, s: (Math.floor(i / lanes.length) + rnd() * 0.6) * (LONG / each), v: (i % 2 ? 1 : -1) * (7 + (i % 7)) };
  });
  const box = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, r);
  const shape = new Kit().add(box(2.7, 0.42, 1.25, 0.18), 0xffffff).add(box(1.35, 0.42, 0.98, 0.17), 0x3b4356, { at: [-0.12, 0.34, 0] })
    .box(0.5, 0.1, 1.4, 0x8d8d96, { at: [-1.05, 0.02, 0] }).box(1.5, 0.12, 0.9, 0x55505c, { at: [0, -0.25, 0] }).geometry();
  const body = new THREE.InstancedMesh(shape, toon({ vertexColors: true }), cars.length);
  const lights = new THREE.InstancedMesh(
    new Kit().box(0.08, 0.14, 0.95, 0xff5530, { at: [-1.36, 0.02, 0] }).box(0.08, 0.12, 0.3, 0xfff0c8, { at: [1.35, 0, 0.36] }).box(0.08, 0.12, 0.3, 0xfff0c8, { at: [1.35, 0, -0.36] })
      .box(1.3, 0.05, 0.12, 0x9fe8ff, { at: [-2.1, -0.05, 0] }).geometry(),
    glow(lamps, 0xffffff, { vertexColors: true }), cars.length);
  const c = new THREE.Color(), d = new THREE.Object3D();
  cars.forEach((_, i) => body.setColorAt(i, c.set(paint[i % paint.length])));
  body.frustumCulled = lights.frustumCulled = false;
  group.add(body, lights);
  const update = (dt: number) => {
    cars.forEach((car, i) => {
      car.s = (car.s + car.v * dt + LONG) % LONG;
      const p = car.s - 210;
      d.position.set(car.x ? p + 35 : car.at2, car.y, car.x ? car.at2 : p);
      d.rotation.y = car.x ? (car.v > 0 ? 0 : Math.PI) : car.v > 0 ? -Math.PI / 2 : Math.PI / 2;
      d.updateMatrix();
      body.setMatrixAt(i, d.matrix);
      lights.setMatrixAt(i, d.matrix);
    });
    body.instanceMatrix.needsUpdate = lights.instanceMatrix.needsUpdate = true;
  };
  update(0);
  return { group, update };
}
