import * as THREE from "three";
import { ARCH, BRIDGE, BRIDGES, HALT, LIFT, CONES, COURT, CRATES, DROID, HALL, LAMPS, MARKET, MYSTERY, FAR_LAMPS, OUTER_LAMPS, OUTER_PLANTERS, PAD_R, PLANTERS, POOL, PUMP, SHIP, SIGNAL, STALLS, SUNDIAL, TORCH_HALL, WAY, type ShipId } from "./layout";
import { AMBER, CORAL, COPPER, CYAN, DARK, LEAF, PALE, STONE, TEAL, TILES, TRIM, box, bridge, floor, joint, lamp, paving, pieces, planter, platform, tree, water } from "./parts";
import { market } from "./market";
import { marquee } from "./marquee";
import { dressedShip } from "./arrivals";
import { expo } from "./expo";
import { garden } from "./garden";
import { monument } from "./monument";
import { sundial } from "./sundial";
import { graffiti } from "./graffiti";
import { harbour } from "./harbour";
import { icons } from "./icons";
import { clocks } from "./clocks";
import type { CityLights } from "./lighting";
import type { Vec } from "./movement";
import { meadow } from "./meadow";
import { quarter } from "./quarter";
import { signal } from "./signal";
import { skyport } from "./skyport";
import { street } from "./street";
import { tally } from "./tally";
import { skyline, traffic } from "./skyline";
import { spire } from "./spire";
import { sports } from "./sports";
import { galleon, station } from "./station";
import { letThrough } from "./seeThrough";
import { liftHouse } from "./under/lift";
import { railway } from "./train";
import { Kit, canvasTexture, glow, painted, seeded } from "./toon";

function padFloor() {
  const rnd = seeded(4), S = 2048, C = S / 2, k = C / PAD_R;
  return canvasTexture(S, S, (c) => {
    c.fillStyle = TILES[0];
    c.fillRect(0, 0, S, S);
    const rings = [2.5, 5.2, 7.7, 10.2, 13], cuts = [8, 12, 16, 24];
    cuts.forEach((n, i) => {
      for (let j = 0; j < n; j++) {
        const a = ((j + (i % 2) / 2) / n) * Math.PI * 2, b = a + (Math.PI * 2) / n;
        c.fillStyle = TILES[Math.floor(rnd() * 5)];
        c.beginPath(); c.arc(C, C, rings[i + 1] * k, a, b); c.arc(C, C, rings[i] * k, b, a, true); c.fill();
        joint(c, () => { c.moveTo(C + Math.cos(a) * rings[i] * k, C + Math.sin(a) * rings[i] * k); c.lineTo(C + Math.cos(a) * rings[i + 1] * k, C + Math.sin(a) * rings[i + 1] * k); }, 4);
      }
      joint(c, () => c.arc(C, C, rings[i] * k, 0, 7), 5);
    });
    const ring = (r: number, w: number, color: string, from = 0, to = 7) => { c.strokeStyle = color; c.lineWidth = w * k; c.beginPath(); c.arc(C, C, r * k, from, to); c.stroke(); };
    // Middle: darker metal plate with a landing mark.
    c.fillStyle = "#6e6067"; c.beginPath(); c.arc(C, C, 2.5 * k, 0, 7); c.fill();
    ring(2.5, 0.12, "#4f444d");
    ring(1.95, 0.13, "#e0a04a");
    ring(1.35, 0.07, "#e0a04a");
    for (let i = 0; i < 4; i++) {
      c.save(); c.translate(C, C); c.rotate((i * Math.PI) / 2 + Math.PI / 4);
      c.fillStyle = "#e0a04a"; c.beginPath(); c.moveTo(0.35 * k, 0); c.lineTo(1.05 * k, -0.2 * k); c.lineTo(1.05 * k, 0.2 * k); c.fill();
      c.restore();
    }
    // Inlaid colour bands, broken up like worn paint.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ring(9.3, 0.42, i % 3 === 0 ? "#4b8f8a" : "#cf6d48", a + 0.03, a + Math.PI / 6 - 0.03);
    }
    for (let i = 0; i < 72; i++) ring(11.5, 0.3, i % 2 ? "#d79b48" : "#5d5059", (i / 72) * Math.PI * 2, ((i + 1) / 72) * Math.PI * 2);
    // Drain grates between bands.
    for (let i = 0; i < 6; i++) {
      c.save(); c.translate(C, C); c.rotate((i / 6) * Math.PI * 2 + 0.3); c.translate(6.45 * k, 0);
      c.fillStyle = "#54484f"; c.fillRect(-0.3 * k, -0.75 * k, 0.6 * k, 1.5 * k);
      c.fillStyle = "#8d7c7b"; for (let j = 0; j < 7; j++) c.fillRect(-0.24 * k, (-0.66 + j * 0.2) * k, 0.48 * k, 0.09 * k);
      c.restore();
    }
    // Scorch marks and stains from years of landings.
    for (let i = 0; i < 16; i++) {
      const a = rnd() * 7, r = rnd() * 9 * k, x = C + Math.cos(a) * r, y = C + Math.sin(a) * r, s = (0.5 + rnd() * 1.4) * k;
      const g = c.createRadialGradient(x, y, 0, x, y, s);
      g.addColorStop(0, "rgba(70,48,58,.3)"); g.addColorStop(1, "rgba(70,48,58,0)");
      c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2);
    }
  });
}

