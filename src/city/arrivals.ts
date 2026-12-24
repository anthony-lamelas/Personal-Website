import * as THREE from "three";
import { ARRIVALS, DOORS, RAMP_SLOPE, SHIP, type ShipId } from "./layout";
import { AMBER, COPPER, CYAN, DARK, PALE, TEAL, TRIM, box, loft, pieces } from "./parts";
import { falcon } from "./ship";
import { Kit, seeded } from "./toon";

type Build = (k: Kit, lit: Kit) => void;
const at = (x: number, y: number, z: number): [number, number, number] => [SHIP.x + x, y, SHIP.z + z];

const leg = (k: Kit, x: number, z: number, top: number) => k.bar(at(x, 0.1, z), at(x * 0.86, top, z * 0.92), 0.13, 0.17, TRIM, 8).add(box(0.85, 0.16, 0.95, 0.05), DARK, { at: at(x, 0.08, z) });

/** Marigold: a boxy long-haul freighter with orange cargo bands and two barrel engines. */
const marigold: Build = (k, lit) => {
  const W = 0xe9dfd0, O = 0xe0752f, rnd = seeded(5);
  k.add(box(4.6, 2, 7.2, 0.35), W, { at: at(0, 2.2, -0.5) }).add(box(3.6, 0.6, 6, 0.2), 0xd6c8b6, { at: at(0, 3.35, -0.2) }).add(box(4, 0.5, 6.4, 0.15), TRIM, { at: at(0, 1.15, -0.5) });
  for (const z of [-2.4, 0.2, 2.2]) k.add(box(4.68, 2.06, 0.62, 0.3), O, { at: at(0, 2.2, z) }).add(box(3.66, 0.64, 0.62, 0.15), O, { at: at(0, 3.36, z) });
  // Blunt cab with a wide windscreen.
  k.add(box(3.8, 1.7, 1.8, 0.4), W, { at: at(0, 2.1, -4.6) }).add(box(3, 0.7, 1.2, 0.2), DARK, { at: at(0, 2.75, -4.95) }).add(box(2.6, 0.5, 0.6, 0.15), TRIM, { at: at(0, 1.5, -5.5) });
  k.box(0.08, 0.6, 1.1, 0x2c4458, { at: at(1.92, 2.45, -4.7) });
  lit.box(0.05, 0.12, 0.9, 0x9fe8ff, { at: at(1.98, 2.6, -4.7) });
  for (const s of [-1, 1]) {
    k.bar(at(s * 2.7, 2.1, 0.2), at(s * 2.7, 2.1, 3.7), 0.72, 0.82, TRIM, 16).bar(at(s * 2.7, 2.1, 0.5), at(s * 2.7, 2.1, 1.1), 0.86, 0.86, O, 16).bar(at(s * 2.7, 2.1, 3.6), at(s * 2.7, 2.1, 4), 0.86, 0.78, DARK, 16).bar(at(s * 2.7, 2.1, -0.3), at(s * 2.7, 2.1, 0.25), 0.42, 0.72, W, 16);
    lit.add(new THREE.CylinderGeometry(0.6, 0.6, 0.1, 16), 0xffb04a, { at: at(s * 2.7, 2.1, 4), turn: [Math.PI / 2, 0, 0] });
    k.add(box(0.16, 1.5, 1.3, 0.05), O, { at: at(s * 2, 4.1, 2.4), turn: [-0.25, 0, s * -0.2] });
    leg(k, s * 1.8, -4.2, 1.3); leg(k, s * 1.8, 2.4, 1.2);
  }
  k.add(box(2.6, 1.5, 0.2, 0.06), DARK, { at: at(0, 2.1, 3.12) });
  for (let i = 0; i < 4; i++) k.box(2.4, 0.06, 0.06, TRIM, { at: at(0, 1.6 + i * 0.34, 3.24) });
  for (let i = 0; i < 26; i++) k.box(0.2 + rnd() * 0.5, 0.1, 0.2 + rnd() * 0.4, [TRIM, 0xcfc0ac, DARK][i % 3], { at: at((rnd() - 0.5) * 3, 3.7, (rnd() - 0.5) * 5) });
  for (const z of [-1.2, 1.2]) k.box(0.05, 0.9, 1.5, 0xd0c2b0, { at: at(2.32, 2.2, z) });
  k.bar(at(-0.8, 3.6, -1.6), at(-0.8, 4.9, -1.6), 0.05, 0.03, DARK, 5).add(new THREE.SphereGeometry(0.42, 12, 5, 0, 7, 0, 1.1), PALE, { at: at(0.7, 3.95, -1.4), turn: [2.6, 0, 0] });
};

