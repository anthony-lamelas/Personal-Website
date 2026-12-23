import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { Kit, canvasTexture, glow, seeded, toon } from "./toon";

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
  const mat = toon({ emissive: 0xffffff, emissiveMap: windows });
  mat.onBeforeCompile = (s) => {
    s.uniforms.lamps = lamps;
    s.fragmentShader = "uniform float lamps;\n" + s.fragmentShader.replace(
      "#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance *= lamps * .95;");
  };

  const colors = [0x6d4f5c, 0x5b4657, 0x7c5658, 0x4d4456, 0x85615a];
  const spots: { x: number; z: number; w: number; top: number; kind: number; c: number }[] = [];
  for (let gx = -14; gx <= 15; gx++) for (let gz = -18; gz <= 9; gz++) {
    if (rnd() < 0.16) continue;
    const x = gx * 7.5 + (rnd() - 0.5) * 3.4, z = gz * 7.5 + (rnd() - 0.5) * 3.4;
    // Towers beyond the walkways may rise past them; those in front stay low so they never block the view.
    const beyond = x < -27 || z < -84;
    spots.push({ x, z, w: 3 + rnd() * 2.8, top: beyond && rnd() > 0.75 ? rnd() * 12 : -9 - rnd() * 22, kind: Math.floor(rnd() * 4), c: colors[Math.floor(rnd() * 5)] });
  }
  const m = new THREE.Matrix4(), col = new THREE.Color();
  SHAPES.forEach((shape, kind) => {
    const list = spots.filter((s) => s.kind === kind);
    const mesh = new THREE.InstancedMesh(tower(shape, 4.4), mat, list.length);
    list.forEach((s, i) => {
      mesh.setMatrixAt(i, m.makeScale(s.w, 1, s.w).setPosition(s.x, s.top, s.z));
      mesh.setColorAt(i, col.set(s.c));
    });
    group.add(mesh);
  });

  // Tall glowing signs on the two sides you can see.
  const signs = new Kit(), tints = [0xff6d52, 0xff9345, 0x55e0bd, 0xff7f63, 0x4fc9d8];
  for (const s of spots) {
    if (s.kind === 1 || rnd() > 0.34) continue;
    const h = 4 + rnd() * 8, w = 0.9 + rnd() * 1.1, y = s.top - 14.8 - h / 2 - rnd() * 3, out = s.w / 2 + 0.08, side = rnd() > 0.5, c = tints[Math.floor(rnd() * 5)];
    const shift = (rnd() - 0.5) * s.w * 0.4;
    signs.box(side ? 0.1 : w, h, side ? w : 0.1, c, { at: side ? [s.x + out, y, s.z + shift] : [s.x + shift, y, s.z + out] });
    signs.box(side ? 0.14 : w * 0.5, h * 0.05, side ? w * 0.5 : 0.14, 0xfff0d0, { at: side ? [s.x + out, y + h * 0.3, s.z + shift] : [s.x + shift, y + h * 0.3, s.z + out] });
  }
  group.add(new THREE.Mesh(signs.geometry(), glow(lamps, 0xffffff, { vertexColors: true })));
  return group;
}

export function traffic(lamps: Lamps) {
  const rnd = seeded(23), group = new THREE.Group(), LOOP = 150;
  const paint = [0xd9583c, 0x4f8a86, 0xe8dcc8, 0x6f6480, 0xe0a03c];
  const lanes = [{ x: true, at: 17, y: -5 }, { x: true, at: 21, y: -9 }, { x: false, at: 18, y: -6 }, { x: false, at: -19, y: -5 }, { x: false, at: 23, y: -11 }, { x: false, at: -25, y: -10 }];
  const cars = Array.from({ length: 54 }, (_, i) => {
    const lane = lanes[i % lanes.length];
    return { ...lane, at2: lane.at + (rnd() - 0.5), y: lane.y + (rnd() - 0.5) * 0.6, s: (Math.floor(i / lanes.length) + rnd() * 0.6) * (LOOP / 9), v: (i % 2 ? 1 : -1) * (7 + (i % lanes.length)) };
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
      car.s = (car.s + car.v * dt + LOOP) % LOOP;
      const p = car.s - 100;
      d.position.set(car.x ? p + 25 : car.at2, car.y, car.x ? car.at2 : p);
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