function hall(k: Kit, lit: Kit) {
  const { x, z, wall, steps } = HALL, seg = 64;
  const drum = (r0: number, r1: number, y: number, h: number, color: number) => k.add(new THREE.CylinderGeometry(r1, r0, h, seg), color, { at: [x, y + h / 2, z] });
  for (let i = 0; i < 7; i++) drum(steps - i * 0.45, steps - i * 0.45, i * 0.17, 0.17, i % 2 ? STONE : PALE);
  drum(wall, wall, 1, 6, 0x6d5a5f);
  const n = 40;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    if (s < -0.35) continue; // the back is never seen
    const at = (r: number, y: number): [number, number, number] => [x + c * r, y, z + s * r];
    k.add(box(0.7, 6.2, 0.75, 0.08), i % 2 ? STONE : PALE, { at: at(wall + 0.25, 4.1), turn: [0, -a, 0] });
    const b = a + Math.PI / n, cb = Math.cos(b), sb = Math.sin(b);
    const mid = (r: number, y: number): [number, number, number] => [x + cb * r, y, z + sb * r];
    lit.box(0.1, 4.7, 1.45, 0xff9d3c, { at: mid(wall + 0.03, 3.7), turn: [0, -b, 0] });
    for (const y of [2.6, 4.2, 5.4]) k.box(0.14, 0.08, 1.5, 0x7a4c33, { at: mid(wall + 0.06, y), turn: [0, -b, 0] });
    k.box(0.14, 4.7, 0.07, 0x7a4c33, { at: mid(wall + 0.06, 3.7), turn: [0, -b, 0] });
    if (i % 4 === 1) {
      k.box(0.1, 4.2, 1.15, CORAL, { at: at(wall + 0.95, 4.6), turn: [0, -a, 0] });
      k.box(0.12, 0.12, 1.25, 0xf2c07c, { at: at(wall + 0.96, 6.7), turn: [0, -a, 0] }).box(0.12, 0.14, 1.15, 0xf2c07c, { at: at(wall + 0.96, 2.9), turn: [0, -a, 0] });
      k.add(new THREE.TorusGeometry(0.3, 0.05, 6, 16), 0xf2c07c, { at: at(wall + 1.02, 5), turn: [0, Math.PI / 2 - a, 0] }).box(0.12, 1.3, 0.07, 0xf2c07c, { at: at(wall + 1.02, 5), turn: [0, -a, 0] });
    }
  }
  drum(wall + 1.5, wall + 1.8, 7, 0.45, TRIM);
  k.add(new THREE.TorusGeometry(wall + 1.75, 0.13, 6, seg), TEAL, { at: [x, 7.5, z], turn: [Math.PI / 2, 0, 0] });
  k.add(new THREE.SphereGeometry(wall + 1.6, seg, 12, 0, 7, 0, Math.PI / 2), COPPER, { at: [x, 7.4, z], scale: [1, 0.42, 1] });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    for (let j = 0; j < 7; j++) {
      const p = (r: number): [number, number, number] => [x + Math.cos(a) * Math.cos(r) * (wall + 1.62), 7.42 + Math.sin(r) * (wall + 1.62) * 0.42, z + Math.sin(a) * Math.cos(r) * (wall + 1.62)];
      if (Math.sin(a) > -0.3) k.bar(p(j * 0.2), p((j + 1) * 0.2), 0.09, 0.09, 0x8f4a31, 4);
    }
  }
}