/** Kestrel: a slim courier with swept-forward wings and a tall split tail. */
const kestrel: Build = (k, lit) => {
  const T = 0x3f8f8d, C = 0xf0e4d0, D = 0x2c5f66;
  k.add(loft([{ z: -6.8, w: 0.06, h: 0.05, y: 1.9 }, { z: -5.6, w: 0.42, h: 0.34, y: 1.95 }, { z: -3.6, w: 0.92, h: 0.72, y: 2.08 }, { z: -1, w: 1.22, h: 0.92, y: 2.15 }, { z: 1.6, w: 1.1, h: 0.84, y: 2.15 }, { z: 3.4, w: 0.74, h: 0.62, y: 2.2 }, { z: 3.9, w: 0.6, h: 0.5, y: 2.2 }], 18), C, { at: at(0, 0, 0) });
  k.add(loft([{ z: -4.8, w: 0.1, h: 0.05, y: 2.5 }, { z: -3.9, w: 0.5, h: 0.42, y: 2.6 }, { z: -2.7, w: 0.58, h: 0.55, y: 2.72 }, { z: -1.5, w: 0.2, h: 0.2, y: 2.95 }], 14), 0x27445a, { at: at(0, 0, 0) });
  k.add(loft([{ z: -1.6, w: 0.05, h: 0.05, y: 3 }, { z: -0.4, w: 0.3, h: 0.24, y: 3.06 }, { z: 3.2, w: 0.24, h: 0.2, y: 2.86 }], 10), T, { at: at(0, 0, 0) });
  for (const s of [-1, 1]) {
    // Wings sweep toward the nose, thick at the root.
    const w = new THREE.Shape([[0.8, -2.6], [4.7, 0.5], [4.7, -0.4], [4.1, -1], [0.8, 0.2]].map(([x, y]) => new THREE.Vector2(s * x, y)));
    k.add(new THREE.ExtrudeGeometry(w, { depth: 0.2, bevelEnabled: false }), T, { at: at(0, 2.02, 0), turn: [-Math.PI / 2, 0, 0] });
    k.box(0.2, 0.24, 1.3, D, { at: at(s * 4.6, 2.12, -0.1) }).box(1.6, 0.05, 0.34, C, { at: at(s * 2.6, 2.26, 0.3), turn: [0, s * 0.45, 0] });
    lit.box(0.08, 0.08, 0.5, s > 0 ? 0x7ff0c0 : 0xff6a4a, { at: at(s * 4.72, 2.12, -0.5) });
    k.bar(at(s * 1.35, 1.95, 0.6), at(s * 1.35, 1.95, 3), 0.42, 0.46, D, 14).bar(at(s * 1.35, 1.95, 0.1), at(s * 1.35, 1.95, 0.65), 0.28, 0.42, C, 14);
    lit.add(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 14), 0x7fd4ff, { at: at(s * 1.35, 1.95, 3.02), turn: [Math.PI / 2, 0, 0] });
    k.add(box(0.14, 1.9, 1.2, 0.05), T, { at: at(s * 0.75, 3.5, 3), turn: [-0.35, 0, s * -0.32] }).box(0.16, 0.24, 1.05, COPPER, { at: at(s * 1.02, 4.3, 3.3), turn: [-0.35, 0, s * -0.32] });
    leg(k, s * 1.5, 1.4, 1.6);
  }
  leg(k, 0, -3.6, 1.5);
  for (const z of [-0.6, 0.6, 1.6]) k.box(0.08, 0.3, 0.4, D, { at: at(1.12, 2.35, z) });
  lit.box(0.06, 0.09, 1.8, CYAN, { at: at(1.2, 2.05, -1.2) });
};

