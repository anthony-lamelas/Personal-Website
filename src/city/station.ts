import * as THREE from "three";
import { BENCHES, GALLEON, KIOSKS, PIER, PIER_CARGO, STATION } from "./layout";
import { AMBER, CYAN, DARK, LEAF, PALE, STONE, bench, box, deck, loft, openings, paving, pieces, puff } from "./parts";
import { Kit, painted, seeded, canvasTexture } from "./toon";

type Lamps = { value: number };
const SLATE = 0x6d7086;

export function station(scene: THREE.Scene, lamps: Lamps) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(111), W = STATION.x1 - STATION.x0, D = STATION.z1 - STATION.z0;
  deck(scene, k, lit, STATION, [...openings(STATION), { side: "x1", at: (PIER.z0 + PIER.z1) / 2, half: 2.2 }],
    paving(W, D, 41, (c, s) => {
      // The line colours lead to the platform.
      c.fillStyle = "#cf6d48"; c.fillRect((W / 2 - 0.3) * s, 0, 0.3 * s, (D - 3.4) * s);
      c.fillStyle = "#4b8f8a"; c.fillRect((W / 2) * s, 0, 0.3 * s, (D - 3.4) * s);
    }), rnd);
  // Wing-shaped canopies either side of the way through from the market.
  for (const e of [-1, 1]) {
    const x = 38 + e * 7;
    for (const a of [-2.8, 2.8]) k.bar([x + a, 0, -9.6], [x + a, 3.4, -8.9], 0.2, 0.1, SLATE, 8);
    k.add(new THREE.CylinderGeometry(1, 1, 0.16, 28), 0xcfc3b8, { at: [x, 3.55, -8.6], scale: [4.8, 1, 2.1], turn: [0.08, 0, 0] });
    lit.add(new THREE.CylinderGeometry(1, 1, 0.07, 28, 1, true), AMBER, { at: [x, 3.55, -8.6], scale: [4.84, 1, 2.14], turn: [0.08, 0, 0] }).box(6, 0.05, 0.3, 0xffe2b0, { at: [x, 3.42, -8.6], turn: [0.08, 0, 0] });
  }
  for (const { x, z } of KIOSKS) { k.add(new THREE.CylinderGeometry(0.62, 0.76, 1.9, 14), SLATE, { at: [x, 0.95, z] }).add(new THREE.CylinderGeometry(0.95, 0.8, 0.16, 14), PALE, { at: [x, 1.98, z] }); lit.add(new THREE.CylinderGeometry(0.69, 0.72, 0.6, 12, 1, true, -0.6, 2.3), CYAN, { at: [x, 1.3, z] }).add(new THREE.CylinderGeometry(0.96, 0.96, 0.05, 14, 1, true), AMBER, { at: [x, 2, z] }); }
  for (const { x, z } of BENCHES) bench(k, x, z);
  // Clock in the middle of the square.
  k.add(new THREE.CylinderGeometry(1.1, 1.35, 0.4, 18), STONE, { at: [38, 0.2, 7] }).bar([38, 0.4, 7], [38, 4.2, 7], 0.3, 0.12, SLATE, 10).add(box(1.24, 1.24, 1.24, 0.12), DARK, { at: [38, 4.8, 7] }).add(new THREE.CylinderGeometry(0.5, 0.95, 0.18, 18), PALE, { at: [38, 5.5, 7] });
  lit.add(new THREE.CylinderGeometry(1.14, 1.17, 0.08, 18, 1, true), CYAN, { at: [38, 0.3, 7] }).add(new THREE.CylinderGeometry(0.96, 0.96, 0.06, 18, 1, true), AMBER, { at: [38, 5.42, 7] });

  // Pier for the sky dock.
  deck(scene, k, lit, PIER, [{ side: "x0", at: (PIER.z0 + PIER.z1) / 2, half: 2.2 }, { side: "z1", at: GALLEON.x + 1, half: 2 }], paving(PIER.x1 - PIER.x0, PIER.z1 - PIER.z0, 43, (c, s) => {
    for (let i = 0; i * 2 < PIER.x1 - PIER.x0; i++) for (let j = 0; j * 2 < PIER.z1 - PIER.z0; j++) { c.fillStyle = ["#6d6b78", "#73717f", "#686673"][(i * 2 + j) % 3]; c.fillRect(i * 2 * s + 1, j * 2 * s + 1, 2 * s - 2, 2 * s - 2); }
  }), rnd);
  for (const { x, z, s } of PIER_CARGO) { k.add(box(s * 0.98, s * 0.9, s * 0.98, 0.08), x > 68 ? 0xa8583a : SLATE, { at: [x, s * 0.45, z] }); lit.box(s * 0.5, 0.06, 0.03, AMBER, { at: [x, s * 0.62, z + s * 0.49] }).box(0.03, 0.06, s * 0.5, AMBER, { at: [x + s * 0.49, s * 0.62, z] }); }
  for (const x of [60, 65, 73, 78]) { k.add(new THREE.CylinderGeometry(0.2, 0.28, 0.7, 10), DARK, { at: [x, 0.85, PIER.z1] }); lit.add(new THREE.CylinderGeometry(0.21, 0.21, 0.08, 10), CYAN, { at: [x, 1.16, PIER.z1] }); }
  scene.add(pieces(k, lit, lamps));

}