function pool(k: Kit, lit: Kit, rnd: () => number) {
  const { x, z, r } = POOL, n = 48;
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2, w = ((Math.PI * 2) / n) * (r + 0.4) + 0.02;
    const at = (d: number, y: number): [number, number, number] => [x + Math.cos(a) * d, y, z + Math.sin(a) * d];
    if (Math.abs(Math.sin(a) * r) < ARCH.half - 0.1) { k.box(0.5, 0.3, w, STONE, { at: at(r + 0.15, 0.15), turn: [0, -a, 0] }); continue; }
    k.box(0.5, 0.55, w, i % 4 ? STONE : PALE, { at: at(r + 0.15, 0.27), turn: [0, -a, 0] });
    if (i % 4) lit.box(0.03, 0.07, w * 0.9, CYAN, { at: at(r + 0.41, 0.3), turn: [0, -a, 0] });
  }
  const iz = z - 2.55;
  k.add(new THREE.CylinderGeometry(0.95, 1.1, 0.6, 18), STONE, { at: [x, 0.3, iz] }).add(new THREE.CylinderGeometry(0.82, 0.82, 0.1, 18), 0x4d3a38, { at: [x, 0.6, iz] });
  tree(k, x, iz, 0.55, 2.7, rnd);
  for (let i = 0; i < 12; i++) {
    const a = rnd() * 6.28, d = 2.1 + rnd() * 1.6;
    if (Math.abs(Math.sin(a) * d) < 1.4) continue;
    k.add(new THREE.CylinderGeometry(0.2 + rnd() * 0.12, 0.2, 0.03, 9), LEAF[i % 3], { at: [x + Math.cos(a) * d, 0.31, z + Math.sin(a) * d] });
  }
  // Arched footbridge with lit edges.
  const top = (d: number) => ARCH.rise * (1 - (d / ARCH.len) ** 2), N = 18, step = (ARCH.len * 2) / N;
  for (let i = 0; i < N; i++) {
    const d = -ARCH.len + (i + 0.5) * step, tilt = Math.atan(-2 * ARCH.rise * d / ARCH.len ** 2), l = step / Math.cos(tilt) + 0.02;
    k.box(l, 0.16, ARCH.half * 2, i % 2 ? PALE : STONE, { at: [x + d, top(d) - 0.08, z], turn: [0, 0, tilt] });
    if (Math.abs(d) > 4.4) continue;
    for (const s of [-1, 1]) {
      k.box(l, 0.42, 0.16, STONE, { at: [x + d, top(d) + 0.15, z + s * (ARCH.half + 0.02)], turn: [0, 0, tilt] });
      k.box(l, 0.1, 0.26, PALE, { at: [x + d, top(d) + 0.4, z + s * (ARCH.half + 0.02)], turn: [0, 0, tilt] });
      lit.box(l, 0.09, 0.03, CYAN, { at: [x + d, top(d) + 0.14, z + s * (ARCH.half + 0.02) + 0.09], turn: [0, 0, tilt] });
    }
  }
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const px = x + a * 4.45, pz = z + b * (ARCH.half + 0.02);
    k.add(box(0.36, 0.95, 0.36, 0.04), PALE, { at: [px, 0.47, pz] }).box(0.44, 0.08, 0.44, TRIM, { at: [px, 0.96, pz] });
    lit.box(0.22, 0.2, 0.22, CYAN, { at: [px, 1.1, pz] });
  }
}

