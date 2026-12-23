import * as THREE from "three";
import { BENCHES, GALLEON, KIOSKS, PIER, PIER_CARGO, STATION } from "./layout";
import { AMBER, CORAL, COPPER, CYAN, DARK, PALE, STONE, TEAL, TRIM, bench, box, deck, loft, openings, paving, pieces } from "./parts";
import { Kit, painted, seeded, canvasTexture } from "./toon";

type Lamps = { value: number };

export function station(scene: THREE.Scene, lamps: Lamps) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(111), W = STATION.x1 - STATION.x0, D = STATION.z1 - STATION.z0;
  deck(scene, k, lit, STATION, [...openings(STATION), { side: "x1", at: (PIER.z0 + PIER.z1) / 2, half: 2.2 }],
    paving(W, D, 41, (c, s) => {
      // The line colours lead to the platform.
      c.fillStyle = "#cf6d48"; c.fillRect((W / 2 - 0.3) * s, 0, 0.3 * s, (D - 3.4) * s);
      c.fillStyle = "#4b8f8a"; c.fillRect((W / 2) * s, 0, 0.3 * s, (D - 3.4) * s);
    }), rnd);
  // Glass-and-copper canopies either side of the way through from the market.
  for (const s of [-1, 1]) {
    const x = 38 + s * 7;
    for (const a of [-3.6, 0, 3.6]) k.bar([x + a, 0, -9.8], [x + a, 3.3, -9.8], 0.13, 0.1, DARK, 7).bar([x + a, 2.6, -9.8], [x + a, 3.35, -7.4], 0.07, 0.07, DARK, 5);
    for (let i = 0; i < 9; i++) k.box(0.98, 0.1, 3.8, i % 2 ? 0x9fc4bd : TEAL, { at: [x - 4 + i, 3.45, -8.8], turn: [-0.14, 0, 0] });
    k.box(9.2, 0.2, 0.2, COPPER, { at: [x, 3.72, -6.95] });
    lit.box(8.6, 0.07, 0.1, AMBER, { at: [x, 3.58, -6.9] });
  }
  for (const { x, z } of KIOSKS) { k.add(box(1.4, 1.9, 1.3, 0.08), COPPER, { at: [x, 0.95, z] }).add(box(1.6, 0.16, 1.5, 0.04), PALE, { at: [x, 1.95, z] }); lit.box(1, 0.62, 0.05, CYAN, { at: [x, 1.3, z + 0.67] }).box(0.05, 0.62, 0.9, 0xffc070, { at: [x + 0.72, 1.3, z] }); }
  for (const { x, z } of BENCHES) bench(k, x, z);
  // Clock in the middle of the square.
  k.add(new THREE.CylinderGeometry(1.1, 1.3, 0.4, 16), STONE, { at: [38, 0.2, 7] }).bar([38, 0.4, 7], [38, 4.4, 7], 0.2, 0.13, DARK, 8).add(box(1.3, 1.3, 1.3, 0.1), COPPER, { at: [38, 4.8, 7] }).add(new THREE.ConeGeometry(1, 0.7, 4).rotateY(Math.PI / 4), TEAL, { at: [38, 5.8, 7] });
  lit.box(0.95, 0.95, 0.05, 0xffe8b8, { at: [38, 4.8, 7.66] }).box(0.05, 0.95, 0.95, 0xffe8b8, { at: [38.66, 4.8, 7] });
  k.box(0.08, 0.36, 0.03, DARK, { at: [38, 4.93, 7.7] }).box(0.28, 0.08, 0.03, DARK, { at: [38.1, 4.8, 7.7] }).box(0.03, 0.36, 0.08, DARK, { at: [38.7, 4.93, 7] }).box(0.03, 0.08, 0.28, DARK, { at: [38.7, 4.8, 6.9] });

  // Pier for the sky dock.
  deck(scene, k, lit, PIER, [{ side: "x0", at: (PIER.z0 + PIER.z1) / 2, half: 2.2 }, { side: "z1", at: GALLEON.x + 1, half: 2 }], paving(PIER.x1 - PIER.x0, PIER.z1 - PIER.z0, 43, (c, s) => {
    for (let i = 0; i * 0.4 < PIER.z1 - PIER.z0; i++) for (let j = -1; j < 12; j++) { c.fillStyle = ["#a07a58", "#94704f", "#ab8562"][(i * 7 + j * 3 + 30) % 3]; c.fillRect((j * 3 + (i % 3)) * s, i * 0.4 * s, 2.95 * s, 0.37 * s); }
  }), rnd);
  for (const { x, z, s } of PIER_CARGO) k.add(box(s * 0.95, s * 0.9, s * 0.95, 0.04), 0xa9764a, { at: [x, s * 0.45, z] }).box(s, 0.12, s, 0x7a5138, { at: [x, s * 0.7, z] }).box(s, 0.12, s, 0x7a5138, { at: [x, s * 0.2, z] });
  for (const x of [60, 65, 73, 78]) k.add(new THREE.CylinderGeometry(0.2, 0.26, 0.7, 10), DARK, { at: [x, 0.85, PIER.z1] }).bar([x, 1, PIER.z1], [x + (x < 68 ? 1.4 : -1.4), 1.7, GALLEON.z - 2.2], 0.04, 0.04, 0xd9c08a, 5);
  scene.add(pieces(k, lit, lamps));

}