/** The straw hat crew's mark: a grinning skull in a straw hat over crossed bones, about 2 `r` wide. */
function jollyRoger(c: CanvasRenderingContext2D, x: number, y: number, r: number) {
  const WHITE = "#fbf4e6", BLACK = "#17131a", blob = (px: number, py: number, rx: number, ry = rx) => { c.beginPath(); c.ellipse(x + px * r, y + py * r, rx * r, ry * r, 0, 0, 7); c.fill(); };
  c.lineCap = "round";
  // Outlined, so it reads on a black flag and on a pale sail.
  for (const [color, wide] of [[BLACK, 0.36], [WHITE, 0.2]] as const) for (const s of [-1, 1]) {
    c.strokeStyle = c.fillStyle = color; c.lineWidth = wide * r;
    c.beginPath(); c.moveTo(x - s * 1.05 * r, y - 0.55 * r); c.lineTo(x + s * 1.05 * r, y + 0.85 * r); c.stroke();
    const o = (wide - 0.2) / 2;
    for (const e of [-1, 1]) { blob(e * s * 1.12, e * 0.72 + 0.02, 0.15 + o); blob(e * s * 1.0, e * 0.88 + 0.06, 0.15 + o); }
  }
  c.fillStyle = BLACK; blob(0, 0.05, 0.8, 0.76); blob(0, 0.62, 0.52, 0.4);
  c.fillStyle = WHITE; blob(0, 0.05, 0.71, 0.67); blob(0, 0.6, 0.43, 0.32);
  c.fillStyle = BLACK; blob(-0.28, 0.12, 0.2, 0.23); blob(0.28, 0.12, 0.2, 0.23); blob(0, 0.4, 0.07, 0.09);
  // The grin.
  c.strokeStyle = BLACK; c.lineWidth = 0.055 * r;
  c.beginPath(); c.moveTo(x - 0.4 * r, y + 0.58 * r); c.quadraticCurveTo(x, y + 0.78 * r, x + 0.4 * r, y + 0.58 * r); c.stroke();
  for (const t of [-0.24, -0.08, 0.08, 0.24]) { c.beginPath(); c.moveTo(x + t * r, y + 0.54 * r); c.lineTo(x + t * r, y + 0.86 * r); c.stroke(); }
  // The hat.
  c.fillStyle = BLACK; blob(0, -0.3, 1.1, 0.24); blob(0, -0.52, 0.68, 0.56);
  c.fillStyle = "#f2bf3f"; c.beginPath(); c.ellipse(x, y - 0.38 * r, 0.6 * r, 0.6 * r, 0, Math.PI, 0); c.fill();
  c.fillStyle = "#cf2f2b"; c.fillRect(x - 0.6 * r, y - 0.56 * r, 1.2 * r, 0.22 * r);
  c.fillStyle = "#f2bf3f"; blob(0, -0.3, 1.02, 0.16);
}

