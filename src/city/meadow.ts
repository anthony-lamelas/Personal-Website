import * as THREE from "three";
import { dress } from "./dress";
import { BANDSTAND, MEADOW, POND } from "./layout";
import { AMBER, CORAL, CYAN, LEAF, PALE, STONE, TEAL, box, deck, openings, pieces, water } from "./parts";
import { Kit, canvasTexture, painted, seeded } from "./toon";

/** The way through the park: from the garden bridge past the bandstand, and round the pond. */
const PATHS: [number, number][][] = [
  [[102, -30], [112, -29], [121, -28.4], [129, -33], [128, -43], [130, -53], [137, -57.4], [146, -52], [147, -43], [139, -36.4], [129, -33]],
  [[112, -16], [112, -29], [108, -38], [107, -44]], [[121, -28.4], [121, -33]], [[108, -38], [112.4, -42.6], [117, -44.8], [122.4, -44.6], [128, -43]], [[117, -44.8], [117, -47]],
];
function grass(w: number, d: number) {
  const s = 32, rnd = seeded(171), X = (v: number) => (v - MEADOW.x0) * s, Z = (v: number) => (v - MEADOW.z0) * s;
  return canvasTexture(w * s, d * s, (c) => {
    c.fillStyle = "#5d8f4e"; c.fillRect(0, 0, w * s, d * s);
    for (let i = 0; i < 420; i++) { c.fillStyle = ["#548546", "#699b56", "#5f9350"][i % 3]; c.beginPath(); c.ellipse(rnd() * w * s, rnd() * d * s, (0.5 + rnd() * 1.6) * s, (0.3 + rnd() * 0.8) * s, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 2600; i++) { c.fillStyle = i % 2 ? "#79ab5e" : "#4b7a40"; c.fillRect(rnd() * w * s, rnd() * d * s, 2, 4); }
    c.lineCap = c.lineJoin = "round";
    for (const [wide, color] of [[2.5, "#8d7a63"], [2.1, "#d2b48c"]] as const) for (const p of PATHS) { c.strokeStyle = color; c.lineWidth = wide * s; c.beginPath(); p.forEach(([x, z], i) => (i ? c.lineTo(X(x), Z(z)) : c.moveTo(X(x), Z(z)))); c.stroke(); }
    for (let i = 0; i < 700; i++) { const p = PATHS[i % 3], n = Math.floor(rnd() * (p.length - 1)), t = rnd(); c.fillStyle = i % 2 ? "#c2a27a" : "#e0c8a0"; c.fillRect(X(p[n][0] + (p[n + 1][0] - p[n][0]) * t + (rnd() - 0.5) * 1.6), Z(p[n][1] + (p[n + 1][1] - p[n][1]) * t + (rnd() - 0.5) * 1.6), 4, 3); }
    // Flower patches.
    for (let i = 0; i < 26; i++) { const x = rnd() * w * s, z = rnd() * d * s, tint = ["#ff9d7a", "#ffe08a", "#f3f0ff", "#e98aa8"][i % 4]; for (let j = 0; j < 22; j++) { c.fillStyle = tint; c.fillRect(x + (rnd() - 0.5) * 2.4 * s, z + (rnd() - 0.5) * 1.6 * s, 4, 4); } }
  });
}

/** A park on the roofs: pond, ducks, bandstand, picnic blankets and kites. */
export function meadow(scene: THREE.Scene, lamps: { value: number }, time: { value: number }) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(173);
  deck(scene, k, lit, MEADOW, openings(MEADOW), grass(MEADOW.x1 - MEADOW.x0, MEADOW.z1 - MEADOW.z0), rnd);
  const { x, z, r } = POND;
  for (let i = 0; i < 40; i++) { const a = (i / 40) * 6.283, s = 0.5 + rnd() * 0.35; k.add(new THREE.IcosahedronGeometry(s, 0), [STONE, 0x9a8a86, 0xb5a59b][i % 3], { at: [x + Math.cos(a) * (r + 0.15), 0.12, z + Math.sin(a) * (r + 0.15)], scale: [1, 0.6, 1], turn: [0, a, 0] }); }
  for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, d = r - 0.6 - rnd() * 2.2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (i % 3) k.add(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 9), LEAF[i % 3], { at: [px, 0.31, pz] }); else for (let j = 0; j < 4; j++) k.bar([px + j * 0.12, 0.2, pz], [px + j * 0.16, 1.1 + rnd() * 0.5, pz + 0.1], 0.03, 0.02, LEAF[1], 4).bar([px + j * 0.155, 1, pz + 0.09], [px + j * 0.16, 1.3, pz + 0.1], 0.05, 0.05, 0x7a4c33, 5); }
  scene.add(water(time, x, z, r));
  // Bandstand.
  const b = BANDSTAND;
  k.add(new THREE.CylinderGeometry(b.r, b.r + 0.2, 0.6, 28), STONE, { at: [b.x, 0.3, b.z] }).add(new THREE.CylinderGeometry(b.r - 0.2, b.r - 0.2, 0.1, 28), 0x6d7086, { at: [b.x, 0.63, b.z] });
  lit.add(new THREE.CylinderGeometry(b.r + 0.14, b.r + 0.16, 0.08, 28, 1, true), CYAN, { at: [b.x, 0.4, b.z] }).add(new THREE.CylinderGeometry(b.r + 0.52, b.r + 0.52, 0.08, 32, 1, true), AMBER, { at: [b.x, 3.78, b.z] });
  for (let i = 0; i < 4; i++) { const a = ((i + 0.5) / 4) * 6.283, sx = Math.sin(a), sz = Math.cos(a), d = b.r - 0.25; k.bar([b.x + sx * d, 0.6, b.z + sz * d], [b.x + sx * (d - 0.4), 3.8, b.z + sz * (d - 0.4)], 0.16, 0.09, PALE, 8); }
  k.add(new THREE.CylinderGeometry(b.r + 0.35, b.r + 0.5, 0.22, 32), PALE, { at: [b.x, 3.86, b.z] }).add(new THREE.CylinderGeometry(b.r * 0.4, b.r * 0.86, 0.5, 28), CORAL, { at: [b.x, 4.2, b.z] }).add(new THREE.CylinderGeometry(0.25, b.r * 0.34, 0.35, 20), PALE, { at: [b.x, 4.6, b.z] });
  // Picnic blankets.
  BLANKETS.forEach(({ x: px, z: pz }, n) => {
    k.add(box(2.2, 0.05, 2.2, 0.02), [CORAL, TEAL, 0xe0ac38][n % 3], { at: [px, 0.03, pz] }).add(box(1.8, 0.05, 1.8, 0.02), 0xf0e2c8, { at: [px, 0.045, pz] });
    k.add(box(0.5, 0.3, 0.34, 0.06), 0xa9764a, { at: [px + 0.1, 0.2, pz - 0.1] }).add(new THREE.SphereGeometry(0.1, 7, 5), 0xd2502f, { at: [px + 0.55, 0.14, pz + 0.3] });
  });
  dress(k, lit, MEADOW, rnd);
  scene.add(pieces(k, lit, lamps));

  // Ducks.
  const duck = new Kit().add(new THREE.SphereGeometry(0.24, 9, 7), 0xf3ecdc, { scale: [0.8, 0.7, 1.25] }).add(new THREE.SphereGeometry(0.13, 8, 6), 0x3f7a56, { at: [0, 0.27, 0.24] }).box(0.09, 0.05, 0.14, 0xe8a035, { at: [0, 0.25, 0.4] }).add(new THREE.ConeGeometry(0.09, 0.22, 5), 0xd8cdb8, { at: [0, 0.12, -0.33], turn: [-1, 0, 0] });
  const ducks = new THREE.InstancedMesh(duck.geometry(), painted({ vertexColors: true }), 6), o = new THREE.Object3D();
  ducks.castShadow = true;
  ducks.frustumCulled = false;
  scene.add(ducks);
  // Kites on long strings.
  const kites = KITES.map(({ x: px, z: pz }, i) => {
    const c = new Kit(), tint = [CORAL, 0xe0ac38, TEAL][i % 3];
    const flat = (pts: number[][], color: number) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([...pts.flat(), ...[...pts].reverse().flat()], 3)); g.computeVertexNormals(); c.add(g, color); };
    flat([[0, 1, 0], [-0.75, 0.25, 0], [0, 0.25, 0.12]], tint); flat([[0, 1, 0], [0, 0.25, 0.12], [0.75, 0.25, 0]], 0xf0e2c8);
    flat([[-0.75, 0.25, 0], [0, -1, 0], [0, 0.25, 0.12]], 0xf0e2c8); flat([[0, 0.25, 0.12], [0, -1, 0], [0.75, 0.25, 0]], tint);
    for (let j = 0; j < 5; j++) c.box(0.26, 0.12, 0.04, j % 2 ? tint : CYAN, { at: [Math.sin(j) * 0.14, -1.3 - j * 0.35, 0] });
    const kite = c.mesh(painted({ vertexColors: true })), line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xf0e2c8 }));
    kite.scale.setScalar(1.25);
    line.frustumCulled = false;
    scene.add(kite, line);
    return { kite, line, px, pz };
  });
  return (t: number) => {
    for (let i = 0; i < 6; i++) {
      const a = t * (0.1 + (i % 3) * 0.03) + i * 1.05, d = 2.4 + (i % 3) * 1.5;
      o.position.set(x + Math.cos(a) * d, 0.33 + Math.sin(t * 2 + i) * 0.02, z + Math.sin(a) * d);
      o.rotation.y = -a;
      o.updateMatrix();
      ducks.setMatrixAt(i, o.matrix);
    }
    ducks.instanceMatrix.needsUpdate = true;
    kites.forEach(({ kite, line, px, pz }, i) => {
      const y = 7.4 + i * 0.8 + Math.sin(t * 0.8 + i * 2) * 0.9, kx = px - 3 + Math.sin(t * 0.5 + i) * 1.6, kz = pz - 4 + Math.cos(t * 0.37 + i) * 1.1;
      kite.position.set(kx, y, kz);
      kite.rotation.set(-0.35, 0.78, Math.sin(t * 1.3 + i) * 0.3);
      const p = line.geometry.attributes.position;
      p.setXYZ(0, px, 1.5, pz); p.setXYZ(1, kx, y, kz); p.needsUpdate = true;
    });
  };
}
export const BLANKETS = [{ x: 151, z: -37 }, { x: 150.4, z: -56.6 }, { x: 143, z: -27 }];
/** Where the people holding the kites stand. */
export const KITES = [{ x: 134, z: -26 }, { x: 142, z: -31.4 }, { x: 117, z: -21.6 }];