/** The Windfall: a patchwork-sailed sky ship with a heron at the bow and lift fins instead of a sea. */
export function galleon(scene: THREE.Scene, lamps: Lamps) {
  const k = new Kit(), lit = new Kit(), WOOD = 0x8f5f3c, RED = 0x9c4632, DECK = 0xc09468;
  const hull = (grow: number, y: number, flat: number) => loft([
    { z: -7.4, w: 1.5 * grow, h: 1.1 * flat, y: y + 0.9 }, { z: -6, w: 2 * grow, h: 1.7 * flat, y: y + 0.35 }, { z: -2.5, w: 2.35 * grow, h: 2 * flat, y },
    { z: 1.8, w: 2.3 * grow, h: 1.95 * flat, y }, { z: 5, w: 1.7 * grow, h: 1.6 * flat, y: y + 0.4 }, { z: 7.2, w: 0.75 * grow, h: 0.95 * flat, y: y + 1.05 }, { z: 8.4, w: 0.05, h: 0.1, y: y + 1.6 }], 18);
  // Hull runs along z here; the whole ship is turned to lie alongside the pier.
  k.add(hull(1, 0, 1), WOOD).add(hull(1.03, 0.35, 0.16), RED).add(hull(1.03, -0.55, 0.1), 0x6e452c);
  k.box(3.6, 0.2, 9.6, DECK, { at: [0, 1.62, -0.7] }).box(2.4, 0.2, 3, DECK, { at: [0, 1.66, 4.9] });
  for (let i = 0; i < 9; i++) k.box(3.6, 0.03, 0.05, 0x8f6a48, { at: [0, 1.74, -5 + i * 1.05] });
  // Raised stern cabin with lit windows.
  k.add(box(3.3, 1.9, 2.8, 0.12), WOOD, { at: [0, 2.6, -5.9] }).add(box(3.7, 0.2, 3.2, 0.06), DECK, { at: [0, 3.6, -5.9] }).box(3.4, 0.16, 2.9, RED, { at: [0, 2, -5.9] });
  for (const a of [-1, 0, 1]) lit.box(0.62, 0.72, 0.06, 0xffc46a, { at: [a * 0.95, 2.75, -7.32] }).box(0.62, 0.72, 0.06, 0xffc46a, { at: [a * 0.95, 2.75, -4.48] });
  for (const s of [-1, 1]) for (const a of [-0.7, 0.7]) lit.box(0.06, 0.62, 0.6, 0xffc46a, { at: [s * 1.67, 2.75, -5.9 + a] });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) k.box(0.1, 0.6, 0.1, DECK, { at: [s * 2.05, 2, -3.6 + i * 1.15] });
    k.box(0.14, 0.12, 9, RED, { at: [s * 2.05, 2.34, 0.2] });
    for (let i = 0; i < 5; i++) k.bar([s * 2.2, 0.5, -3.4 + i * 1.7], [s * 2.46, 0.5, -3.4 + i * 1.7], 0.26, 0.26, 0xe8aa35, 12).bar([s * 2.4, 0.5, -3.4 + i * 1.7], [s * 2.5, 0.5, -3.4 + i * 1.7], 0.17, 0.17, 0x3a2a26, 10);
    // Lift fins glowing underneath.
    for (const z of [-3.4, 2.6]) { k.add(box(2.4, 0.14, 1.7, 0.05), TEAL, { at: [s * 2.9, -0.9, z], turn: [0, s * 0.25, s * -0.42] }); lit.box(1.9, 0.06, 0.14, CYAN, { at: [s * 2.95, -1.02, z + 0.85], turn: [0, s * 0.25, s * -0.42] }); }
  }
  k.add(new THREE.CylinderGeometry(0.75, 0.55, 1.2, 14), COPPER, { at: [0, -1.2, -6.4], turn: [Math.PI / 2, 0, 0] });
  lit.add(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 14), 0xffa04a, { at: [0, -1.2, -7.05], turn: [Math.PI / 2, 0, 0] });
  // Heron figurehead.
  k.bar([0, 1.9, 7.2], [0, 3.1, 8.5], 0.24, 0.15, PALE, 8).bar([0, 3.1, 8.5], [0, 3.7, 8.2], 0.15, 0.13, PALE, 8).add(new THREE.SphereGeometry(0.25, 10, 8), PALE, { at: [0, 3.8, 8.3] }).add(new THREE.ConeGeometry(0.11, 0.9, 8), 0xe8aa35, { at: [0, 3.76, 8.95], turn: [Math.PI / 2, 0, 0] }).bar([0, 3.95, 8.15], [0, 4.1, 7.5], 0.06, 0.02, TEAL, 5);
  // Masts and yards.
  const masts = [{ z: 3.2, h: 7.6 }, { z: -1.4, h: 9 }];
  for (const { z, h } of masts) {
    k.bar([0, 1.6, z], [0, h, z], 0.17, 0.1, 0x6e452c, 8).add(new THREE.CylinderGeometry(0.42, 0.32, 0.4, 10), WOOD, { at: [0, h - 0.7, z] });
    for (const s of [-1, 1]) k.bar([s * 2, 2.3, z - 0.9], [0, h - 0.9, z], 0.025, 0.025, 0xd9c08a, 4).bar([s * 2, 2.3, z + 0.6], [0, h - 0.9, z], 0.025, 0.025, 0xd9c08a, 4);
  }
  // Bellied sails sewn from odd patches.
  const patch = [0xf0e2c8, 0xe6d2ae, 0x5fa39b, 0xf0e2c8, 0xdf8a5a, 0xf5ead4];
  for (const [z, y0, y1, w] of [[3.2, 2.9, 5, 3.6], [3.2, 5.3, 6.7, 2.7], [-1.4, 3.1, 5.7, 4.4], [-1.4, 6, 7.9, 3.2]]) {
    k.bar([-w / 2 - 0.2, y1 + 0.08, z + 0.15], [w / 2 + 0.2, y1 + 0.08, z + 0.15], 0.07, 0.07, 0x6e452c, 6);
    const rows = 5, cols = 5;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = (r + 0.5) / rows, u = (c + 0.5) / cols - 0.5, belly = Math.sin(v * Math.PI) * 0.75 * (1 - u * u * 1.6);
      k.box(w / cols + 0.02, (y1 - y0) / rows + 0.05, 0.06, patch[(r * 3 + c * 2 + Math.round(z)) % 6 < 0 ? 0 : Math.abs((r * 3 + c * 2 + Math.round(z)) % 6)], { at: [u * w, y0 + v * (y1 - y0), z + 0.2 + belly], turn: [Math.cos(v * Math.PI) * 0.5, u * 0.7, 0] });
    }
  }
  lit.add(new THREE.SphereGeometry(0.26, 9, 7), 0xffc060, { at: [0, 4.15, -7.2] }).add(new THREE.SphereGeometry(0.2, 9, 7), 0xffc060, { at: [1.3, 4, -7.2] }).add(new THREE.SphereGeometry(0.2, 9, 7), 0xffc060, { at: [-1.3, 4, -7.2] });
  const ship = pieces(k, lit, lamps);
  // Pennant.
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.6, 6, 1), painted({ side: THREE.DoubleSide, map: canvasTexture(64, 24, (c) => { c.fillStyle = "#2f7f86"; c.fillRect(0, 0, 64, 24); c.fillStyle = "#f0e2c8"; c.beginPath(); c.arc(20, 12, 7, 0, 7); c.fill(); }) }));
  flag.rotation.y = Math.PI / 2;
  flag.position.set(0, 8.7, -2.2);
  ship.add(flag);
  ship.rotation.y = Math.PI / 2;
  ship.position.set(GALLEON.x, -0.4, GALLEON.z);
  scene.add(ship);
  // Gangplank from the pier.
  const plank = new Kit();
  plank.box(1.3, 0.1, 2.9, DECK, { at: [GALLEON.x + 1, 0.62, PIER.z1 + 1.2], turn: [-0.42, 0, 0] });
  for (let i = 0; i < 6; i++) plank.box(1.3, 0.06, 0.07, 0x7a5138, { at: [GALLEON.x + 1, 0.2 + i * 0.19, PIER.z1 + 0.15 + i * 0.44], turn: [-0.42, 0, 0] });
  scene.add(plank.mesh());
  return (t: number) => {
    ship.position.y = -0.4 + Math.sin(t * 0.7) * 0.14;
    ship.rotation.z = Math.sin(t * 0.5) * 0.012;
    flag.rotation.y = Math.PI / 2 + Math.sin(t * 2.3) * 0.25;
  };
}