/** Office floors on the two visible sides of the block that carries the court. */
function courtBase(k: Kit, lit: Kit, rnd: () => number) {
  const w = COURT.half * 2 - 6, cz = (COURT.start + COURT.end) / 2 - 6, X = w / 2, Z = cz + 11;
  for (let row = 0; row < 11; row++) {
    const y = -5 - row * 2.6;
    for (const front of [true, false]) {
      const put = (kit: Kit, along: number, yy: number, len: number, h: number, out: number, color: number) =>
        front ? kit.box(len, h, out, color, { at: [along, yy, Z + out / 2] }) : kit.box(out, h, len, color, { at: [X + out / 2, yy, cz + along] });
      put(k, 0, y + 1.35, w + 0.4, row % 4 ? 0.16 : 0.5, row % 4 ? 0.2 : 0.55, row % 4 ? 0x75606a : TRIM);
      for (let i = 0; i < 10; i++) {
        const a = -w / 2 + 1.1 + i * 2.2;
        if (!row) put(k, a - 1.1, -17, 0.34, 27, 0.35, 0x75606a);
        const on = rnd();
        put(on > 0.42 ? lit : k, a, y, 1.35, 1.5, 0.06, on > 0.42 ? [0xf09a3e, 0xe08a3a, 0xffbe6a][i % 3] : 0x43353f);
      }
    }
  }
}

function props(k: Kit, lit: Kit) {
  for (const { x, z, s, c } of CRATES) {
    const teal = c === 0x4f8a86, frame = teal ? 0x376a67 : 0x9c7850;
    k.add(box(s * 0.95, s * 0.95, s * 0.95, 0.04), c, { at: [x, s / 2, z] });
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      k.box(0.13, s, 0.13, frame, { at: [x + a * (s / 2 - 0.05), s / 2, z + b * (s / 2 - 0.05)] });
      for (const y of [0.07, s - 0.07]) k.box(s, 0.13, 0.13, frame, { at: [x, y, z + b * (s / 2 - 0.05)] }).box(0.13, 0.13, s, frame, { at: [x + a * (s / 2 - 0.05), y, z] });
    }
    k.box(s * 0.45, s * 0.28, 0.03, teal ? CORAL : PALE, { at: [x, s * 0.55, z + s * 0.48] }).box(0.03, s * 0.28, s * 0.45, teal ? PALE : CORAL, { at: [x + s * 0.48, s * 0.55, z] });
    lit.box(0.03, 0.07, 0.16, teal ? CYAN : AMBER, { at: [x + s * 0.485, s * 0.24, z + s * 0.2] });
  }
  // Astromech droid.
  const { x, z } = DROID;
  k.add(new THREE.CylinderGeometry(0.3, 0.3, 0.6, 16), 0xf0ece4, { at: [x, 0.58, z] }).add(new THREE.SphereGeometry(0.3, 16, 8, 0, 7, 0, 1.57), 0xb9c0cc, { at: [x, 0.89, z] });
  k.add(new THREE.CylinderGeometry(0.306, 0.306, 0.07, 16), 0x2f62b8, { at: [x, 0.86, z] });
  for (const [a, y, w, h] of [[0.3, 0.7, 0.16, 0.12], [0.3, 0.48, 0.16, 0.16], [1.2, 0.7, 0.14, 0.1], [1.3, 0.45, 0.12, 0.2]]) k.box(w, h, 0.03, 0x2f62b8, { at: [x + Math.sin(a) * 0.3, y, z + Math.cos(a) * 0.3], turn: [0, a, 0] });
  for (const s of [-1, 1]) k.add(box(0.13, 0.72, 0.2, 0.04), 0xf0ece4, { at: [x + s * 0.37, 0.48, z - s * 0.05] }).add(box(0.17, 0.16, 0.4, 0.04), 0x9aa3b5, { at: [x + s * 0.37, 0.08, z - s * 0.05] });
  k.box(0.12, 0.1, 0.06, 0x20262f, { at: [x + 0.13, 1.03, z + 0.23], turn: [0, 0.5, 0] });
  lit.box(0.05, 0.05, 0.04, 0xff5533, { at: [x + 0.2, 0.96, z + 0.24] });
  // Fuel pump. Its hose is drawn once the ship is down.
  const p = PUMP;
  k.add(box(1.1, 1.3, 0.8, 0.1), COPPER, { at: [p.x, 0.65, p.z] }).add(box(0.9, 0.3, 0.6, 0.08), DARK, { at: [p.x, 1.4, p.z] });
  k.add(new THREE.CylinderGeometry(0.28, 0.28, 1.1, 12), PALE, { at: [p.x - 0.75, 0.6, p.z] });
  lit.box(0.5, 0.3, 0.04, CYAN, { at: [p.x, 0.92, p.z + 0.41] }).box(0.04, 0.1, 0.4, AMBER, { at: [p.x + 0.56, 0.95, p.z] });
  // Traffic cones by the ramp.
  for (const { x: cx, z: cz } of CONES) k.add(new THREE.ConeGeometry(0.15, 0.42, 10), CORAL, { at: [cx, 0.23, cz] }).add(new THREE.CylinderGeometry(0.09, 0.12, 0.09, 10), PALE, { at: [cx, 0.25, cz] }).box(0.36, 0.04, 0.36, DARK, { at: [cx, 0.02, cz] });
}