/** The straw hats' ship, rebuilt as a powered yacht: foils, thrusters and a solid wing for a sail, with the same flag. */
export function galleon(scene: THREE.Scene, lamps: Lamps) {
  const k = new Kit(), lit = new Kit(), HULL = 0xf1ece2, NAVY = 0x2c3346, RED = 0xc8402f, TEAK = 0xc99a66, GLASS = 0x2b3f55, STEEL = 0x9aa0ab, GOLD = 0xe8aa35;
  // The hull runs along z, bow forward; the whole ship is turned to lie alongside the pier.
  const rows = [[-7, 1.9], [-5.6, 2.25], [-3, 2.4], [0, 2.35], [2.6, 2.0], [4.8, 1.35], [6.6, 0.6], [8.2, 0.06]];
  const plan = (grow: number, y0: number, y1: number, c: number, kit = k) => {
    const side = rows.map(([z, w]) => [Math.max(0.04, w + grow), z]), shape = new THREE.Shape([...side, ...side.map(([a, z]) => [-a, z]).reverse()].map(([a, z]) => new THREE.Vector2(a, -z)));
    kit.add(new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), c);
  };
  k.add(loft(rows.map(([z, w]) => ({ z, w: w * 0.98, h: 0.5 + w * 0.62, y: 0.35 + (z > 0 ? z * 0.07 : 0) })), 14), HULL);
  plan(0, 0.3, 1.5, HULL); plan(0.03, 0.62, 0.92, RED); plan(0.05, 1.5, 1.66, NAVY); plan(-0.2, 1.6, 1.7, TEAK); plan(0.04, 0.5, 0.56, CYAN, lit);
  // Cabin of dark glass under a white roof that sweeps back into an arch.
  const cabin = (w: number, z0: number, z1: number, y0: number, y1: number, c: number, slope = 0.8) => k.add(loft([{ z: z0, w: w * 0.92, h: (y1 - y0) / 2, y: (y0 + y1) / 2 }, { z: z0 + 0.4, w, h: (y1 - y0) / 2, y: (y0 + y1) / 2 }, { z: z1 - slope, w: w * 0.92, h: (y1 - y0) / 2, y: (y0 + y1) / 2 }, { z: z1, w: w * 0.5, h: 0.1, y: y0 + 0.1 }], 12), c);
  cabin(1.75, -5.2, 2.4, 1.2, 3.3, GLASS, 1.8); cabin(1.85, -5.6, 0.7, 2.75, 3.4, HULL, 1.2);
  k.box(3.5, 1, 0.14, NAVY, { at: [0, 2.2, -5.1] }); lit.box(1.1, 1.3, 0.08, 0xffd9a0, { at: [0, 2.35, -5.22] });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) lit.box(0.06, 0.5, 0.9, 0xffc878, { at: [s * 1.72, 2.35, -3.9 + i * 1.25] });
    k.bar([s * 1.6, 3.2, -5], [s * 1.2, 4.6, -5.9], 0.16, 0.12, HULL, 6);
    k.box(0.06, 0.06, 7.4, STEEL, { at: [s * 2.12, 2.35, -2.8] }); for (let i = 0; i < 6; i++) k.bar([s * 2.12, 1.6, -6.4 + i * 1.44], [s * 2.12, 2.35, -6.4 + i * 1.44], 0.035, 0.035, STEEL, 4);
    // Foils underneath, and a thruster on each quarter.
    for (const z of [-3.4, 3]) { k.add(box(2.1, 0.12, 1.3, 0.05), NAVY, { at: [s * 2.5, -0.75, z], turn: [0, s * 0.3, s * -0.42] }); lit.box(1.7, 0.05, 0.12, CYAN, { at: [s * 2.55, -0.85, z + 0.62], turn: [0, s * 0.3, s * -0.42] }); }
    k.bar([s * 1.25, 0.5, -5.6], [s * 1.25, 0.5, -7.7], 0.62, 0.5, NAVY, 14).add(new THREE.TorusGeometry(0.52, 0.08, 6, 16), STEEL, { at: [s * 1.25, 0.5, -7.7] });
    lit.add(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 14), 0x8fe9ff, { at: [s * 1.25, 0.5, -7.72], turn: [Math.PI / 2, 0, 0] });
  }
  k.bar([-1.25, 4.6, -5.9], [1.25, 4.6, -5.9], 0.14, 0.14, HULL, 6).add(new THREE.SphereGeometry(0.4, 12, 6, 0, 7, 0, 1.6), HULL, { at: [0.6, 4.65, -5.9] });
  // A golden ram on the prow, for the ship it used to be.
  k.add(new THREE.SphereGeometry(0.42, 12, 9), HULL, { at: [0, 2.1, 7.5], scale: [0.95, 0.9, 1.15] });
  for (const s of [-1, 1]) k.add(new THREE.TorusGeometry(0.3, 0.12, 7, 16, 5), GOLD, { at: [s * 0.45, 2.15, 7.35], turn: [0, Math.PI / 2, 0] }).add(new THREE.SphereGeometry(0.07, 6, 5), 0x1c1418, { at: [s * 0.2, 2.2, 7.92] });
  k.bar([0, 1.6, 6.4], [0, 1.95, 7.3], 0.24, 0.26, HULL, 8);
  // One tangerine tree still aboard.
  k.add(new THREE.CylinderGeometry(0.4, 0.32, 0.4, 12), NAVY, { at: [1.1, 1.9, -6.2] }); for (let i = 0; i < 7; i++) k.add(puff(0.36), LEAF[i % 3], { at: [1.1 + Math.sin(i * 0.9) * 0.28, 2.5 + (i % 3) * 0.22, -6.2 + Math.cos(i * 0.9) * 0.28] }).add(new THREE.SphereGeometry(0.09, 6, 5), 0xff8a24, { at: [1.1 + Math.sin(i * 2.3) * 0.55, 2.45 + (i % 3) * 0.24, -6.2 + Math.cos(i * 2.3) * 0.55] });
  const M = 1.5, TOP = 11.4;
  k.bar([0, 1.6, M], [0, TOP, M], 0.2, 0.09, NAVY, 8).bar([0, 3.5, M], [0, 3.5, M - 5], 0.1, 0.07, NAVY, 6).bar([0, 10.6, M], [0, 1.9, 6.6], 0.02, 0.02, STEEL, 4);
  lit.add(new THREE.SphereGeometry(0.12, 8, 6), RED, { at: [0, TOP + 1.8, M] });
  const ship = pieces(k, lit, lamps);
  // A stiff curved sail with battens and the mark across it, seen from both sides.
  const sail = new THREE.PlaneGeometry(1, 1, 10, 12), sp = sail.attributes.position;
  for (let i = 0; i < sp.count; i++) { const u = sp.getX(i) + 0.5, v = sp.getY(i) + 0.5, wide = 4.9 * (1 - v * v * 0.62); sp.setXYZ(i, u * wide, 3.65 + v * 7.2 - u * (1 - v) * 0.1, Math.sin(u * Math.PI) * 0.5 * (1 - v * 0.5)); }
  sail.computeVertexNormals();
  const cloth = (flip: boolean) => canvasTexture(320, 448, (c) => {
    if (flip) { c.translate(320, 0); c.scale(-1, 1); }
    c.fillStyle = "#f4ecdc"; c.fillRect(0, 0, 320, 448); c.fillStyle = "#c8402f"; c.fillRect(0, 404, 320, 44); c.fillStyle = "#2c3346"; for (let i = 1; i < 7; i++) c.fillRect(0, i * 62, 320, 3);
    jollyRoger(c, flip ? 178 : 142, 268, 96);
  });
  for (const flip of [false, true]) {
    const m = new THREE.Mesh(sail, painted({ side: flip ? THREE.BackSide : THREE.FrontSide, map: cloth(flip) }));
    m.rotation.y = Math.PI / 2; m.position.set(0, 0, M - 0.1); m.castShadow = !flip;
    ship.add(m);
  }
  // The black flag at the masthead, rippling.
  const flagCloth = new THREE.PlaneGeometry(3.2, 2.1, 14, 4), flag = new THREE.Mesh(flagCloth, painted({ side: THREE.DoubleSide, map: canvasTexture(256, 168, (c) => { c.fillStyle = "#17131a"; c.fillRect(0, 0, 256, 168); jollyRoger(c, 128, 88, 60); }) }));
  flag.rotation.y = Math.PI / 2;
  flag.position.set(0, TOP + 0.6, M - 1.65);
  ship.add(flag, new Kit().bar([0, TOP - 0.2, M], [0, TOP + 1.75, M], 0.07, 0.05, STEEL, 6).mesh());
  ship.rotation.y = Math.PI / 2;
  ship.position.set(GALLEON.x, -0.4, GALLEON.z);
  scene.add(ship);
  // Gangway from the pier, with lit edges.
  const x = GALLEON.x + 1, ramp = new Kit(), edge = new Kit(), turn: [number, number, number] = [-0.38, 0, 0];
  ramp.box(1.3, 0.1, 2.9, STEEL, { at: [x, 0.6, PIER.z1 + 1.2], turn });
  for (const s of [-1, 1]) edge.box(0.08, 0.06, 2.8, CYAN, { at: [x + s * 0.6, 0.68, PIER.z1 + 1.2], turn });
  scene.add(pieces(ramp, edge, lamps));
  const cp = flagCloth.attributes.position;
  return (t: number) => {
    ship.position.y = -0.4 + Math.sin(t * 0.7) * 0.14;
    ship.rotation.z = Math.sin(t * 0.5) * 0.012;
    // The edge by the pole stays put; the rest swings more the further out it is.
    for (let i = 0; i < cp.count; i++) { const out = (1.6 - cp.getX(i)) / 3.2; cp.setZ(i, Math.sin(out * 7 - t * 5) * 0.24 * out + Math.sin(t * 1.3) * 0.3 * out); }
    cp.needsUpdate = true;
  };
}