/** Lantern: a round-bellied night ferry, all rings and warm portholes. */
const lantern: Build = (k, lit) => {
  const ring = (r1: number, r0: number, y: number, h: number, c: number, kit = k) => kit.add(new THREE.CylinderGeometry(r1, r0, h, 32), c, { at: at(0, y + h / 2, 0) });
  ring(3.4, 2.2, 1.1, 0.5, DARK); ring(4, 3.4, 1.6, 0.4, COPPER); ring(4, 4, 2, 0.75, 0xe2cfae); ring(4.2, 4.2, 2.72, 0.16, COPPER); ring(3, 4, 2.88, 0.8, 0xc9653c); ring(2.9, 2.9, 3.68, 0.5, 0xffb35a, lit); ring(3.1, 3.1, 4.18, 0.14, COPPER); ring(1.2, 3, 4.32, 0.7, 0xc9653c); ring(0.5, 0.9, 5, 0.5, 0xe2cfae);
  lit.add(new THREE.SphereGeometry(0.4, 12, 8), 0xffe0a0, { at: at(0, 5.7, 0) });
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * 6.283, c = Math.cos(a), s = Math.sin(a);
    k.add(new THREE.CylinderGeometry(0.29, 0.29, 0.1, 12), COPPER, { at: at(c * 4, 2.38, s * 4), turn: [0, -a, Math.PI / 2] });
    lit.add(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 12), 0xffc46a, { at: at(c * 4.02, 2.38, s * 4.02), turn: [0, -a, Math.PI / 2] });
    k.box(0.09, 0.52, 0.12, DARK, { at: at(c * 2.93, 3.93, s * 2.93), turn: [0, -a, 0] });
    if (i % 2) k.bar(at(c * 4, 2.95, s * 4), at(c * 3.02, 3.7, s * 3.02), 0.06, 0.06, 0xe2cfae, 5);
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.785, c = Math.cos(a), s = Math.sin(a);
    k.bar(at(c * 3.7, 0.15, s * 3.7), at(c * 3, 1.7, s * 3), 0.2, 0.26, TRIM, 8).add(new THREE.CylinderGeometry(0.5, 0.6, 0.2, 12), DARK, { at: at(c * 3.7, 0.1, s * 3.7) });
    k.add(new THREE.SphereGeometry(0.55, 12, 8), TEAL, { at: at(c * 4, 3, s * 4), scale: [1, 1.2, 1] });
    lit.add(new THREE.CylinderGeometry(0.34, 0.24, 0.12, 12), CYAN, { at: at(c * 4, 2.36, s * 4) });
  }
  lit.add(new THREE.CylinderGeometry(1.9, 1.9, 0.08, 24), 0x7fd4ff, { at: at(0, 1.08, 0) });
  k.bar(at(0.9, 4.7, -0.6), at(1.2, 6.2, -0.8), 0.04, 0.02, DARK, 5);
  lit.box(0.1, 0.1, 0.1, AMBER, { at: at(1.2, 6.2, -0.8) });
};

const builds: Record<ShipId, Build> = { falcon, marigold, kestrel, lantern };
/** Doorway surround, shutter and ramp. */
const PAINT: Record<ShipId, [number, number, number]> = { falcon: [0xc6beb2, 0xa8503a, 0x8b8589], marigold: [0xe9dfd0, 0xe0752f, TRIM], kestrel: [0xf0e4d0, 0x3f8f8d, 0x2c5f66], lantern: [0xe2cfae, TEAL, COPPER] };
const DOOR_H = 1.86, DOOR_W = 1.1;