function fuelHose() {
  const p = PUMP, k = new Kit();
  const line = new THREE.CatmullRomCurve3([[p.x + 0.3, 0.9, p.z - 0.4], [p.x + 0.9, 0.08, p.z - 1], [p.x + 0.2, 0.06, p.z - 1.9], [p.x + 1.1, 0.5, p.z - 3], [SHIP.x + 0.9, 1.7, SHIP.z + 3.5]].map((v) => new THREE.Vector3(...(v as [number, number, number]))));
  return k.add(new THREE.TubeGeometry(line, 30, 0.065, 6), 0x2f2a33).mesh();
}

/** Banners that ripple in the wind. */
function banners(places: { x: number; z: number }[]) {
  const group = new THREE.Group(), flags: { geo: THREE.PlaneGeometry; phase: number }[] = [];
  const map = canvasTexture(64, 128, (c) => {
    c.fillStyle = "#d9603d"; c.fillRect(0, 0, 64, 128);
    c.fillStyle = "#f4c27e"; c.fillRect(0, 0, 64, 7); c.fillRect(0, 112, 64, 6); c.fillRect(29, 24, 6, 62);
    c.strokeStyle = "#f4c27e"; c.lineWidth = 6; c.beginPath(); c.arc(32, 55, 17, 0, 7); c.stroke();
  });
  const mat = painted({ map, side: THREE.DoubleSide });
  places.forEach(({ x, z }, i) => {
    const geo = new THREE.PlaneGeometry(0.95, 2, 4, 6);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, 2.75, z + 0.16);
    m.rotation.y = 0.35;
    m.castShadow = m.receiveShadow = true;
    group.add(m);
    flags.push({ geo, phase: i * 1.7 });
  });
  return {
    group,
    update(t: number) {
      for (const { geo, phase } of flags) {
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const drop = 1 - p.getY(i);
          p.setZ(i, Math.sin(t * 2.1 + phase - drop * 1.9 + p.getX(i)) * 0.09 * drop);
        }
        p.needsUpdate = true;
        geo.computeVertexNormals();
      }
    },
  };
}

