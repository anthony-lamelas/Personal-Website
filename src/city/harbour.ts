import * as THREE from "three";
import { dress } from "./dress";
import { HARBOUR, HUTS, PARASOLS, QUAYS, WHEEL } from "./layout";
import { letters } from "./letters";
import { AMBER, CORAL, COPPER, CYAN, DARK, PALE, STONE, TEAL, TRIM, box, deck, floor, loft, openings, paving, pieces, sheet } from "./parts";
import { Kit, canvasTexture, glow, seeded } from "./toon";
import { ALWAYS } from "./lighting";

const CREAM = 0xf0e2c8, SEA = -1.1;

/** Harbour: a beach and a boardwalk on a lake held up among the rooftops, with boats, a lighthouse and a big wheel. */
export function harbour(scene: THREE.Scene, lamps: { value: number }, time: { value: number }) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(161), q = QUAYS[0], b = HARBOUR, w = q.x0 - b.x0, d = b.z1 - b.z0, cx = (b.x0 + q.x0) / 2, cz = (b.z0 + b.z1) / 2;
  deck(scene, k, lit, q, [...openings(q), ...QUAYS.slice(1).map((p) => ({ side: "x0" as const, at: (p.z0 + p.z1) / 2, half: (p.z1 - p.z0) / 2 }))], paving(q.x1 - q.x0, q.z1 - q.z0, 81, (c, s) => {
    // Sand along the water, with a ragged edge and a few footprints.
    c.fillStyle = "#e6c48e";
    c.beginPath(); c.moveTo(0, 9 * s);
    for (let z = 9; z <= 50; z += 0.8) c.lineTo((8.6 + Math.sin(z * 0.7) * 0.5 + rnd() * 0.3) * s, z * s);
    c.lineTo(0, 50 * s); c.fill();
    for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? "#d8b27a" : "#f2d6a4"; c.fillRect(rnd() * 8 * s, (9.4 + rnd() * 40) * s, 0.12 * s, 0.09 * s); }
    c.fillStyle = "#cf6d48"; c.fillRect(17.6 * s, 0, 0.3 * s, 58 * s); c.fillStyle = "#4b8f8a"; c.fillRect(17.9 * s, 0, 0.3 * s, 58 * s);
  }, 36), rnd);
  // The lake: a lit basin whose front edge spills over the side.
  scene.add(sheet(time, new THREE.PlaneGeometry(w, d), cx, SEA, cz));
  k.box(w + 1, 5, d, DARK, { at: [cx - 0.5, SEA - 2.6, cz] }).box(w + 1.6, 0.6, 0.7, PALE, { at: [cx - 0.5, SEA - 0.1, b.z1 + 0.35] }).box(0.8, 1.2, d + 1, STONE, { at: [b.x0 - 0.4, SEA, cz] }).box(w + 1, 1.2, 0.8, STONE, { at: [cx - 0.5, SEA, b.z0 - 0.4] });
  k.box(w - 8, 56, d - 8, 0x5f4c55, { at: [cx, -33, cz] });
  for (let i = 0; i < 23; i++) lit.box(1.3, 1.5, 0.1, 0xf09a3e, { at: [b.x0 + 2.3 + i * 2.3, SEA - 3, b.z1 + 0.05] });
  const fall = canvasTexture(64, 64, (c) => { c.fillStyle = "#3fa9ab"; c.fillRect(0, 0, 64, 64); for (let i = 0; i < 46; i++) { c.fillStyle = ["#7fd4d2", "#d9f4ee", "#2f8f94"][i % 3]; c.fillRect(Math.floor(rnd() * 64), Math.floor(rnd() * 64), 2, 8 + rnd() * 22); } });
  fall.wrapS = fall.wrapT = THREE.RepeatWrapping;
  fall.repeat.set(3, 3);
  for (const x of [-92, -74, -57]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(7, 30), glow(ALWAYS, 0xd8d0d8, { map: fall }));
    m.position.set(x, SEA - 14.8, b.z1 + 0.8);
    scene.add(m);
    k.box(0.6, 0.9, 1.2, COPPER, { at: [x - 3.8, SEA, b.z1 + 0.4] }).box(0.6, 0.9, 1.2, COPPER, { at: [x + 3.8, SEA, b.z1 + 0.4] });
  }
  // Wooden piers on posts.
  QUAYS.slice(1).forEach((p, i) => {
    const pw = p.x1 - p.x0, pd = p.z1 - p.z0, x = (p.x0 + p.x1) / 2, z = (p.z0 + p.z1) / 2;
    scene.add(floor(new THREE.PlaneGeometry(pw, pd), canvasTexture(pw * 36, pd * 36, (c) => {
      for (let j = 0; j * 0.4 < pw; j++) { c.fillStyle = ["#a07a58", "#94704f", "#ab8562"][(j * 7) % 3]; c.fillRect(j * 14.4, 0, 14.4, pd * 36); c.fillStyle = "#6b4d3a"; c.fillRect(j * 14.4, 0, 1.6, pd * 36); }
    }), x, 0.01, z));
    k.box(pw, 0.3, pd, 0x7a5138, { at: [x, -0.16, z] });
    for (let a = p.x0 + 0.5; a < p.x1; a += 3) for (const s of [p.z0 + 0.3, p.z1 - 0.3]) { k.bar([a, SEA - 0.4, s], [a, 0.75, s], 0.15, 0.13, 0x6b4a34, 7).add(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 7), CREAM, { at: [a, 0.77, s] }); }
    for (const s of [p.z0 + 0.3, p.z1 - 0.3]) { if (i === 0 && s < 0) continue; k.bar([p.x0 + 0.5, 0.6, s], [p.x1 - 0.4, 0.6, s], 0.035, 0.035, 0xd9c08a, 5); }
  });
  PARASOLS.forEach(({ x, z }, i) => {
    k.bar([x, 0, z], [x + 0.2, 2.3, z], 0.05, 0.04, CREAM, 6);
    for (let j = 0; j < 8; j++) k.add(new THREE.CylinderGeometry(0.02, 1.5, 0.55, 1, 1, true, (j / 8) * 6.283, 0.8), j % 2 ? CREAM : [CORAL, TEAL, 0xe0ac38][i % 3], { at: [x + 0.2, 2.35, z], turn: [0, 0, -0.1] });
    k.add(box(0.75, 0.1, 1.8, 0.03), [TEAL, CORAL][i % 2], { at: [x - 0.55, 0.3, z + 0.3], turn: [-0.08, 0, 0] }).box(0.7, 0.24, 1.6, DARK, { at: [x - 0.55, 0.13, z + 0.3] });
  });
  HUTS.forEach(({ x, z, s, c }, i) => {
    k.box(s, 2.3, s, c, { at: [x, 1.15, z] }).add(new THREE.ConeGeometry(s * 0.98, 1.3, 4).rotateY(Math.PI / 4), 0xd9b56a, { at: [x, 2.95, z] }).box(s + 0.1, 0.4, s + 0.1, CREAM, { at: [x, 0.2, z] });
    lit.box(1.5, 0.9, 0.05, 0xffd48a, { at: [x, 1.5, z + s / 2 + 0.02] }).box(0.05, 0.9, 1.5, 0xffd48a, { at: [x + s / 2 + 0.02, 1.5, z] });
    k.box(1.8, 0.09, 0.5, 0xb98a5a, { at: [x, 1.02, z + s / 2 + 0.2] });
    letters(lit, i ? "ICES" : "SURF", x, 2.12, z + s / 2 + 0.05, 0.07, 0xfff0c8);
    if (!i) for (let j = 0; j < 3; j++) k.add(new THREE.SphereGeometry(1, 10, 6), [CORAL, CREAM, 0xe0ac38][j], { at: [x + s / 2 + 0.25, 1.1, z - 0.9 + j * 0.55], scale: [0.07, 1.1, 0.23], turn: [0, 0, -0.12] });
  });
  // Lighthouse on its own rock.
  const lx = -84, lz = 6;
  k.add(new THREE.CylinderGeometry(3, 4, 1.6, 9), 0x7d6a6a, { at: [lx, SEA + 0.5, lz] });
  for (let i = 0; i < 6; i++) k.add(new THREE.CylinderGeometry(1.75 - i * 0.14, 1.89 - i * 0.14, 1.6, 16), i % 2 ? CORAL : CREAM, { at: [lx, 1 + i * 1.6, lz] });
  k.add(new THREE.CylinderGeometry(1.6, 1.3, 0.3, 16), DARK, { at: [lx, 9.9, lz] }).add(new THREE.ConeGeometry(1.35, 1.1, 14), COPPER, { at: [lx, 12, lz] });
  lit.add(new THREE.CylinderGeometry(0.85, 0.85, 1.4, 12), 0xffe6a0, { at: [lx, 10.75, lz] });
  // The wheel's legs and landing stage.
  const { x: wx, z: wz, r: R } = WHEEL, hub = R + 1.5, side = Math.SQRT1_2;
  k.add(new THREE.CylinderGeometry(4.6, 5, 1.6, 20), TRIM, { at: [wx, SEA + 0.3, wz] }).add(new THREE.CylinderGeometry(4.7, 4.7, 0.16, 20), PALE, { at: [wx, 0.08, wz] });
  for (const s of [-1, 1]) for (const a of [-1, 1]) k.bar([wx + side * (s * 1.1 + a * 3), 0, wz + side * (s * 1.1 - a * 3)], [wx + side * s * 0.9, hub, wz + side * s * 0.9], 0.2, 0.14, TEAL, 7);
  dress(k, lit, b, rnd);
  scene.add(pieces(k, lit, lamps));

  // The wheel faces the camera square on.
  const wheel = new THREE.Group(), turning = new THREE.Group(), a = new Kit(), e = new Kit(), N = 12;
  for (const s of [-0.75, 0.75]) {
    a.add(new THREE.TorusGeometry(R, 0.12, 6, 48), CREAM, { at: [0, 0, s] }).add(new THREE.TorusGeometry(R * 0.55, 0.07, 5, 36), TEAL, { at: [0, 0, s] });
    for (let i = 0; i < N; i++) { const t = (i / N) * 6.283; a.bar([0, 0, s], [Math.cos(t) * R, Math.sin(t) * R, s], 0.07, 0.05, CORAL, 5); }
  }
  for (let i = 0; i < 48; i++) { const t = (i / 48) * 6.283; e.box(0.24, 0.24, 0.12, [AMBER, CYAN, 0xff7a5a, 0xfff0c8][i % 4], { at: [Math.cos(t) * R, Math.sin(t) * R, 0.88], turn: [0, 0, t] }); }
  a.bar([0, 0, -1.2], [0, 0, 1.2], 0.5, 0.5, COPPER, 14);
  e.add(new THREE.CylinderGeometry(0.34, 0.34, 0.1, 12), 0xffd890, { at: [0, 0, 1.24], turn: [Math.PI / 2, 0, 0] });
  turning.add(pieces(a, e, lamps));
  const cabins = Array.from({ length: N }, (_, i) => {
    const c = new Kit(), g = new Kit(), tint = [CORAL, TEAL, 0xe0ac38, 0x8a5d74][i % 4];
    c.add(box(1.4, 0.75, 1.2, 0.2), tint, { at: [0, -0.95, 0] }).add(box(1.5, 0.16, 1.3, 0.06), CREAM, { at: [0, 0, 0] });
    for (const s of [-0.6, 0.6]) c.box(0.08, 0.9, 1.1, DARK, { at: [s, -0.4, 0] });
    g.box(1.1, 0.42, 0.9, 0xffd48a, { at: [0, -0.34, 0] });
    const cabin = pieces(c, g, lamps);
    wheel.add(cabin);
    return cabin;
  });
  wheel.add(turning);
  wheel.position.set(wx, hub, wz);
  wheel.rotation.y = Math.PI / 4;
  scene.add(wheel);
  // The lighthouse beam.
  const fade = canvasTexture(64, 4, (c) => { const g = c.createLinearGradient(0, 0, 64, 0); g.addColorStop(0, "rgba(255,235,180,.5)"); g.addColorStop(1, "rgba(255,235,180,0)"); c.fillStyle = g; c.fillRect(0, 0, 64, 4); });
  const beam = new THREE.Group(), ray = new THREE.Mesh(new THREE.PlaneGeometry(26, 1.7).translate(13, 0, 0), glow(lamps, 0xffffff, { map: fade, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), back = ray.clone();
  back.rotation.y = Math.PI;
  beam.add(ray, back);
  beam.position.set(lx, 10.75, lz);
  scene.add(beam);

  // Sailing boats, and a rowing boat tied up at each pier.
  const boats = [CORAL, TEAL, CREAM, 0xe0ac38, 0x8a5d74, COPPER].map((tint, i) => {
    const c = new Kit(), g = new Kit(), sails = i < 4;
    c.add(loft([{ z: -1.9, w: 0.55, h: 0.42, y: 0.3 }, { z: -0.6, w: 0.85, h: 0.55, y: 0.24 }, { z: 0.8, w: 0.75, h: 0.52, y: 0.27 }, { z: 2.1, w: 0.06, h: 0.12, y: 0.62 }], 12), 0x8f5f3c, {}).box(1.1, 0.08, 2.8, 0xc09468, { at: [0, 0.55, -0.4] }).box(1.5, 0.1, 0.3, tint, { at: [0, 0.68, -0.9] });
    if (sails) {
      c.bar([0, 0.4, 0.3], [0, 4.6, 0.3], 0.07, 0.04, 0x6e452c, 6);
      for (let j = 0; j < 7; j++) c.box(0.05, 0.5, 2 - j * 0.27, j % 3 ? CREAM : tint, { at: [0.1, 1.2 + j * 0.47, -0.75 + j * 0.13], turn: [0, 0.12, 0] });
      g.box(0.14, 0.14, 0.14, AMBER, { at: [0, 4.7, 0.3] });
    } else c.bar([-1.3, 0.75, -0.2], [1.3, 0.75, -0.2], 0.04, 0.04, 0xc09468, 5);
    const boat = pieces(c, g, lamps);
    boat.scale.setScalar(sails ? 1.15 : 0.9);
    scene.add(boat);
    return { boat, sails };
  });
  return (t: number) => {
    turning.rotation.z = t * 0.11;
    cabins.forEach((c, i) => { const n = t * 0.11 + ((i + 0.5) / N) * 6.283; c.position.set(Math.cos(n) * R, Math.sin(n) * R, 0); c.rotation.z = Math.sin(t * 0.9 + i) * 0.05; });
    beam.rotation.y = t * 0.5;
    fall.offset.y = (t * 0.55) % 1;
    boats.forEach(({ boat, sails }, i) => {
      const bob = Math.sin(t * 1.1 + i * 1.7);
      if (sails) {
        // Each sails its own slow loop, clear of the piers and the wheel.
        const n = t * 0.06 * (i % 2 ? -1 : 1) + i * 2.2, [ox, oz, rx, rz] = [[-57, 32.6, 8, 5], [-88, 42, 7, 9], [-60, 13, 9, 4], [-74, 49.6, 8, 4]][i];
        boat.position.set(ox + Math.cos(n) * rx, SEA + 0.1 + bob * 0.07, oz + Math.sin(n) * rz);
        boat.rotation.y = Math.atan2(-Math.sin(n) * rx, Math.cos(n) * rz) + (i % 2 ? Math.PI : 0);
      } else { boat.position.set(i === 4 ? -58 : -55, SEA + 0.1 + bob * 0.05, i === 4 ? 25.6 : 46); boat.rotation.y = Math.PI / 2 + bob * 0.04; }
      boat.rotation.z = bob * 0.05;
    });
  };
}
