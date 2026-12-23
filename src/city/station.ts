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

/** The Going Merry: a round little caravel with a sheep on the front, tied up at the sky dock. */
export function galleon(scene: THREE.Scene, lamps: Lamps) {
  const k = new Kit(), lit = new Kit(), WOOD = 0xa56a3e, WALE = 0x6e452c, DECK = 0xd0a472, WHITE = 0xf4ead6, RED = 0xb8392f, SPAR = 0x7d5233, FLEECE = 0xfaf4e6, HORN = 0xc08a4c;
  const hull = (grow: number, y: number, flat: number) => loft([
    { z: -6.9, w: 1.5 * grow, h: 1.2 * flat, y: y + 1.05 }, { z: -5.6, w: 2.15 * grow, h: 1.8 * flat, y: y + 0.45 }, { z: -2.2, w: 2.6 * grow, h: 2.15 * flat, y },
    { z: 1.6, w: 2.55 * grow, h: 2.1 * flat, y }, { z: 4.4, w: 1.95 * grow, h: 1.75 * flat, y: y + 0.4 }, { z: 6.2, w: 1.05 * grow, h: 1.15 * flat, y: y + 0.95 }, { z: 7.2, w: 0.2, h: 0.3, y: y + 1.5 }], 20);
  // The hull runs along z here; the whole ship is turned to lie alongside the pier.
  k.add(loft([{ z: -6.9, w: 1.5, h: 1.1, y: 0.4 }, { z: -5.6, w: 2.15, h: 1.6, y: 0 }, { z: -2.2, w: 2.6, h: 1.85, y: -0.2 }, { z: 1.6, w: 2.55, h: 1.8, y: -0.2 }, { z: 4.4, w: 1.95, h: 1.55, y: 0 }, { z: 6.2, w: 1.05, h: 1.1, y: 0.35 }, { z: 7.2, w: 0.2, h: 0.5, y: 0.9 }], 20), WOOD);
  // Straight sides above the waterline, and a flat deck between them.
  const plan = (inset: number, y0: number, y1: number, c: number) => {
    const side = [[1.5, -6.9], [2.15, -5.6], [2.48, -4], [2.6, -2.2], [2.62, -0.3], [2.55, 1.6], [2.3, 3.2], [1.95, 4.4], [1.05, 6.2], [0.2, 7.2]].map(([a, z]) => [Math.max(0.05, a - inset), z]);
    const shape = new THREE.Shape([...side, ...side.map(([a, z]) => [-a, z]).reverse()].map(([a, z]) => new THREE.Vector2(a, -z)));
    k.add(new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0, 0), c);
  };
  plan(0, 0, 1.82, WOOD); plan(0.16, 1.7, 1.86, DECK);
  k.add(hull(1.04, 0.62, 0.2), WHITE).add(hull(1.045, 0.2, 0.07), WALE).add(hull(1.03, -0.7, 0.08), WALE);
  for (let i = 0; i < 9; i++) k.box(4.1, 0.03, 0.05, 0xa87c50, { at: [0, 1.87, -3.6 + i * 0.86] });
  // White railing with round-topped posts all the way along.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) k.box(0.13, 0.62, 0.13, WHITE, { at: [s * (2.32 - Math.max(0, i - 7) * 0.27), 2.05 + Math.max(0, i - 7) * 0.08, -3.4 + i * 0.86] });
    k.box(0.2, 0.13, 6.4, WHITE, { at: [s * 2.32, 2.4, -0.2] }).bar([s * 2.32, 2.4, 3], [s * 1.2, 2.7, 5.5], 0.09, 0.09, WHITE, 6);
    // Gun ports.
    for (const z of [-2.6, 0.2, 2.8]) k.box(0.1, 0.62, 0.72, WALE, { at: [s * 2.6, 0.75, z] }).box(0.14, 0.42, 0.5, 0x2a1d1c, { at: [s * 2.61, 0.75, z] }).box(0.3, 0.07, 0.74, RED, { at: [s * 2.72, 1.1, z], turn: [0, 0, s * -0.5] });
    // Fins that hold it up in the air.
    for (const z of [-3.2, 2.4]) { k.add(box(2.2, 0.14, 1.6, 0.05), TEAL, { at: [s * 2.8, -1.1, z], turn: [0, s * 0.25, s * -0.42] }); lit.box(1.8, 0.06, 0.14, CYAN, { at: [s * 2.85, -1.22, z + 0.8], turn: [0, s * 0.25, s * -0.42] }); }
  }
  // Stern cabin with a tangerine grove on its roof.
  k.add(box(3.7, 2, 3, 0.12), WHITE, { at: [0, 2.7, -5.4] }).box(3.76, 0.2, 3.06, WOOD, { at: [0, 1.95, -5.4] }).add(box(4.2, 0.2, 3.5, 0.06), DECK, { at: [0, 3.76, -5.4] }).box(0.95, 1.5, 0.08, 0x7a4c33, { at: [0, 2.5, -3.88] });
  for (const a of [-1.2, 1.2]) lit.add(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 12), 0xffc46a, { at: [a, 2.85, -3.87], turn: [Math.PI / 2, 0, 0] });
  for (const a of [-1.05, 0, 1.05]) lit.box(0.62, 0.72, 0.06, 0xffc46a, { at: [a, 2.85, -6.93] });
  for (const s of [-1, 1]) {
    for (const a of [-0.75, 0.75]) lit.box(0.06, 0.66, 0.66, 0xffc46a, { at: [s * 1.87, 2.85, -5.4 + a] });
    for (let i = 0; i < 5; i++) k.box(0.1, 0.5, 0.1, WHITE, { at: [s * 2, 4.08, -6.9 + i * 0.75] });
    k.box(0.14, 0.1, 3.3, WHITE, { at: [s * 2, 4.36, -5.4] });
  }
  k.box(4.1, 0.1, 0.14, WHITE, { at: [0, 4.36, -7.05] });
  for (const [x, z] of [[-1.1, -6.2], [0.15, -5.6], [1.2, -6.1]]) {
    k.add(new THREE.CylinderGeometry(0.34, 0.26, 0.35, 9), WALE, { at: [x, 4.02, z] }).bar([x, 4.1, z], [x, 4.7, z], 0.06, 0.05, SPAR, 5);
    for (let i = 0; i < 7; i++) k.add(new THREE.IcosahedronGeometry(0.33, 1), [0x3f7a45, 0x4f8f48][i % 2], { at: [x + Math.sin(i * 0.9) * 0.3, 4.95 + (i % 3) * 0.2, z + Math.cos(i * 0.9) * 0.3] });
    for (let i = 0; i < 7; i++) k.add(new THREE.SphereGeometry(0.1, 7, 5), 0xff8a24, { at: [x + Math.sin(i * 2.3) * 0.58, 4.86 + (i % 3) * 0.24, z + Math.cos(i * 2.3) * 0.58] });
  }
  // Merry: round white face, sleepy smile and two big curled horns.
  const hz = 7.9, hy = 3.75;
  k.bar([0, 1.9, 5.7], [0, 3.2, 7.6], 0.62, 0.56, FLEECE, 12).add(new THREE.TorusGeometry(0.62, 0.16, 7, 16), RED, { at: [0, 2.72, 6.95], turn: [0.95, 0, 0] });
  k.add(new THREE.SphereGeometry(1, 18, 13), FLEECE, { at: [0, hy, hz], scale: [0.98, 0.95, 0.95] }).add(new THREE.SphereGeometry(0.55, 14, 10), FLEECE, { at: [0, hy - 0.26, hz + 0.72], scale: [1.05, 0.72, 0.9] });
  for (let i = 0; i < 9; i++) k.add(new THREE.SphereGeometry(0.3, 8, 6), FLEECE, { at: [Math.sin(i * 0.7 - 2.8) * 0.5, hy + 0.78 + (i % 2) * 0.12, hz - 0.12 + Math.cos(i * 1.4) * 0.38] });
  for (const s of [-1, 1]) {
    // Each horn is a spiral that shrinks as it winds forward beside the cheek.
    const spiral = (i: number): [number, number, number] => { const a = 1.9 + i * 0.5, r = 0.72 - i * 0.045; return [s * (0.94 + i * 0.032), hy + 0.12 + Math.sin(a) * r, hz - 0.12 - Math.cos(a) * -r]; };
    for (let i = 0; i < 11; i++) k.bar(spiral(i), spiral(i + 1), 0.27 - i * 0.019, 0.255 - i * 0.019, i % 2 ? HORN : 0xa87439, 8);
    k.add(new THREE.SphereGeometry(0.15, 10, 8), 0x1c1418, { at: [s * 0.45, hy + 0.16, hz + 0.81], scale: [0.85, 1.25, 0.5] }).box(0.06, 0.06, 0.05, WHITE, { at: [s * 0.43, hy + 0.25, hz + 0.9] });
    k.box(0.09, 0.05, 0.04, 0x8a5a4a, { at: [s * 0.1, hy - 0.16, hz + 1.2] }).bar([0, hy - 0.42, hz + 1.17], [s * 0.3, hy - 0.33, hz + 1.06], 0.03, 0.03, 0x8a5a4a, 5);
  }
  // Mainmast with a crow's nest, and a shorter mast behind it.
  const M = 0.3, TOP = 11, B = -3.1;
  k.bar([0, 1.6, M], [0, TOP, M], 0.22, 0.12, SPAR, 9).add(new THREE.CylinderGeometry(0.72, 0.5, 0.75, 12), WOOD, { at: [0, 9, M] }).add(new THREE.CylinderGeometry(0.78, 0.78, 0.12, 12), WHITE, { at: [0, 9.4, M] });
  k.bar([0, 1.6, B], [0, 7.4, B], 0.16, 0.1, SPAR, 8).bar([0, 4.2, B + 2], [0, 7.9, B - 2.3], 0.08, 0.06, SPAR, 6);
  k.bar([-3.1, 8.3, M + 0.2], [3.1, 8.3, M + 0.2], 0.11, 0.11, SPAR, 7).bar([-2.8, 3.5, M + 0.2], [2.8, 3.5, M + 0.2], 0.09, 0.09, SPAR, 7);
  for (const s of [-1, 1]) {
    for (const z of [-1.1, 0.1, 1.2]) k.bar([s * 2.3, 2.4, M + z], [s * 0.3, 8.9, M], 0.025, 0.025, 0xd9c08a, 4);
    for (let i = 1; i < 7; i++) { const f = i / 8, x = s * (2.3 - 2 * f), y = 2.4 + 6.5 * f; k.bar([x, y, M - 1.1 * (1 - f)], [x, y, M + 1.2 * (1 - f)], 0.02, 0.02, 0xd9c08a, 4); }
  }
  // Striped sail on the back mast.
  for (let i = 0; i < 9; i++) { const f = (i + 0.5) / 9, z = B + 1.9 - f * 4.1, y1 = 4.2 + f * 3.6, y0 = 3.4 + f * 0.4; k.box(0.06, y1 - y0, 0.47, i % 2 ? RED : WHITE, { at: [0.1 + Math.sin(f * Math.PI) * 0.35, (y0 + y1) / 2, z], turn: [0, 0.1, 0] }); }
  k.add(new THREE.CylinderGeometry(0.75, 0.55, 1.1, 14), COPPER, { at: [0, -1, -5.9], turn: [Math.PI / 2, 0, 0] });
  lit.add(new THREE.CylinderGeometry(0.55, 0.55, 0.1, 14), 0xffa04a, { at: [0, -1, -6.5], turn: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) lit.add(new THREE.SphereGeometry(0.2, 9, 7), 0xffc060, { at: [s * 1.95, 4.7, -7.05] });
  const ship = pieces(k, lit, lamps);
  // Mainsail with the mark across it, full of wind.
  const sail = new THREE.PlaneGeometry(5.7, 4.7, 12, 10), sp = sail.attributes.position;
  for (let i = 0; i < sp.count; i++) { const u = sp.getX(i) / 2.85, v = sp.getY(i) / 2.35; sp.setX(i, sp.getX(i) * (1 + v * 0.05)); sp.setZ(i, (1 - u * u) * (1 - v * v * 0.85) * 0.95); }
  sail.computeVertexNormals();
  const main = new THREE.Mesh(sail, painted({ side: THREE.DoubleSide, map: canvasTexture(384, 320, (c) => {
    c.fillStyle = "#f6ecd8"; c.fillRect(0, 0, 384, 320);
    c.strokeStyle = "rgba(150,120,90,.35)"; c.lineWidth = 2; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(i * 64, 0); c.lineTo(i * 64, 320); c.stroke(); }
    jollyRoger(c, 192, 168, 108);
  }) }));
  main.position.set(0, 5.9, M + 0.3);
  main.castShadow = true;
  // The black flag at the masthead, rippling.
  const cloth = new THREE.PlaneGeometry(3.2, 2.1, 14, 4), flag = new THREE.Mesh(cloth, painted({ side: THREE.DoubleSide, map: canvasTexture(256, 168, (c) => { c.fillStyle = "#17131a"; c.fillRect(0, 0, 256, 168); jollyRoger(c, 128, 88, 60); }) }));
  flag.rotation.y = Math.PI / 2;
  flag.position.set(0, TOP + 0.35, M - 1.65);
  const pole = new Kit().bar([0, TOP - 0.2, M], [0, TOP + 1.6, M], 0.07, 0.05, SPAR, 6).add(new THREE.SphereGeometry(0.13, 8, 6), 0xe8aa35, { at: [0, TOP + 1.65, M] }).mesh();
  ship.add(main, flag, pole);
  ship.rotation.y = Math.PI / 2;
  ship.position.set(GALLEON.x, -0.4, GALLEON.z);
  scene.add(ship);
  // Gangplank from the pier.
  const plank = new Kit();
  plank.box(1.3, 0.1, 2.9, DECK, { at: [GALLEON.x + 1, 0.62, PIER.z1 + 1.2], turn: [-0.42, 0, 0] });
  for (let i = 0; i < 6; i++) plank.box(1.3, 0.06, 0.07, 0x7a5138, { at: [GALLEON.x + 1, 0.2 + i * 0.19, PIER.z1 + 0.15 + i * 0.44], turn: [-0.42, 0, 0] });
  scene.add(plank.mesh());
  const cp = cloth.attributes.position;
  return (t: number) => {
    ship.position.y = -0.4 + Math.sin(t * 0.7) * 0.14;
    ship.rotation.z = Math.sin(t * 0.5) * 0.012;
    // The edge by the pole stays put; the rest swings more the further out it is.
    for (let i = 0; i < cp.count; i++) { const out = (1.6 - cp.getX(i)) / 3.2; cp.setZ(i, Math.sin(out * 7 - t * 5) * 0.24 * out + Math.sin(t * 1.3) * 0.3 * out); }
    cp.needsUpdate = true;
  };
}