export function buildWorld(scene: THREE.Scene, { lamps, air }: CityLights, arrival: ShipId, calm: boolean) {
  const k = new Kit(), lit = new Kit(), rnd = seeded(31), time = { value: 0 };

  scene.add(floor(new THREE.CircleGeometry(PAD_R, 96), padFloor(), 0, 0, 0));
  platform(k, lit, PAD_R, [{ a: 0, half: BRIDGE.half }, { a: Math.PI / 2, half: 2 }, { a: Math.PI - Math.asin(1.9 / PAD_R), half: 2 }, { a: -Math.PI / 2 - 0.578, half: 2.1 }]);

  // Bridge, with coloured stripes leading to the court.
  const len = BRIDGE.start - BRIDGE.end + 1, mid = (BRIDGE.start + BRIDGE.end) / 2, W = BRIDGE.half * 2;
  scene.add(floor(new THREE.PlaneGeometry(W, len), paving(W, len, 7, (c, s) => {
    c.fillStyle = "#cf6d48"; c.fillRect(0.75 * s, 0, 0.32 * s, len * s);
    c.fillStyle = "#4b8f8a"; c.fillRect(1.07 * s, 0, 0.32 * s, len * s);
  }), 0, 0.012, mid));
  k.box(W + 1, 0.5, len - 1, PALE, { at: [0, -0.28, mid - 0.5] }).box(W + 0.5, 1.6, len - 1, DARK, { at: [0, -1.3, mid - 0.5] }).box(W + 1, 0.4, len - 1, TRIM, { at: [0, -2.2, mid - 0.5] });
  for (let i = 0; i < 9; i++) lit.box(0.1, 0.9, 1.3, 0xf09a3e, { at: [W / 2 + 0.24, -1.3, -13.6 - i * 2] });

  // Court in front of the hall.
  const cw = COURT.half * 2, cd = COURT.start - COURT.end, cz = (COURT.start + COURT.end) / 2;
  scene.add(floor(new THREE.PlaneGeometry(cw, cd), paving(cw, cd, 9, (c, s) => {
    // Stripes sweep around the pool toward the hall steps.
    for (const [r, color] of [[5.6, "#cf6d48"], [5.95, "#4b8f8a"]] as const) {
      c.strokeStyle = color; c.lineWidth = 0.34 * s;
      c.beginPath();
      const px = (POOL.x + COURT.half) * s, py = (POOL.z - COURT.end) * s;
      c.moveTo((COURT.half - 1.75 + (r - 5.6)) * s, cd * s);
      c.lineTo((COURT.half - 1.75 + (r - 5.6)) * s, py);
      c.arcTo((COURT.half - 1.75 + (r - 5.6)) * s, py - (r + 1) * s, px, py - (r + 1) * s, 4.5 * s);
      c.lineTo(0, py - (r + 1) * s);
      c.stroke();
    }
    // A second pair points the way to the market.
    for (const [z, color] of [[WAY.z - 0.17, "#cf6d48"], [WAY.z + 0.17, "#4b8f8a"]] as const) {
      c.fillStyle = color; c.fillRect((COURT.half - 1.4) * s, (z - 0.17 - COURT.end) * s, (COURT.half + 1.4) * s, 0.34 * s);
    }
  }), 0, 0.006, cz));
  k.box(cw + 1, 0.5, cd + 14, PALE, { at: [0, -0.28, cz - 7] }).box(cw, 2.6, cd + 14, DARK, { at: [0, -1.8, cz - 7] }).box(cw + 1, 0.5, cd + 14, TRIM, { at: [0, -3.2, cz - 7] });
  k.box(cw - 6, 60, 22, 0x5f4c55, { at: [0, -33, cz - 6] });
  for (let i = 0; i < 13; i++) {
    lit.box(1.3, 1.5, 0.1, 0xf09a3e, { at: [-12.5 + i * 2.08, -1.8, COURT.start + 0.03] });
    lit.box(0.1, 1.5, 1.3, 0xf09a3e, { at: [cw / 2 + 0.03, -1.8, COURT.start - 1.4 - i * 1.6] });
  }

  // Parapets.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const z = -13.9 - i * 2.9;
      k.add(box(0.55, 0.7, 2.86, 0.05), i % 2 ? STONE : 0xb9a394, { at: [s * 3.12, 0.33, z] }).add(box(0.72, 0.14, 2.88, 0.04), PALE, { at: [s * 3.12, 0.72, z] });
      if (i % 2) k.box(0.58, 0.26, 1.7, TEAL, { at: [s * 3.12, 0.36, z] });
      else lit.box(0.03, 0.07, 1.9, AMBER, { at: [s * 3.12 - s * 0.29, 0.2, z] });
    }
    // Open where the sports park and market bridges leave.
    const runs = s < 0 ? [[COURT.end, -38.3], [-34.1, COURT.start]] : [[COURT.end, WAY.z - WAY.half - 0.1], [WAY.z + WAY.half + 0.1, COURT.start]];
    for (const [a, b] of runs) k.add(box(0.55, 0.7, b - a, 0.05), STONE, { at: [s * COURT.half, 0.33, (a + b) / 2] }).add(box(0.72, 0.14, b - a, 0.04), PALE, { at: [s * COURT.half, 0.72, (a + b) / 2] });
    const w = COURT.half - 3;
    k.add(box(w, 0.7, 0.55, 0.05), STONE, { at: [s * (3 + w / 2), 0.33, COURT.start] }).add(box(w, 0.14, 0.72, 0.04), PALE, { at: [s * (3 + w / 2), 0.72, COURT.start] });
  }
  const flags = [-14, -19.8, -25.6].flatMap((z) => [{ x: -3.12, z }, { x: 3.12, z: z - 2.9 }]);
  for (const f of flags) {
    k.bar([f.x, 0.7, f.z], [f.x, 4, f.z], 0.06, 0.05, DARK, 6).bar([f.x - 0.55, 3.8, f.z + 0.1], [f.x + 0.55, 3.8, f.z + 0.1], 0.035, 0.035, COPPER, 5);
    k.add(new THREE.SphereGeometry(0.1, 8, 6), 0xf2c07c, { at: [f.x, 4.05, f.z] });
  }
  const cloth = banners(flags);
  scene.add(cloth.group);

  for (const l of LAMPS) lamp(k, lit, l.x, l.z);
  for (const p of PLANTERS) planter(k, lit, p.x, p.z, p.s, rnd);
  props(k, lit);
  pool(k, lit, rnd);
  scene.add(water(time, POOL.x, POOL.z, POOL.r));
  courtBase(k, lit, rnd);
  hall(k, lit);
  BRIDGES.forEach((b, i) => bridge(scene, k, lit, b, 60 + i));
  for (const l of OUTER_LAMPS) lamp(k, lit, l.x, l.z);
  for (const p of OUTER_PLANTERS) planter(k, lit, p.x, p.z, p.s, rnd);

  // The ship is its own object so it can fly in.
  const { ship, open } = dressedShip(arrival, lamps), hose = fuelHose();
  scene.add(ship, hose);

  const plaza = market(scene, lamps, time), counted = tally(scene, lamps);
  const glade = garden(scene, lamps, time), mast = signal(scene, lamps), park = sports(scene, lamps, air, time);
  const alley = quarter(scene, lamps, air, time);
  const spray = graffiti(scene), cinema = marquee(scene, lamps, calm);
  station(scene, lamps);
  expo(scene, lamps);
  const port = skyport(scene, lamps, arrival, calm), road = street(scene, lamps), lake = harbour(scene, lamps, time), fields = meadow(scene, lamps, time);
  const trains = railway(scene, lamps), signs = icons(scene, lamps);
  scene.add(floor(new THREE.PlaneGeometry(HALT.x1 - HALT.x0, HALT.z1 - HALT.z0 + 1), paving(HALT.x1 - HALT.x0, HALT.z1 - HALT.z0 + 1, 87), (HALT.x0 + HALT.x1) / 2, 0.008, (HALT.z0 + HALT.z1 + 1) / 2));
  k.box(3.6, 1.4, HALT.z1 - HALT.z0 + 0.6, DARK, { at: [(HALT.x0 + HALT.x1) / 2, -0.72, (HALT.z0 + HALT.z1) / 2] }).bar([-18.1, -46, -6], [-18.1, -1, -6], 1.6, 0.9, 0x5f4c55, 9);
  const sails = galleon(scene, lamps), dragon = spire(scene, lamps);
  monument(scene, lamps);
  const hands = clocks(scene, [{ x: 38, y: 4.8, z: 7, out: 0.66, size: 0.95 }]), dial = sundial(scene, lamps);

  scene.add(pieces(k, lit, lamps));

  // Soft pools of light on the ground, much cheaper than real lamps.
  const halo = canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,.55)"); g.addColorStop(0.45, "rgba(255,255,255,.17)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  const spots = [
    ...LAMPS.map((l) => ({ ...l, s: 6, c: 0xffa550 })), { x: SHIP.x + 5.6, z: SHIP.z + 1.1, s: 5, c: 0xffa550 },
    { x: SHIP.x, z: SHIP.z + 5.6, s: 7, c: 0x5fb8ff }, { x: HALL.x, z: HALL.z + HALL.steps + 0.5, s: 14, c: 0xff9a45 }, { x: PUMP.x, z: PUMP.z + 1, s: 2.4, c: 0x6fe3ee },
    { x: MARKET.x, z: MARKET.z, s: 11, c: 0x55d8e8 }, ...STALLS.map((t) => ({ x: t.spot.x, z: t.spot.z, s: 5, c: 0xffa550 })),
    ...[...OUTER_LAMPS, ...FAR_LAMPS].map((l) => ({ ...l, s: 6, c: 0xffa550 })), { x: 57.5, z: -76, s: 13, c: 0xffc070 }, { x: 21, z: -130, s: 12, c: 0xffa550 }, { ...MYSTERY, s: 5, c: 0xffb050 }, { x: SUNDIAL.x, z: SUNDIAL.z, s: 9, c: 0xffb050 }, { x: SIGNAL.x, z: -66.6, s: 6, c: 0x55d8e8 }, { x: TORCH_HALL.x, z: TORCH_HALL.z + 5, s: 6, c: 0xffa550 },
  ];
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), glow(lamps, 0xffffff, { map: halo, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), spots.length);
  spots.forEach((s, i) => {
    pools.setMatrixAt(i, new THREE.Matrix4().makeScale(s.s, 1, s.s).setPosition(s.x, 0.03, s.z));
    pools.setColorAt(i, new THREE.Color(s.c));
  });
  scene.add(pools);

  const towers = skyline(lamps);
  scene.add(towers.group);
  scene.onBeforeRender = (_r, _s, camera) => towers.sift(camera);
  const cars = traffic(lamps);
  scene.add(cars.group);
  const lift = liftHouse(lamps, "718");
  lift.group.position.set(LIFT.x, 0, LIFT.z);
  scene.add(lift.group);
  letThrough(scene);
  return {
    lift, trains, park, signs, counted, spray, rides: lake.rides, dragon: dragon.at, vans: road.vans, staff: road.staff, rain: alley.falling,
    /** The distant part of the city, needed only when the horizon is in view. */
    far: towers.far,
    /** Sets the clocks around town. */
    tell(hour: number) { hands(hour); dial(hour); },
    /** Holds the ship above the pad while it lands, and some way back from it; 0 is parked. */
    fly(height: number, back = 0) {
      ship.position.set(0, height, back);
      // Nose up while it's still slowing down. The turn is about the middle of the pad.
      const lean = Math.min(0.2, back * 0.012);
      ship.rotation.x = lean;
      ship.position.y += SHIP.z * Math.sin(lean);
      hose.visible = height === 0;
    },
    /** Opens the ship's door and runs out its ramp: 0 is shut, 1 is all the way out. */
    open,
    update(dt: number, player: Vec, going: Vec, people: Vec[], eye: Vec) {
      time.value += dt;
      const t = time.value;
      glade(t, dt, player); mast(t); park.update(t, dt, player, going); sails(t); dragon.update(t); port(dt); road.update(t, dt, people); lake.update(t); fields(t); alley.update(dt); trains.update(dt); signs.update(t, dt, player);
      cars.update(dt);
      cloth.update(time.value);
      lift.flicker(t);
      plaza.update(dt);
      counted.update(t, eye);
      cinema(dt);
    },
  };
}
