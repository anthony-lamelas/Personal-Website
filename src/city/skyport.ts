import * as THREE from "three";
import { buildShip } from "./arrivals";
import { dress } from "./dress";
import { ARRIVALS, BERTHS, CARTS, CONTROL, SHIP, SKYPORT, TERMINAL, type ShipId } from "./layout";
import { roofLetters } from "./letters";
import { AMBER, CORAL, COPPER, CYAN, DARK, PALE, STONE, TEAL, TRIM, box, deck, openings, paving, pieces, rear } from "./parts";
import { Kit, seeded } from "./toon";

/** Seconds a visiting ship spends coming down, parked, climbing away and out of sight. */
const DOWN = 5, STAY = 24, UP = 5.5, GONE = 9, ROUND = DOWN + STAY + UP + GONE;

/** Skyport: three berths where ships come and go all day, a long terminal and a control tower. */
export function skyport(scene: THREE.Scene, lamps: { value: number }, arrival: ShipId, calm: boolean) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(141), W = SKYPORT.x1 - SKYPORT.x0, D = SKYPORT.z1 - SKYPORT.z0;
  deck(scene, k, lit, SKYPORT, openings(SKYPORT), paving(W, D, 61, (c, s) => {
    const X = (v: number) => (v - SKYPORT.x0) * s, Z = (v: number) => (v - SKYPORT.z0) * s;
    // Landing marks, and a taxi line that joins the berths to the terminal doors.
    c.strokeStyle = "#e0a04a"; c.lineWidth = 0.22 * s;
    c.beginPath(); c.moveTo(X(-6), Z(-106)); c.lineTo(X(56), Z(-106)); c.stroke();
    for (const b of BERTHS) {
      c.beginPath(); c.moveTo(X(b.x), Z(-106)); c.lineTo(X(b.x), Z(b.z)); c.lineTo(X(b.x), Z(-131)); c.stroke();
      c.fillStyle = "#6e6067"; c.beginPath(); c.arc(X(b.x), Z(b.z), b.r * s, 0, 7); c.fill();
      c.beginPath(); c.arc(X(b.x), Z(b.z), (b.r - 1) * s, 0, 7); c.stroke();
      for (let i = 0; i < 24; i++) { c.strokeStyle = i % 2 ? "#cf6d48" : "#d8c5b2"; c.lineWidth = 0.4 * s; c.beginPath(); c.arc(X(b.x), Z(b.z), (b.r - 0.3) * s, (i / 24) * 6.283, ((i + 1) / 24) * 6.283); c.stroke(); }
      c.strokeStyle = "#e0a04a"; c.lineWidth = 0.22 * s;
    }
  }, 30), rnd);
  BERTHS.forEach(({ x, z, r }) => { for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; lit.box(0.3, 0.14, 0.3, i % 2 ? AMBER : CYAN, { at: [x + Math.cos(a) * (r + 0.1), 0.08, z + Math.sin(a) * (r + 0.1)], turn: [0, -a, 0] }); } });
  // Terminal: a long glass front under a wing of a roof.
  const { x0, x1, z0, z1, h } = TERMINAL, w = x1 - x0, x = (x0 + x1) / 2, z = (z0 + z1) / 2, d = z1 - z0;
  k.box(w, h, d, 0x7a6069, { at: [x, h / 2, z] }).box(w + 0.6, 0.5, d + 0.6, PALE, { at: [x, 0.25, z] });
  for (let i = 0; i < 23; i++) {
    const a = x0 + (i + 0.5) * 2;
    lit.box(1.7, 3.6, 0.06, [0xff9d3c, 0xffb35a, 0xffc878][i % 3], { at: [a, 2.6, z1 + 0.03] });
    k.box(0.16, 4, 0.24, COPPER, { at: [a + 1, 2.6, z1 + 0.1] }).box(1.8, 0.08, 0.14, 0x7a4c33, { at: [a, 2.4, z1 + 0.08] });
  }
  for (let i = 0; i < 4; i++) lit.box(0.06, 3.6, 1.5, 0xffb35a, { at: [x1 + 0.03, 2.6, z0 + 1.4 + i * 2.1] });
  for (let i = 0; i < 16; i++) { const u = (i + 0.5) / 16 - 0.5; k.box(w / 16 + 0.35, 0.32, d + 3.4, i % 4 ? TEAL : 0x3f7c77, { at: [x + u * (w + 3), h + 0.5 + Math.abs(u) ** 1.6 * 6, z + 0.9], turn: [0, 0, Math.sign(u) * Math.min(0.3, Math.abs(u) * 0.62)] }); }
  rear(k, lit, TERMINAL, { from: 2.6, to: 2.6, tall: 3.6, wide: 1.5, step: 2.1, frame: PALE, ribs: true });
  scene.add(roofLetters(lamps, "SKYPORT", x, h + 2.6, z1 + 0.6, 0.3, 0xffd890));
  for (let i = 0; i < 6; i++) k.bar([x - 5.5 + i * 2.2, h, z1 - 0.4], [x - 5.5 + i * 2.2, h + 1.5, z1 + 0.5], 0.07, 0.07, DARK, 5);
  // Control tower with a glass top.
  const t = CONTROL;
  k.add(new THREE.CylinderGeometry(t.r, t.r + 0.4, 1, 18), STONE, { at: [t.x, 0.5, t.z] }).add(new THREE.CylinderGeometry(1.2, 1.7, 11, 14), 0x86696f, { at: [t.x, 6, t.z] }).add(new THREE.CylinderGeometry(2.9, 1.3, 1.3, 18), TRIM, { at: [t.x, 12, t.z] }).add(new THREE.CylinderGeometry(3.2, 3.2, 0.3, 18), PALE, { at: [t.x, 12.7, t.z] });
  lit.add(new THREE.CylinderGeometry(2.9, 2.6, 1.6, 18), 0xffc060, { at: [t.x, 13.6, t.z] });
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; k.bar([t.x + Math.cos(a) * 2.66, 12.8, t.z + Math.sin(a) * 2.66], [t.x + Math.cos(a) * 2.98, 14.4, t.z + Math.sin(a) * 2.98], 0.08, 0.08, DARK, 5); }
  k.add(new THREE.ConeGeometry(3.4, 1.1, 18), COPPER, { at: [t.x, 14.9, t.z] }).bar([t.x, 15.3, t.z], [t.x, 18, t.z], 0.08, 0.03, DARK, 5);
  for (let y = 2.4; y < 10.5; y += 1.7) lit.box(0.5, 0.7, 0.1, 0xffb35a, { at: [t.x, y, t.z + 1.72 - y * 0.045] });
  lit.add(new THREE.SphereGeometry(0.16, 7, 5), 0xff5533, { at: [t.x, 18.1, t.z] });
  // Baggage trolleys and fuel drums.
  for (const [px, pz, n] of CARTS) {
    k.add(box(1.7, 0.18, 1, 0.05), DARK, { at: [px, 0.4, pz] }).bar([px - 0.8, 0.4, pz], [px - 0.95, 1.2, pz], 0.05, 0.05, COPPER, 5);
    for (const a of [-0.6, 0.6]) for (const b of [-0.4, 0.4]) k.add(new THREE.CylinderGeometry(0.16, 0.16, 0.12, 9), 0x2a2429, { at: [px + a, 0.17, pz + b], turn: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < n; i++) k.add(box(0.5, 0.36, 0.7, 0.05), [CORAL, TEAL, 0xc9a24e, 0x8a5d74][i % 4], { at: [px - 0.45 + (i % 3) * 0.5, 0.68 + Math.floor(i / 3) * 0.37, pz], turn: [0, i * 0.2, 0] });
  }
  dress(k, lit, SKYPORT, rnd);
  scene.add(pieces(k, lit, lamps));

  // The ships that didn't bring you here work the berths.
  const fleet = ARRIVALS.filter((s) => s !== arrival).map((id, i) => {
    const a = new Kit(), b = new Kit(), c = new Kit(), e = new Kit();
    buildShip[id](a, b, c, e);
    const ship = pieces(a, b, lamps), ramp = pieces(c, e, lamps), g = new THREE.Group();
    ship.position.set(-SHIP.x, 0, -SHIP.z); ramp.position.copy(ship.position);
    g.add(ship, ramp); g.scale.setScalar(0.95);
    scene.add(g);
    return { g, ramp, berth: BERTHS[i], t: DOWN + i * (ROUND / 3) + 6, turn: [0.5, -0.3, 0.2][i] };
  });
  const place = (f: (typeof fleet)[number]) => {
    const t = f.t % ROUND, down = t < DOWN ? 1 - t / DOWN : 0, up = t > DOWN + STAY ? (t - DOWN - STAY) / UP : 0;
    const far = Math.max(down, up), y = 26 * Math.pow(far, 2.2) + 2.2 * Math.min(1, far * 5), slide = 52 * Math.pow(Math.max(0, far - 0.25) / 0.75, 2.2);
    f.g.visible = far < 1;
    f.ramp.visible = far === 0;
    // Arrive from the upper right and leave towards the upper left.
    f.g.position.set(f.berth.x - (up ? slide : 0), y, f.berth.z - (down ? slide : slide * 0.3));
    f.g.rotation.set(0, f.turn + (up ? Math.min(1, up * 2.4) * 1.1 : 0), up ? Math.min(0.24, up) : 0);
  };
  fleet.forEach(place);
  return (dt: number) => { if (!calm) for (const f of fleet) { f.t += dt; place(f); } };
}