/** A whole ship, with a shutter that rolls up and a ramp that slides out. `open` goes from shut at 0 to fully out at 1. */
export function dressedShip(id: ShipId, lamps: { value: number }) {
  const k = new Kit(), lit = new Kit(), { x, z, floor } = DOORS[id], [frame, shut, tread] = PAINT[id];
  builds[id](k, lit);
  // The doorway is a solid block with a dark face. Whoever is inside it stays hidden until they step through.
  k.add(box(0.95, DOOR_H + 0.24, DOOR_W + 0.4, 0.09), frame, { at: at(x - 0.475, floor + DOOR_H / 2 + 0.04, z) }).box(0.04, DOOR_H, DOOR_W, 0x2b1d1c, { at: at(x, floor + DOOR_H / 2, z) });
  // A painted band, side vents and a lip over the door tie it into the hull.
  k.box(0.2, DOOR_H + 0.27, DOOR_W + 0.43, shut, { at: at(x - 0.26, floor + DOOR_H / 2 + 0.04, z) }).box(0.3, 0.09, DOOR_W + 0.5, tread, { at: at(x + 0.05, floor + DOOR_H + 0.14, z) });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(0.26, 0.05, 0.05, DARK, { at: at(x - 0.56, floor + 0.5 + i * 0.14, z + s * (DOOR_W / 2 + 0.2)) });
  k.box(0.34, 0.08, 0.6, DARK, { at: at(x - 0.6, floor + DOOR_H + 0.17, z) });
  for (const s of [-1, 1]) lit.box(0.05, DOOR_H, 0.06, 0xffb347, { at: at(x + 0.02, floor + DOOR_H / 2, z + s * (DOOR_W / 2 + 0.03)) });
  lit.box(0.05, 0.07, DOOR_W + 0.12, 0xffd9a0, { at: at(x + 0.02, floor + DOOR_H + 0.03, z) });
  const ship = pieces(k, lit, lamps);

  const sk = new Kit().box(0.05, DOOR_H, DOOR_W, shut, { at: [0, -DOOR_H / 2, 0] });
  for (let i = 1; i < 6; i++) sk.box(0.07, 0.04, DOOR_W, DARK, { at: [0, (-DOOR_H * i) / 6, 0] });
  const shutter = sk.mesh();
  shutter.position.set(...at(x + 0.03, floor + DOOR_H, z));

  const rk = new Kit(), rl = new Kit(), long = floor / Math.sin(RAMP_SLOPE), slats = Math.round(long / 0.4);
  rk.box(long, 0.1, 1.2, tread, { at: [long / 2, -0.05, 0] });
  for (let i = 0; i < slats; i++) rk.box(0.06, 0.03, 1.06, DARK, { at: [((i + 0.5) * long) / slats, 0.005, 0] });
  for (const s of [-1, 1]) rl.box(long, 0.05, 0.06, 0xffb347, { at: [long / 2, 0.02, s * 0.6] });
  const ramp = pieces(rk, rl, lamps);
  ramp.position.set(...at(x, floor, z));
  ramp.rotation.z = -RAMP_SLOPE;
  ship.add(shutter, ramp);
  return {
    ship,
    open(f: number) {
      const up = THREE.MathUtils.smoothstep(f, 0, 0.5), out = THREE.MathUtils.smoothstep(f, 0.3, 1);
      shutter.visible = up < 0.98;
      shutter.scale.y = Math.max(0.02, 1 - up);
      ramp.visible = out > 0.01;
      ramp.scale.x = Math.max(0.01, out);
    },
  };
}

/** A different ship from last time. `?ship=kestrel` picks one, which is handy for checking them. */
export function pickShip(): ShipId {
  const asked = new URLSearchParams(window.location.search).get("ship");
  const named = ARRIVALS.find((s) => s === asked);
  if (named) return named;
  let last: string | null = null;
  try { last = localStorage.getItem("city-ship"); } catch { /* storage can be blocked */ }
  const pool = ARRIVALS.filter((s) => s !== last), ship = pool[Math.floor(Math.random() * pool.length)];
  try { localStorage.setItem("city-ship", ship); } catch { /* fine without it */ }
  return ship;
}
